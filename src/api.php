<?php
// Kasa eşitleme sunucusu. Yalnızca şifrelenmiş kasa dosyasını saklar; ana parola buraya hiç gelmez.
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// IIS 4xx/5xx cevapların gövdesini kendi HTML sayfasıyla değiştirebilir: hata JSON içinde döner, HTTP hep 200.
function out(array $data): never { echo json_encode($data); exit; }

// Veritabanı web klasörünün DIŞINDA durur. Orası yazılamıyorsa IIS'in dışarıya kapattığı App_Data kullanılır.
function dbFile(): string {
    $up = dirname(__DIR__);
    while (in_array(strtolower(basename($up)), ['httpdocs', 'httpsdocs', 'public_html'], true)) $up = dirname($up);
    $dirs = [$up . '/kasa-veri', $up . '/private/kasa-veri'];
    if (PHP_OS_FAMILY === 'Windows') $dirs[] = __DIR__ . '/App_Data/kasa-veri';
    foreach ($dirs as $d) if (@is_file($d . '/kasa.sqlite')) return $d . '/kasa.sqlite';
    foreach ($dirs as $d) if ((@is_dir($d) || @mkdir($d, 0700, true)) && @is_writable($d)) return $d . '/kasa.sqlite';
    out(['hata' => 'klasor']);
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['hata' => 'yontem']);
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) out(['hata' => 'sqlite']);
    $code = $_SERVER['HTTP_X_KASA_KOD'] ?? ''; // özel başlık: başka siteler bu isteği gönderemez
    if (!preg_match('/^[A-Z0-9]{32}$/', $code)) out(['hata' => 'kod']);
    $raw = file_get_contents('php://input', false, null, 0, 6000001);
    if (strlen($raw) > 6000000) out(['hata' => 'buyuk']);
    $in = json_decode($raw, true);
    if (!is_array($in)) out(['hata' => 'istek']);

    umask(0077);
    $db = new PDO('sqlite:' . dbFile(), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    $db->exec('PRAGMA secure_delete = ON');
    $db->exec('CREATE TABLE IF NOT EXISTS kasa (id INTEGER PRIMARY KEY CHECK (id = 1), kod TEXT NOT NULL, rev INTEGER NOT NULL, veri TEXT, zaman TEXT NOT NULL)');
    $db->exec('BEGIN IMMEDIATE');
    $row = $db->query('SELECT kod, rev, veri FROM kasa WHERE id = 1')->fetch(PDO::FETCH_ASSOC);
    $hash = hash('sha256', $code);
    $act = $in['is'] ?? '';

    if ($act === 'kur') {
        if ($row && !hash_equals($row['kod'], $hash)) out(['hata' => 'dolu']);
        if (!$row) $db->prepare('INSERT INTO kasa VALUES (1, ?, 0, NULL, ?)')->execute([$hash, gmdate('c')]);
        $db->exec('COMMIT');
        out(['rev' => $row ? (int) $row['rev'] : 0]);
    }
    if (!$row) out(['hata' => 'bos']);
    if (!hash_equals($row['kod'], $hash)) out(['hata' => 'kod']);
    $rev = (int) $row['rev'];

    if ($act === 'al') out(['rev' => $rev, 'veri' => ($in['rev'] ?? null) === $rev ? null : $row['veri']]);
    if ($act === 'koy') {
        if (($in['rev'] ?? null) !== $rev) out(['hata' => 'eski']); // arada başka cihaz yazmış
        $v = is_string($in['veri'] ?? null) ? json_decode($in['veri'], true) : null;
        if (!is_array($v) || ($v['app'] ?? '') !== 'kasa' || !isset($v['data']['ct'], $v['pw']['ct'])) out(['hata' => 'istek']);
        $db->prepare('UPDATE kasa SET rev = ?, veri = ?, zaman = ? WHERE id = 1')->execute([$rev + 1, $in['veri'], gmdate('c')]);
        $db->exec('COMMIT');
        out(['rev' => $rev + 1]);
    }
    if ($act === 'sil') {
        $db->exec('DELETE FROM kasa');
        $db->exec('COMMIT');
        out(['rev' => 0]);
    }
    out(['hata' => 'istek']);
} catch (Throwable $e) {
    error_log('kasa: ' . $e->getMessage());
    out(['hata' => 'sunucu']);
}
