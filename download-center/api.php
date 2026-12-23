<?php
declare(strict_types=1);
require dirname(__DIR__).'/document-portal/core.php';
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');header('Pragma: no-cache');header('Expires: 0');header('X-Content-Type-Options: nosniff');header('X-Frame-Options: SAMEORIGIN');
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true))fail('Method not allowed.',405);
try {
 $action=$_GET['action']??'list';
 $builtins=json_decode(file_get_contents(__DIR__.'/documents.json'),true,512,JSON_THROW_ON_ERROR);
 $p=null;$unavailable=false;
 // Packaged PDFs work even before the private portal has been installed.
 if(is_file(data_dir().'/portal.sqlite')){try{$p=db();}catch(Throwable $e){$unavailable=true;error_log('Download Center: database unavailable');}}
 if(in_array($action,['catalog-list','catalog-open','catalog-download'],true)){
  if($unavailable)fail('Catalog service temporarily unavailable.',503);
  if($action==='catalog-list'){
   $docs=$p?$p->query('SELECT id,title,filename,bytes FROM catalog_documents ORDER BY id DESC')->fetchAll():[];
   foreach($docs as &$d)$d['id']='catalog-'.$d['id'];
   unset($d);
   reply(['documents'=>$docs,'total'=>count($docs)]);
  }
  $id=$_GET['id']??'';
  if(!$p||!is_string($id)||!preg_match('/^catalog-([1-9][0-9]*)$/D',$id,$m))fail('Catalog unavailable.',404);
  $q=$p->prepare('SELECT filename,stored FROM catalog_documents WHERE id=?');
  $q->execute([$m[1]]);$doc=$q->fetch();
  $file=$doc?@fopen(data_dir().'/files/'.$doc['stored'],'rb'):false;
  if(!$file)fail('Catalog unavailable.',404);
  header('Content-Type: application/pdf');
  $disposition=$action==='catalog-open'?'inline':'attachment';
  header("Content-Disposition: $disposition; filename=\"catalog.pdf\"; filename*=UTF-8''".rawurlencode($doc['filename']));
  header('Content-Length: '.fstat($file)['size']);
  if($_SERVER['REQUEST_METHOD']!=='HEAD')fpassthru($file);
  fclose($file);exit;
 }
 if($action==='list'){
  $docs=[];foreach($builtins as $d){unset($d['path']);$docs[]=$d;}
  if($p){$up=[];foreach($p->query('SELECT id,title,filename,bytes,created FROM download_documents ORDER BY id DESC')->fetchAll() as $d){$d['id']='upload-'.$d['id'];$d['kind']='PDF document';$up[]=$d;}
   // v454: administrator's order; uploads without a position (new ones) come first, newest first.
   $docs=order_apply($p,'tds',array_merge($up,$docs),fn($d)=>$d['id']);}
  reply(['documents'=>$docs,'total'=>count($docs),'uploads_unavailable'=>$unavailable]);
 }
 if($action!=='file')fail('Unknown action.',404);
 $id=(string)($_GET['id']??'');$doc=null;$path=null;
 foreach($builtins as $d)if($d['id']===$id){$doc=$d;$path=dirname(__DIR__).'/'.$d['path'];break;}
 if(!$doc&&preg_match('/^upload-([1-9][0-9]*)$/D',$id,$m)){
  if($unavailable)fail('Document service temporarily unavailable.',503);
  if($p){$q=$p->prepare('SELECT title,filename,stored FROM download_documents WHERE id=?');$q->execute([(int)$m[1]]);$doc=$q->fetch();if($doc)$path=data_dir().'/files/'.$doc['stored'];}
 }
 if(!$doc||!$path||!is_file($path))fail('Document unavailable.',404);
 // v392: this endpoint serves visitors only for the on-page viewer: no attachment, and only to the viewer's request.
 // Signed-in users download through /document-portal/vcr.php?action=dcfile, which can see the portal session.
 if(isset($_GET['download'])||($_SERVER['HTTP_X_DC_VIEW']??'')!=='1')fail('This document can be viewed on the Download Center page.',403);
 header('Content-Type: application/pdf');header("Content-Security-Policy: frame-ancestors 'self'");
 header('Content-Disposition: '.(isset($_GET['download'])?'attachment':'inline').'; filename="document.pdf"; filename*=UTF-8\'\''.rawurlencode($doc['filename']));
 header('Content-Length: '.filesize($path));
 if($_SERVER['REQUEST_METHOD']!=='HEAD')readfile($path);exit;
}catch(Throwable $e){error_log('Download Center service error');fail('Document service temporarily unavailable.',503);}
