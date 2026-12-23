<?php
declare(strict_types=1);
// v376: 'company' keeps its internal key (documents and permissions unchanged); only its display name changed.
// 'disclosures' is always public in the Download Center; certificates are public per document.
const CATEGORIES = ['financial'=>'Financial Documents','company'=>'Statutory Records','certificates'=>'Certificates','contracts'=>'Contracts & Agreements','disclosures'=>'Disclosures'];
function data_dir(): string { return dirname(__DIR__,2).'/direct-trade-portal-data'; }
function db(): PDO {
 $path=data_dir(); $real=realpath($path); $web=realpath(dirname(__DIR__));
 if(!$real || !$web || str_starts_with($real.'/', $web.'/') || !is_file($real.'/portal.sqlite')) throw new RuntimeException('Portal setup is required.');
 $pdo=new PDO('sqlite:'.$real.'/portal.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
 $pdo->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;'); access_schema($pdo); folder_schema($pdo); download_schema($pdo); public_schema($pdo); order_schema($pdo); return $pdo;
}
function schema(PDO $p): void {
 $p->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, version INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS documents(id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, filename TEXT NOT NULL, stored TEXT UNIQUE NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL, created TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS access(document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id),PRIMARY KEY(document_id,user_id));
 CREATE TABLE IF NOT EXISTS attempts(ip TEXT NOT NULL, account TEXT NOT NULL, at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS attempts_time ON attempts(at);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at TEXT NOT NULL, user_id INTEGER, event TEXT NOT NULL, object_id INTEGER);');
}
// v247: additive migration adding manual Operations folders; existing data is preserved.
function folder_schema(PDO $p): void {
 $p->exec('CREATE TABLE IF NOT EXISTS folders(id INTEGER PRIMARY KEY, name TEXT NOT NULL, created TEXT NOT NULL)');
 $has=false;foreach($p->query('PRAGMA table_info(documents)')->fetchAll() as $c)if($c['name']==='folder_id'){$has=true;break;}
 if(!$has)$p->exec('ALTER TABLE documents ADD COLUMN folder_id INTEGER REFERENCES folders(id) ON DELETE CASCADE');
 $has=false;foreach($p->query('PRAGMA table_info(folders)')->fetchAll() as $c)if($c['name']==='parent_id'){$has=true;break;}
 if(!$has)$p->exec('ALTER TABLE folders ADD COLUMN parent_id INTEGER REFERENCES folders(id) ON DELETE CASCADE');
 $p->exec('CREATE INDEX IF NOT EXISTS folders_parent ON folders(parent_id)');
 $p->exec('CREATE INDEX IF NOT EXISTS documents_folder ON documents(folder_id)');
}
// Transitive closure of the folder tree: count of documents in a folder AND every descendant of it.
// This single recursive definition is the only counting rule used at any depth (year, contract, sub-folder, ...).
function folder_document_count(PDO $p,int $folderId): int {
 $q=$p->prepare('WITH RECURSIVE sub(id) AS (SELECT ? UNION ALL SELECT f.id FROM folders f JOIN sub s ON f.parent_id=s.id) SELECT COUNT(*) FROM documents WHERE folder_id IN (SELECT id FROM sub)');
 $q->execute([$folderId]);return (int)$q->fetchColumn();
}
// Ancestor chain from the tree root down to $folderId, e.g. [Year, Contract, ...]. Used for the breadcrumb.
function folder_path(PDO $p,int $folderId): array {
 $path=[];$id=$folderId;$guard=0;
 while($id&&$guard++<64){
  $q=$p->prepare('SELECT id,name,parent_id FROM folders WHERE id=?');$q->execute([$id]);$f=$q->fetch();if(!$f)break;
  array_unshift($path,['id'=>(int)$f['id'],'name'=>$f['name']]);
  $id=$f['parent_id']!==null?(int)$f['parent_id']:0;
 }
 return $path;
}
function audit(PDO $p,string $event,?int $object=null): void { $q=$p->prepare('INSERT INTO audit(at,user_id,event,object_id) VALUES(?,?,?,?)');$q->execute([gmdate('c'),$_SESSION['uid']??null,$event,$object]); }
function reply(array $data,int $status=200): never { http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode($data,JSON_THROW_ON_ERROR);exit; }
function fail(string $message,int $status=400): never {reply(['error'=>$message],$status);}
function current_user(PDO $p): ?array {
 if(empty($_SESSION['uid']))return null;
 if(time()-($_SESSION['last']??0)>1800 || time()-($_SESSION['started']??0)>28800){$_SESSION=[];return null;}
 $q=$p->prepare('SELECT id,username,role,active,version FROM users WHERE id=?');$q->execute([$_SESSION['uid']]);$u=$q->fetch();
 if(!$u || !$u['active'] || $u['version']!==($_SESSION['version']??null)){$_SESSION=[];return null;}
 $_SESSION['last']=time();return $u;
}
function allowed(PDO $p,array $u,int $id): ?array {
 $q=$p->prepare('SELECT * FROM documents WHERE id=?');$q->execute([$id]);$doc=$q->fetch();if(!$doc)return null;
 if($u['role']==='admin'||$doc['category']==='operations')return $doc;
 $q=$p->prepare('SELECT 1 FROM access WHERE document_id=? AND user_id=?');$q->execute([$id,$u['id']]);return $q->fetchColumn()?$doc:null;
}
function ids(PDO $p,string $input): array {
 $values=json_decode($input,true);if(!is_array($values)||count($values)>500)fail('Invalid access selection.');
 $out=[];foreach($values as $v){if(!is_int($v)||$v<1)fail('Invalid user.');$q=$p->prepare('SELECT id FROM users WHERE id=? AND active=1');$q->execute([$v]);if(!$q->fetch())fail('User unavailable.');$out[]=$v;}return array_values(array_unique($out));
}

// v235: additive migration; existing users, documents and permissions are preserved.
function access_schema(PDO $p): void {
 $p->exec("CREATE TABLE IF NOT EXISTS access_requests (
 id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, company TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE, reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 created TEXT NOT NULL, reviewed TEXT, token_hash TEXT UNIQUE, expires INTEGER,
 user_id INTEGER REFERENCES users(id), mail_status TEXT);");
}
function public_limit(PDO $p,string $scope,int $limit): void {
 $ip=hash('sha256',$scope.':'.($_SERVER['REMOTE_ADDR']??''));$now=time();
 $p->exec('BEGIN IMMEDIATE');
 $q=$p->prepare('DELETE FROM attempts WHERE at<?');$q->execute([$now-900]);
 $q=$p->prepare('SELECT COUNT(*) FROM attempts WHERE ip=?');$q->execute([$ip]);
 if((int)$q->fetchColumn()>=$limit){$p->exec('COMMIT');header('Retry-After: 900');fail('Too many attempts. Try again in 15 minutes.',429);}
 $q=$p->prepare('INSERT INTO attempts(ip,account,at) VALUES(?,?,?)');$q->execute([$ip,$scope,$now]);$p->exec('COMMIT');
}
function invitation_mail(string $email,string $link): bool {
 // Hosting supplies the default sender; replies go to the portal administrator.
 $body="Your Direct Trade portal access request has been approved.\n\nChoose your username and password using this one-time link (valid for 24 hours):\n".$link."\n\nYour administrator assigns document access separately.\nIf you did not request access, ignore this email.\n";
 try { return function_exists('mail') && @mail($email,'Direct Trade - Set up your portal account',$body,
 "Reply-To: denizaktanua@gmail.com\r\nContent-Type: text/plain; charset=UTF-8"); }
 catch(Throwable $e){error_log('Document portal: invitation mail unavailable');return false;}
}

// v236: notify the administrator only for newly recorded requests.
function access_request_mail(int $id,string $name,string $company,string $email,string $reason): bool {
 $body="New portal access request #".$id."\n\nName: ".$name."\nCompany: ".$company."\nEmail: ".$email."\nReason: ".$reason."\n\nSign in as administrator and open Access Requests to approve or reject:\nhttps://direct-trade.com.tr/document-portal/\n\nSubmitting a request does not grant document access.\n";
 try { return function_exists('mail') && @mail('denizaktanua@gmail.com','Direct Trade - New portal access request #'.$id,$body,
 "Reply-To: denizaktanua@gmail.com\r\nContent-Type: text/plain; charset=UTF-8"); }
 catch(Throwable $e){return false;}
}

// Additive public-library table: private portal documents are never published here.
function download_schema(PDO $p): void {
 $p->exec('CREATE TABLE IF NOT EXISTS catalog_documents(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, filename TEXT NOT NULL, stored TEXT UNIQUE NOT NULL, bytes INTEGER NOT NULL, created TEXT NOT NULL)');
 $p->exec('CREATE TABLE IF NOT EXISTS download_documents(id INTEGER PRIMARY KEY, title TEXT NOT NULL, filename TEXT NOT NULL, stored TEXT UNIQUE NOT NULL, bytes INTEGER NOT NULL, created TEXT NOT NULL)');
}

// v376: additive migration. Every existing document starts private (public=0); nothing becomes public until an administrator marks it.
function public_schema(PDO $p): void {
 $has=false;foreach($p->query('PRAGMA table_info(documents)')->fetchAll() as $c)if($c['name']==='public'){$has=true;break;}
 if(!$has)$p->exec('ALTER TABLE documents ADD COLUMN public INTEGER NOT NULL DEFAULT 0');
}
// Download Center visibility rule: disclosures are always public, certificates only when marked public.
function is_public_doc(array $d): bool { return $d['category']==='disclosures'||($d['category']==='certificates'&&(int)($d['public']??0)===1); }

// v454: admin-defined order for the TDS, Certificates and Disclosures lists.
// doc_order keeps a position per document; the table is created once and filled with the order shown until then,
// so nothing moves until an administrator reorders. Documents without a position (new uploads) come first, newest first.
const ORDER_LISTS=['tds','certificates','disclosures'];
function order_builtin_ids(): array {
 $b=json_decode((string)@file_get_contents(dirname(__DIR__).'/download-center/documents.json'),true);
 return is_array($b)?array_values(array_map(fn($d)=>(string)$d['id'],array_filter($b,fn($d)=>is_array($d)&&isset($d['id'])))):[];
}
// Current members of a list in the order used before v454 (TDS: packaged first, then uploads newest first).
function order_ids(PDO $p,string $list): array {
 if($list==='tds')return array_merge(order_builtin_ids(),array_map(fn($i)=>'upload-'.$i,$p->query('SELECT id FROM download_documents ORDER BY id DESC')->fetchAll(PDO::FETCH_COLUMN)));
 $q=$p->prepare('SELECT id FROM documents WHERE category=? ORDER BY created DESC,id DESC');$q->execute([$list]);
 return array_map('strval',$q->fetchAll(PDO::FETCH_COLUMN));
}
function order_schema(PDO $p): void {
 if($p->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='doc_order'")->fetchColumn())return;
 $p->exec('BEGIN IMMEDIATE');
 try{
  if(!$p->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='doc_order'")->fetchColumn()){
   $p->exec('CREATE TABLE doc_order(list TEXT NOT NULL, doc TEXT NOT NULL, pos INTEGER NOT NULL, PRIMARY KEY(list,doc))');
   $q=$p->prepare('INSERT INTO doc_order(list,doc,pos) VALUES(?,?,?)');
   foreach(ORDER_LISTS as $list)foreach(order_ids($p,$list) as $i=>$id)$q->execute([$list,$id,$i+1]);
  }
  $p->exec('COMMIT');
 }catch(Throwable $e){$p->exec('ROLLBACK');throw $e;}
}
// Sorts $docs (given newest first) by the stored order; documents without a position stay on top in their given order.
function order_apply(PDO $p,string $list,array $docs,callable $key): array {
 $q=$p->prepare('SELECT doc,pos FROM doc_order WHERE list=?');$q->execute([$list]);$pos=$q->fetchAll(PDO::FETCH_KEY_PAIR);
 $new=[];$old=[];
 foreach(array_values($docs) as $i=>$d){$k=(string)$key($d);if(isset($pos[$k]))$old[]=[(int)$pos[$k],$i,$d];else $new[]=$d;}
 usort($old,fn($a,$b)=>($a[0]<=>$b[0])?:($a[1]<=>$b[1]));
 return array_merge($new,array_column($old,2));
}
