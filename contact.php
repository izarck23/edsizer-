<?php
declare(strict_types=1);

/*
 * Edsizer contact endpoint.
 * Requires a PHP-enabled host with its local mail transport configured.
 * A successful response means the host accepted the message for delivery;
 * it does not prove that the recipient inbox received it.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

function respond(int $status, bool $ok, string $message): never {
    http_response_code($status);
    echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, false, 'This endpoint accepts POST requests only.');
}

$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($contentType !== 'application/json') {
    respond(415, false, 'Unsupported request format.');
}

$host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
$host = preg_replace('/:\d+$/', '', $host);
if (!$host || !preg_match('/\A[a-z0-9.-]+\z/', $host) || str_contains($host, '..')) {
    respond(400, false, 'The website host could not be validated.');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = strtolower((string)parse_url($origin, PHP_URL_HOST));
    if (!$originHost || !hash_equals($host, $originHost)) {
        respond(403, false, 'Cross-site form submission is not allowed.');
    }
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 12000) {
    respond(413, false, 'The submitted message is too large.');
}
$data = json_decode($raw, true);
if (!is_array($data)) {
    respond(400, false, 'The submitted form could not be read.');
}

$clean = static function ($value, int $max): string {
    if (!is_string($value)) return '';
    $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $value);
    return trim(substr($value, 0, $max));
};

$name = $clean($data['name'] ?? null, 100);
$email = $clean($data['email'] ?? null, 160);
$topic = $clean($data['topic'] ?? null, 80);
$message = $clean($data['message'] ?? null, 3000);
$website = $clean($data['website'] ?? null, 200);

if ($website !== '') {
    respond(422, false, 'The form could not be accepted. Please review it and try again.');
}
if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, false, 'Please provide a valid name, email address and message.');
}

$allowedTopics = [
    'General inquiry',
    'Technical support / bug report',
    'Feature request',
    'Partnership / collaboration',
    'Feedback about Edsizer'
];
if (!in_array($topic, $allowedTopics, true)) {
    $topic = 'General inquiry';
}

/* Limit repeated submissions without storing the raw IP address. */
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rateFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR)
    . DIRECTORY_SEPARATOR . 'edsizer-contact-' . hash('sha256', $ip . __FILE__) . '.json';
$now = time();
$rateHandle = @fopen($rateFile, 'c+');
if ($rateHandle === false) {
    respond(503, false, 'The contact service is temporarily unavailable. Please email edsizer23tech@gmail.com.');
}
if (!flock($rateHandle, LOCK_EX)) {
    fclose($rateHandle);
    respond(503, false, 'The contact service is temporarily unavailable. Please try again later.');
}
$stored = stream_get_contents($rateHandle);
$times = json_decode($stored ?: '[]', true);
if (!is_array($times)) $times = [];
$times = array_values(array_filter($times, static fn($t) => is_int($t) && $t > ($now - 3600)));
if (count($times) >= 5) {
    flock($rateHandle, LOCK_UN);
    fclose($rateHandle);
    respond(429, false, 'Too many messages were sent from this connection. Please wait before trying again.');
}
$times[] = $now;
rewind($rateHandle);
ftruncate($rateHandle, 0);
fwrite($rateHandle, json_encode($times));
fflush($rateHandle);
flock($rateHandle, LOCK_UN);
fclose($rateHandle);
@chmod($rateFile, 0600);

$subject = '[Edsizer] ' . $topic;
$body = "New message from the Edsizer contact page\n\n"
    . "Name: {$name}\n"
    . "Reply email: {$email}\n"
    . "Topic: {$topic}\n"
    . "Received: " . gmdate('c') . "\n\n"
    . "Message:\n{$message}\n";

$from = 'no-reply@' . $host;
$headers = [
    'From: Edsizer Contact <' . $from . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: Edsizer Contact Service'
];

$accepted = @mail(
    'edsizer23tech@gmail.com',
    '=?UTF-8?B?' . base64_encode($subject) . '?=',
    $body,
    implode("\r\n", $headers),
    '-f' . $from
);

if (!$accepted) {
    respond(503, false, 'The server could not accept your message for email delivery. Please try again later or email edsizer23tech@gmail.com.');
}
respond(200, true, 'Your message was accepted by the server mail system. Inbox delivery is not confirmed.');
