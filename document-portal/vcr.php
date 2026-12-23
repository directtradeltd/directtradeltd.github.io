<?php
// v376 — Download Center VCR panel service.
// Lives in /document-portal/ so the portal session cookie (path /document-portal/) is sent with every request.
// Visibility is decided here on the server; the panel in the browser only displays what this file returns.
declare(strict_types=1);
require __DIR__.'/core.php';
header('Cache-Control: no-store, private');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');
$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true);
$secure=isset($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off';
if(!$secure&&!$local)fail('HTTPS is required.',403);
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true))fail('Method not allowed.',405);
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
session_name('DT_PORTAL');session_set_cookie_params(['lifetime'=>0,'path'=>'/document-portal/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);session_start();

const VCR_PUBLIC=['certificates','disclosures'];
const VCR_RESTRICTED=['financial','contracts','company'];

// Visible documents of one category for this visitor (null user = guest).
// v454: the same lists in the order set by the administrator.
function vcr_docs(PDO $p,?array $u,string $category): array {
 $docs=vcr_docs_by_date($p,$u,$category);
 return in_array($category,ORDER_LISTS,true)?order_apply($p,$category,$docs,fn($d)=>$d['id']):$docs;
}
function vcr_docs_by_date(PDO $p,?array $u,string $category): array {
 $cols='d.id,d.title,d.category,d.filename,d.mime,d.bytes,d.created,d.public';
 if($category==='disclosures'){$q=$p->prepare("SELECT $cols FROM documents d WHERE category='disclosures' AND folder_id IS NULL ORDER BY created DESC,id DESC");$q->execute();return $q->fetchAll();}
 if($category==='certificates'&&!$u){$q=$p->prepare("SELECT $cols FROM documents d WHERE category='certificates' AND public=1 AND folder_id IS NULL ORDER BY created DESC,id DESC");$q->execute();return $q->fetchAll();}
 if(!$u)return [];
 if($u['role']==='admin'){$q=$p->prepare("SELECT $cols FROM documents d WHERE category=? AND folder_id IS NULL ORDER BY created DESC,id DESC");$q->execute([$category]);return $q->fetchAll();}
 // Viewer: own permissions, plus public certificates.
 $extra=$category==='certificates'?' OR d.public=1':'';
 $q=$p->prepare("SELECT $cols FROM documents d WHERE d.category=? AND d.folder_id IS NULL AND (EXISTS(SELECT 1 FROM access a WHERE a.document_id=d.id AND a.user_id=?)$extra) ORDER BY created DESC,id DESC");
 $q->execute([$category,$u['id']]);return $q->fetchAll();
}
function vcr_out(array $d): array {
 return ['id'=>'p-'.(int)$d['id'],'title'=>$d['title'],'filename'=>$d['filename'],'mime'=>$d['mime'],'bytes'=>(int)$d['bytes'],'created'=>$d['created'],'public'=>is_public_doc($d)];
}

try{
 $p=db();$u=current_user($p);$_SESSION['csrf']??=bin2hex(random_bytes(32));
 // v384: 'as=guest' answers exactly as for a visitor (administrator public-view preview). It can only remove access.
 $view=(($_GET['as']??'')==='guest')?null:$u;
 $action=$_GET['action']??'state';
 if($action==='state'){
  $counts=[];
  foreach(array_merge(VCR_PUBLIC,VCR_RESTRICTED) as $c)$counts[$c]=($view||in_array($c,VCR_PUBLIC,true))?count(vcr_docs($p,$view,$c)):null;
  reply(['user'=>$u?['username'=>$u['username'],'role'=>$u['role']]:null,'csrf'=>$_SESSION['csrf'],'counts'=>$counts]);
 }
 if($action==='list'){
  $c=(string)($_GET['category']??'');
  if(!in_array($c,array_merge(VCR_PUBLIC,VCR_RESTRICTED),true))fail('Unknown section.',404);
  if(!$view&&in_array($c,VCR_RESTRICTED,true))fail('Please sign in.',401);
  reply(['documents'=>array_map('vcr_out',vcr_docs($p,$view,$c)),'signed_in'=>(bool)$view]);
 }
 // v392: visitors (no portal session) may only view: the request must come from the page viewer and is never an attachment.
 $viewOnly=!$u;
 if(in_array($action,['file','dcfile'],true)&&$viewOnly&&(isset($_GET['download'])||($_SERVER['HTTP_X_DC_VIEW']??'')!=='1'))fail('This document can be viewed on the Download Center page.',403);
 if($action==='dcfile'){ // Download Center documents (packaged + uploaded) for signed-in users
  $builtins=json_decode((string)file_get_contents(dirname(__DIR__).'/download-center/documents.json'),true)?:[];
  $id=(string)($_GET['id']??'');$doc=null;$path=null;
  foreach($builtins as $d)if(($d['id']??'')===$id){$doc=$d;$path=dirname(__DIR__).'/'.$d['path'];break;}
  if(!$doc&&preg_match('/^upload-([1-9][0-9]*)$/D',$id,$m)){$q=$p->prepare('SELECT title,filename,stored FROM download_documents WHERE id=?');$q->execute([(int)$m[1]]);$doc=$q->fetch()?:null;if($doc)$path=data_dir().'/files/'.$doc['stored'];}
  if(!$doc||!$path||!is_file($path))fail('Document unavailable.',404);
  session_write_close();
  header('Content-Type: application/pdf');header("Content-Security-Policy: frame-ancestors 'self'");header('X-Frame-Options: SAMEORIGIN');
  header('Content-Disposition: '.(isset($_GET['download'])?'attachment':'inline').'; filename="document.pdf"; filename*=UTF-8\'\''.rawurlencode((string)($doc['filename']??'document.pdf')));
  header('Content-Length: '.filesize($path));
  if($_SERVER['REQUEST_METHOD']!=='HEAD')readfile($path);exit;
 }
 if($action==='file'){
  if(!preg_match('/^p-([1-9][0-9]*)$/D',(string)($_GET['id']??''),$m))fail('Document unavailable.',404);
  $q=$p->prepare('SELECT * FROM documents WHERE id=? AND folder_id IS NULL');$q->execute([(int)$m[1]]);$doc=$q->fetch();
  if(!$doc||!in_array($doc['category'],array_merge(VCR_PUBLIC,VCR_RESTRICTED),true))fail('Document unavailable.',404);
  $ok=is_public_doc($doc);
  if(!$ok&&$view)$ok=(bool)allowed($p,$view,(int)$doc['id']);
  if(!$ok)fail($view?'Document unavailable.':'Please sign in.',$view?404:401);
  $path=data_dir().'/files/'.$doc['stored'];if(!is_file($path))fail('Document unavailable.',404);
  if($view)audit($p,'download',(int)$doc['id']);
  session_write_close();
  $inline=($viewOnly||!isset($_GET['download']))&&in_array($doc['mime'],['application/pdf','image/png','image/jpeg'],true);
  if($viewOnly&&!$inline)fail('Please sign in to download this file.',401);
  header('Content-Type: '.$doc['mime']);header("Content-Security-Policy: frame-ancestors 'self'");header('X-Frame-Options: SAMEORIGIN');
  header('Content-Disposition: '.($inline?'inline':'attachment').'; filename="document-'.(int)$doc['id'].'.'.pathinfo($doc['filename'],PATHINFO_EXTENSION).'"; filename*=UTF-8\'\''.rawurlencode($doc['filename']));
  header('Content-Length: '.filesize($path));
  if($_SERVER['REQUEST_METHOD']!=='HEAD')readfile($path);exit;
 }
 fail('Unknown action.',404);
}catch(Throwable $e){error_log('Download Center VCR: '.$e->getMessage());reply(['error'=>'Document service temporarily unavailable.'],503);}
