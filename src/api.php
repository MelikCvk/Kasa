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

function db(): PDO {
    umask(0077);
    $db = new PDO('sqlite:' . dbFile(), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    $db->exec('PRAGMA secure_delete = ON');
    $db->exec('CREATE TABLE IF NOT EXISTS takvim (id INTEGER PRIMARY KEY CHECK (id = 1), kod TEXT NOT NULL, gunler TEXT NOT NULL)');
    $db->exec('CREATE TABLE IF NOT EXISTS kasa (id INTEGER PRIMARY KEY CHECK (id = 1), kod TEXT NOT NULL, rev INTEGER NOT NULL, veri TEXT, zaman TEXT NOT NULL)');
    return $db;
}

// Takvim uygulamalarının çektiği salt okunur adres. İçinde yalnızca günler vardır, müşteri adı yoktur.
function calendar(string $code): never {
    $row = preg_match('/^[A-Z0-9]{32}$/', $code) ? db()->query('SELECT kod, gunler FROM takvim WHERE id = 1')->fetch(PDO::FETCH_ASSOC) : false;
    if (!$row || !hash_equals($row['kod'], hash('sha256', $code))) { http_response_code(404); exit; }
    $ev = [];
    foreach (json_decode($row['gunler'], true) as $d) {
        $ev[date('Ymd', strtotime($d . ' -7 days'))][] = 'Kasa: 7 gün sonra biten üyelik var';
        $ev[date('Ymd', strtotime($d))][] = 'Kasa: bugün biten üyelik var';
    }
    ksort($ev);
    $l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kasa//TR', 'X-WR-CALNAME:Kasa hatırlatma', 'X-WR-TIMEZONE:Europe/Istanbul', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
    foreach ($ev as $day => $names) foreach (array_unique($names) as $n => $name)
        // 10.00 Türkiye saati = 07.00 UTC
        array_push($l, 'BEGIN:VEVENT', "UID:kasa-$day-$n", "DTSTAMP:{$day}T000000Z", "DTSTART:{$day}T070000Z", "DTEND:{$day}T073000Z", "SUMMARY:$name", 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Kasa', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    $l[] = 'END:VCALENDAR';
    header('Content-Type: text/calendar; charset=utf-8');
    echo implode("\r\n", $l) . "\r\n";
    exit;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['takvim'])) calendar((string) $_GET['takvim']);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['hata' => 'yontem']);
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) out(['hata' => 'sqlite']);
    $code = $_SERVER['HTTP_X_KASA_KOD'] ?? ''; // özel başlık: başka siteler bu isteği gönderemez
    if (!preg_match('/^[A-Z0-9]{32}$/', $code)) out(['hata' => 'kod']);
    $raw = file_get_contents('php://input', false, null, 0, 6000001);
    if (strlen($raw) > 6000000) out(['hata' => 'buyuk']);
    $in = json_decode($raw, true);
    if (!is_array($in)) out(['hata' => 'istek']);

    $db = db();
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
    if ($act === 'takvim') {
        $db->exec('DELETE FROM takvim');
        if (($in['takvim'] ?? null) !== null) {
            $g = $in['gunler'] ?? null;
            if (!is_string($in['takvim']) || !preg_match('/^[A-Z0-9]{32}$/', $in['takvim']) || !is_array($g) || count($g) > 3000) out(['hata' => 'istek']);
            foreach ($g as $d) if (!is_string($d) || !preg_match('/^\d{4}-\d\d-\d\d$/D', $d) || strtotime($d) === false) out(['hata' => 'istek']);
            $db->prepare('INSERT INTO takvim VALUES (1, ?, ?)')->execute([hash('sha256', $in['takvim']), json_encode(array_values($g))]);
        }
        $db->exec('COMMIT');
        out(['rev' => $rev]);
    }
    if ($act === 'sil') {
        $db->exec('DELETE FROM takvim');
        $db->exec('DELETE FROM kasa');
        $db->exec('COMMIT');
        out(['rev' => 0]);
    }
    out(['hata' => 'istek']);
} catch (Throwable $e) {
    error_log('kasa: ' . $e->getMessage());
    out(['hata' => 'sunucu']);
}
