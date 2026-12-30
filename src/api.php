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
    $db->exec('CREATE TABLE IF NOT EXISTS gonderen (id INTEGER PRIMARY KEY CHECK (id = 1), sunucu TEXT NOT NULL, adres TEXT NOT NULL, parola TEXT NOT NULL)');
    $db->exec('CREATE TABLE IF NOT EXISTS gecmis (gun TEXT PRIMARY KEY, veri TEXT NOT NULL)');
    $db->exec('CREATE TABLE IF NOT EXISTS posta (id INTEGER PRIMARY KEY CHECK (id = 1), adres TEXT NOT NULL, onay INTEGER NOT NULL, kod TEXT, deneme INTEGER NOT NULL, istek INTEGER NOT NULL, son INTEGER NOT NULL, sira INTEGER NOT NULL, hata INTEGER NOT NULL)');
    $db->exec('CREATE TABLE IF NOT EXISTS kasa (id INTEGER PRIMARY KEY CHECK (id = 1), kod TEXT NOT NULL, rev INTEGER NOT NULL, veri TEXT, zaman TEXT NOT NULL)');
    return $db;
}

// Yedek günü Türkiye saatine göredir
function gun(string $t = 'now'): string { return (new DateTime($t))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('Y-m-d'); }

// Gönderilemezse nedeni döner, gönderilirse null
function mektup(string $to, string $subject, string $text, ?string $file, ?array $from): ?string {
    $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
    if (!preg_match('/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/D', $host)) return 'alan adı okunamadı';
    $b = 'kasa-' . bin2hex(random_bytes(12)); $me = $from['adres'] ?? "kasa@$host";
    $part = fn(string $head, string $body) => "--$b\r\n$head\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($body), 76, "\r\n");
    $m = $part('Content-Type: text/plain; charset=utf-8', $text);
    if ($file !== null) { $n = 'kasa-' . gun() . '.kasa'; $m .= $part("Content-Type: application/octet-stream; name=\"$n\"\r\nContent-Disposition: attachment; filename=\"$n\"", $file); }
    $m .= "--$b--\r\n"; $subject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $head = ['From' => "Kasa <$me>", 'MIME-Version' => '1.0', 'Content-Type' => "multipart/mixed; boundary=\"$b\""];
    $why = '';
    if (!$from) {
        if (function_exists('mail')) { if (@mail($to, $subject, $m, $head)) return null; $why = 'PHP mail gönderemedi, '; } // bazı sunucularda mail() kapatılmıştır
        else $why = 'PHP mail kapalı, ';
    }
    $all = ['Date' => date('r'), 'Message-ID' => '<' . bin2hex(random_bytes(12)) . "@$host>", 'To' => $to, 'Subject' => $subject] + $head;
    $raw = implode('', array_map(fn($k, $v) => "$k: $v\r\n", array_keys($all), $all)) . "\r\n" . $m;
    $e = smtp($from ?? ['sunucu' => 'localhost', 'adres' => $me, 'parola' => null], $host, $to, $raw);
    return $e === null ? null : $why . $e;
}

// Sunucunun kendi posta servisi dışında bağlantı her zaman şifreli ve sertifikası doğrulanmış olmalıdır
function smtp(array $from, string $host, string $to, string $raw): ?string {
    if (!function_exists('stream_socket_client')) return 'sunucu dışarı bağlantıya kapalı';
    $local = $from['sunucu'] === 'localhost'; $s = false;
    foreach ($local ? [['tcp://127.0.0.1:', 587], ['tcp://127.0.0.1:', 25]] : [["ssl://{$from['sunucu']}:", 465], ["tcp://{$from['sunucu']}:", 587]] as [$u, $port])
        if ($s = @stream_socket_client($u . $port, $no, $err, 6)) break;
    if (!$s) return 'posta servisine bağlanılamadı';
    stream_set_timeout($s, 10);
    $ask = function (?string $line, string $want) use ($s): ?string {
        if ($line !== null) fwrite($s, $line . "\r\n");
        do { $r = fgets($s, 1000); } while (is_string($r) && ($r[3] ?? '') === '-');
        return is_string($r) && str_starts_with($r, $want) ? null : (is_string($r) ? trim(preg_replace('/[^\x20-\x7E]/', '', substr($r, 0, 140))) : 'cevap yok');
    };
    $run = function () use ($ask, $s, $from, $host, $to, $raw, $local, $port): ?string {
        if ($e = $ask(null, '220') ?? $ask("EHLO $host", '250')) return $e;
        if (!$local && $port === 587) {
            if ($e = $ask('STARTTLS', '220')) return $e;
            if (!@stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) return 'posta sunucusunun sertifikası doğrulanamadı';
            if ($e = $ask("EHLO $host", '250')) return $e;
        }
        if ($from['parola'] !== null && ($e = $ask('AUTH LOGIN', '334') ?? $ask(base64_encode($from['adres']), '334') ?? $ask(base64_encode($from['parola']), '235'))) return "giriş kabul edilmedi: $e";
        if ($e = $ask("MAIL FROM:<{$from['adres']}>", '250') ?? $ask("RCPT TO:<$to>", '25') ?? $ask('DATA', '354')) return $e;
        for ($n = 0, $all = $raw . '.'; $n < strlen($all); $n += $w) if (!($w = fwrite($s, substr($all, $n, 65536)))) return 'bağlantı koptu';
        return $ask('', '250');
    };
    $e = $run(); @fwrite($s, "QUIT\r\n"); fclose($s);
    return $e;
}

// Gönderen kutunun parolası eşitleme koduyla şifrelenir: veritabanını tek başına alan okuyamaz
function kutuKey(string $code): string { return hash_hmac('sha256', 'kasa-gonderen', $code, true); }
function gonderen(PDO $db, string $code): ?array {
    $g = $db->query('SELECT * FROM gonderen')->fetch(PDO::FETCH_ASSOC); if (!$g) return null;
    $x = base64_decode($g['parola']);
    $p = openssl_decrypt(substr($x, 28), 'aes-256-gcm', kutuKey($code), OPENSSL_RAW_DATA, substr($x, 0, 12), substr($x, 12, 16));
    return $p === false ? null : ['sunucu' => $g['sunucu'], 'adres' => $g['adres'], 'parola' => $p];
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
    $row = $db->query('SELECT kod, rev, veri, zaman FROM kasa WHERE id = 1')->fetch(PDO::FETCH_ASSOC);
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
        // Günün son hali saklanır. Ana parola değiştiyse eski parolayla açılan kopyalar tutulmaz.
        $old = $row['veri'] === null ? null : json_decode($row['veri'], true);
        $new = $old !== null && ($old['pw']['ct'] ?? '') !== $v['pw']['ct'];
        if ($new) { $db->exec('DELETE FROM gecmis'); }
        elseif ($old !== null) $db->prepare('INSERT OR IGNORE INTO gecmis VALUES (?, ?)')->execute([gun($row['zaman']), $row['veri']]);
        $db->prepare('INSERT OR REPLACE INTO gecmis VALUES (?, ?)')->execute([gun(), $in['veri']]);
        $db->exec('DELETE FROM gecmis WHERE gun NOT IN (SELECT gun FROM gecmis ORDER BY gun DESC LIMIT 30)');
        $due = (bool) $db->query('SELECT 1 FROM posta WHERE onay = 1 AND sira <= ' . time())->fetchColumn() || ($new && $db->query('SELECT 1 FROM posta WHERE onay = 1')->fetchColumn());
        if ($new) $db->exec('UPDATE posta SET sira = 0');
        $db->prepare('UPDATE kasa SET rev = ?, veri = ?, zaman = ? WHERE id = 1')->execute([$rev + 1, $in['veri'], gmdate('c')]);
        $db->exec('COMMIT');
        out(['rev' => $rev + 1, 'posta' => $due]);
    }
    if ($act === 'durum') {
        $p = $db->query('SELECT adres, onay, son, hata FROM posta')->fetch(PDO::FETCH_ASSOC);
        out(['gunler' => $db->query('SELECT gun FROM gecmis ORDER BY gun DESC')->fetchAll(PDO::FETCH_COLUMN),
            'gonderen' => $db->query('SELECT adres FROM gonderen')->fetchColumn() ?: null,
            'posta' => $p ? ['adres' => $p['adres'], 'onay' => (bool) $p['onay'], 'son' => $p['son'] * 1000, 'hata' => (bool) $p['hata']] : null]);
    }
    if ($act === 'gun') {
        $q = $db->prepare('SELECT veri FROM gecmis WHERE gun = ?'); $q->execute([is_string($in['gun'] ?? null) ? $in['gun'] : '']);
        $v = $q->fetchColumn();
        out($v === false ? ['hata' => 'gunyok'] : ['veri' => $v]);
    }
    if ($act === 'posta') { // adres, gelen kod yazılınca etkinleşir
        $to = $in['adres'] ?? null;
        if ($to === null) { $db->exec('DELETE FROM posta'); $db->exec('COMMIT'); out(['rev' => $rev]); }
        if (!is_string($to) || strlen($to) > 254 || !filter_var($to, FILTER_VALIDATE_EMAIL)) out(['hata' => 'adres']);
        if ((int) $db->query('SELECT istek FROM posta')->fetchColumn() > time() - 60) out(['hata' => 'bekle']);
        $pin = (string) random_int(100000, 999999);
        $db->exec('DELETE FROM posta');
        $db->prepare('INSERT INTO posta VALUES (1, ?, 0, ?, 0, ?, 0, 0, 0)')->execute([$to, hash('sha256', $pin . $hash), time()]);
        $from = gonderen($db, $code);
        $db->exec('COMMIT'); // posta servisi yavaşsa veritabanı kilitli kalmasın
        $e = mektup($to, 'Kasa onay kodu', "Kasa onay kodun: $pin\r\n\r\nKod 30 dakika geçerlidir. Bunu sen istemediysen bu e-postayı sil.\r\n", null, $from);
        if ($e !== null) { $db->exec('DELETE FROM posta WHERE onay = 0'); out(['hata' => 'posta', 'neden' => $e]); }
        out(['rev' => $rev]);
    }
    if ($act === 'gonderen') {
        $db->exec('DELETE FROM gonderen'); $a = $in['adres'] ?? null;
        if ($a !== null) {
            $h = $in['sunucu'] ?? 'localhost'; $p = $in['parola'] ?? null;
            if (!is_string($a) || strlen($a) > 254 || !filter_var($a, FILTER_VALIDATE_EMAIL)) out(['hata' => 'adres']);
            if (!is_string($h) || !preg_match('/^(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)$/D', $h) || !is_string($p) || $p === '' || strlen($p) > 500) out(['hata' => 'istek']);
            if (!function_exists('openssl_encrypt')) out(['hata' => 'posta', 'neden' => 'PHP openssl kapalı']);
            $iv = random_bytes(12); $tag = ''; $ct = openssl_encrypt($p, 'aes-256-gcm', kutuKey($code), OPENSSL_RAW_DATA, $iv, $tag);
            $db->prepare('INSERT INTO gonderen VALUES (1, ?, ?, ?)')->execute([$h, $a, base64_encode($iv . $tag . $ct)]);
        }
        $db->exec('COMMIT');
        out(['rev' => $rev]);
    }
    if ($act === 'onay') {
        $p = $db->query('SELECT * FROM posta')->fetch(PDO::FETCH_ASSOC);
        if (!$p || $p['kod'] === null || $p['deneme'] >= 5 || $p['istek'] < time() - 1800) out(['hata' => 'yanlis']);
        $good = is_string($in['kod'] ?? null) && hash_equals($p['kod'], hash('sha256', $in['kod'] . $hash));
        $db->exec($good ? 'UPDATE posta SET onay = 1, kod = NULL, istek = 0' : 'UPDATE posta SET deneme = deneme + 1');
        $db->exec('COMMIT');
        out($good ? ['rev' => $rev] : ['hata' => 'yanlis']);
    }
    if ($act === 'postala') {
        $p = $db->query('SELECT * FROM posta WHERE onay = 1')->fetch(PDO::FETCH_ASSOC); $now = ($in['simdi'] ?? false) === true;
        if (!$p || $row['veri'] === null || (!$now && $p['sira'] > time())) out(['rev' => $rev]);
        if ($now && $p['istek'] > time() - 60) out(['hata' => 'bekle']);
        // Sıra önce ayrılır: iki cihaz aynı anda isterse tek e-posta gider
        $db->exec('UPDATE posta SET hata = 0, istek = ' . time() . ', sira = ' . (time() + 7 * 86400));
        $from = gonderen($db, $code);
        $db->exec('COMMIT');
        $url = 'https://' . ($_SERVER['HTTP_HOST'] ?? '') . '/';
        $e = mektup($p['adres'], 'Kasa yedeğin, ' . date('d.m.Y', strtotime(gun())), "Kasanın şifreli yedeği ektedir.\r\n\r\nTelefonun kaybolursa:\r\n1. Ekteki dosyayı indir.\r\n2. $url adresini aç, \"Yedekten geri yükle\"yi seç.\r\n3. Ana parolanı veya kurtarma anahtarını yaz.\r\n\r\nDosya şifrelidir. Ana parolanı veya kurtarma anahtarını bu e-posta kutusunda saklama.\r\n", $row['veri'], $from); $sent = $e === null;
        $db->exec($sent ? 'UPDATE posta SET son = ' . time() : 'UPDATE posta SET hata = 1, istek = 0, sira = ' . (time() + 86400));
        out($sent ? ['rev' => $rev] : ['hata' => 'posta', 'neden' => $e]);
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
        foreach (['takvim', 'gecmis', 'posta', 'gonderen', 'kasa'] as $t) $db->exec("DELETE FROM $t");
        $db->exec('COMMIT');
        out(['rev' => 0]);
    }
    out(['hata' => 'istek']);
} catch (Throwable $e) {
    error_log('kasa: ' . $e->getMessage());
    out(['hata' => 'sunucu', 'neden' => get_class($e) . ', satır ' . $e->getLine()]);
}
