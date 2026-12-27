<?php
// Kasa eşitleme sunucusu. Yalnızca şifrelenmiş kasa dosyasını saklar; ana parola buraya hiç gelmez.
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(int $http, array $data): never { http_response_code($http); echo json_encode($data); exit; }

// Veritabanı web klasörünün DIŞINDA durur, tarayıcıdan indirilemez.
function dataDir(): string {
    $dir = dirname(__DIR__);
    while (in_array(basename($dir), ['httpdocs', 'httpsdocs', 'public_html'], true)) $dir = dirname($dir);
    $dir .= '/kasa-veri';
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) out(500, ['hata' => 'klasor']);
    return $dir;
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['hata' => 'yontem']);
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) out(500, ['hata' => 'sqlite']);
    $code = $_SERVER['HTTP_X_KASA_KOD'] ?? ''; // özel başlık: başka siteler bu isteği gönderemez
    if (!preg_match('/^[A-Z0-9]{32}$/', $code)) out(401, ['hata' => 'kod']);
    $raw = file_get_contents('php://input', false, null, 0, 6000001);
    if (strlen($raw) > 6000000) out(413, ['hata' => 'buyuk']);
    $in = json_decode($raw, true);
    if (!is_array($in)) out(400, ['hata' => 'istek']);

    umask(0077);
    $db = new PDO('sqlite:' . dataDir() . '/kasa.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    $db->exec('PRAGMA secure_delete = ON');
    $db->exec('CREATE TABLE IF NOT EXISTS kasa (id INTEGER PRIMARY KEY CHECK (id = 1), kod TEXT NOT NULL, rev INTEGER NOT NULL, veri TEXT, zaman TEXT NOT NULL)');
    $db->exec('BEGIN IMMEDIATE');
    $row = $db->query('SELECT kod, rev, veri FROM kasa WHERE id = 1')->fetch(PDO::FETCH_ASSOC);
    $hash = hash('sha256', $code);
    $act = $in['is'] ?? '';

    if ($act === 'kur') {
        if ($row && !hash_equals($row['kod'], $hash)) out(409, ['hata' => 'dolu']);
        if (!$row) $db->prepare('INSERT INTO kasa VALUES (1, ?, 0, NULL, ?)')->execute([$hash, gmdate('c')]);
        $db->exec('COMMIT');
        out(200, ['rev' => $row ? (int) $row['rev'] : 0]);
    }
    if (!$row) out(404, ['hata' => 'bos']);
    if (!hash_equals($row['kod'], $hash)) out(401, ['hata' => 'kod']);
    $rev = (int) $row['rev'];

    if ($act === 'al') out(200, ['rev' => $rev, 'veri' => ($in['rev'] ?? null) === $rev ? null : $row['veri']]);
    if ($act === 'koy') {
        if (($in['rev'] ?? null) !== $rev) out(409, ['hata' => 'eski']); // arada başka cihaz yazmış
        $v = is_string($in['veri'] ?? null) ? json_decode($in['veri'], true) : null;
        if (!is_array($v) || ($v['app'] ?? '') !== 'kasa' || !isset($v['data']['ct'], $v['pw']['ct'])) out(400, ['hata' => 'istek']);
        $db->prepare('UPDATE kasa SET rev = ?, veri = ?, zaman = ? WHERE id = 1')->execute([$rev + 1, $in['veri'], gmdate('c')]);
        $db->exec('COMMIT');
        out(200, ['rev' => $rev + 1]);
    }
    if ($act === 'sil') {
        $db->exec('DELETE FROM kasa');
        $db->exec('COMMIT');
        out(200, ['rev' => 0]);
    }
    out(400, ['hata' => 'istek']);
} catch (Throwable $e) {
    error_log('kasa: ' . $e->getMessage());
    out(500, ['hata' => 'sunucu']);
}
