<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require __DIR__.'/core.php';
if(PHP_VERSION_ID<80300)exit("PHP 8.3 or newer is required.\n");
foreach(['pdo_sqlite','fileinfo','zip'] as $ext)if(!extension_loaded($ext))exit("Missing PHP extension: $ext\n");
$dir=data_dir();umask(0077);if(!is_dir($dir)&&!mkdir($dir,0700,true))exit("Cannot create private storage.\n");
$real=realpath($dir);$root=realpath(dirname(__DIR__));if(!$real||str_starts_with($real.'/', $root.'/'))exit("Storage must be outside the website root.\n");
if(!is_dir($dir.'/files'))mkdir($dir.'/files',0700);
$p=new PDO('sqlite:'.$dir.'/portal.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);schema($p);chmod($dir.'/portal.sqlite',0600);
$username=strtolower($argv[1]??'');if(!preg_match('/^[a-z0-9][a-z0-9._@-]{2,79}$/D',$username))exit("Usage: php install.php admin_username\n");
fwrite(STDOUT,"Administrator password (12–72 bytes): ");
$tty=function_exists('stream_isatty')&&stream_isatty(STDIN);if($tty)system('stty -echo');
try{$password=rtrim((string)fgets(STDIN),"\r\n");fwrite(STDOUT,"\nRepeat password: ");$again=rtrim((string)fgets(STDIN),"\r\n");}finally{if($tty)system('stty echo');}
fwrite(STDOUT,"\n");if($password!==$again||strlen($password)<12||strlen($password)>72)exit("Passwords must match and contain 12–72 bytes.\n");
$q=$p->prepare('SELECT id FROM users WHERE username=?');$q->execute([$username]);if($id=$q->fetchColumn()){$q=$p->prepare('UPDATE users SET password=?,role=\'admin\',active=1,version=version+1 WHERE id=?');$q->execute([password_hash($password,PASSWORD_DEFAULT),$id]);}else{$q=$p->prepare('INSERT INTO users(username,password,role) VALUES(?,?,\'admin\')');$q->execute([$username,password_hash($password,PASSWORD_DEFAULT)]);}
echo "Portal ready. Private data: $dir\nSign in at /document-portal/ over HTTPS.\n";
