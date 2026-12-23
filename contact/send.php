<?php
/**
 * Direct Trade — contact form handler
 * Replaces the FormSubmit.co dependency with a self-hosted PHP mail() script.
 * No external service, no third-party outage risk (e.g. Cloudflare 522).
 */

// 1) Only accept POST — block direct GET access to this file.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: /contact/');
    exit;
}

// 2) Honeypot check — if the hidden "_honey" field was filled, it's a bot.
//    Silently pretend success so the bot doesn't learn to look elsewhere.
if (!empty($_POST['_honey'])) {
    header('Location: /contact/?sent=1');
    exit;
}

// 3) Collect + trim fields.
$name    = trim($_POST['name']    ?? '');
$company = trim($_POST['company'] ?? '');
$email   = trim($_POST['email']   ?? '');
$phone   = trim($_POST['phone']   ?? '');
$message = trim($_POST['message'] ?? '');

// 4) Server-side validation (mirrors the HTML5 "required" + type="email"
//    attributes already on the form, but the server never trusts the client).
$errors = [];
if ($name === '' || strlen($name) > 120)        $errors[] = 'name';
if ($company === '' || strlen($company) > 180)  $errors[] = 'company';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) $errors[] = 'email';
if ($message === '' || strlen($message) > 10000) $errors[] = 'message';
if (strlen($phone) > 60) $errors[] = 'phone';

if (!empty($errors)) {
    header('Location: /contact/?error=1');
    exit;
}

// 5) Header-injection guard — strip CR/LF from every field that could end
//    up inside a mail header (defence in depth; validation above already
//    blocks malformed email addresses, but this covers name/company too
//    in case the message body construction changes later).
function clean_header_value(string $value): string {
    return trim(str_replace(["\r", "\n"], '', $value));
}
$name    = clean_header_value($name);
$company = clean_header_value($company);
$email   = clean_header_value($email);
$phone   = clean_header_value($phone);

// 6) Build the email.
$to      = 'denizaktanua@gmail.com';
$subject = 'Direct Trade — Website Enquiry';

$body  = "New enquiry submitted via direct-trade.com.tr/contact/\n\n";
$body .= "Name:    {$name}\n";
$body .= "Company: {$company}\n";
$body .= "Email:   {$email}\n";
$body .= "Phone:   " . ($phone !== '' ? $phone : '—') . "\n\n";
$body .= "Message:\n{$message}\n";

// From: an address on our own domain (avoids SPF/DKIM mismatch that gets
// visitor-address "From" headers marked as spam). Reply-To: the visitor,
// so hitting "Reply" in the inbox goes straight back to them.
$from_address = 'noreply@direct-trade.com.tr';

$headers   = [];
$headers[] = 'From: Direct Trade Website <' . $from_address . '>';
$headers[] = 'Reply-To: ' . $email;
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';

$sent = mail($to, $subject, $body, implode("\r\n", $headers));

// 7) Redirect (Post-Redirect-Get) so refreshing the result page never
//    resubmits the form, and the contact page can show a status message.
header('Location: /contact/?' . ($sent ? 'sent=1' : 'error=1'));
exit;
