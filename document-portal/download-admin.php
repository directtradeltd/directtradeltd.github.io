<?php
// Included only after api.php verifies the session, CSRF token and admin role.
if (!isset($u) || $u['role'] !== 'admin') { http_response_code(403); exit; }
$category=$_POST['category']??'tds';
if(!in_array($category,['tds','catalogs'],true))fail('Invalid download category.');
$isCatalog=$category==='catalogs';
$table=$isCatalog?'catalog_documents':'download_documents';
$auditPrefix=$isCatalog?'catalog':'download-center';
if ($action === 'download-upload') {
 $title=trim((string)($_POST['title']??''));
 if($title===''||strlen($title)>240)fail('Enter a document title (maximum 240 bytes).');
 $f=$_FILES['document']??null;
 if(!$f||is_array($f['error'])||$f['error']!==UPLOAD_ERR_OK)fail('Upload failed. Check the server upload limit.');
 if(!is_uploaded_file($f['tmp_name'])||$f['size']<1||$f['size']>20*1024*1024)fail('Maximum file size is 20 MB.');
 $filename=basename(str_replace('\\','/',$f['name']));
 if(strlen($filename)>180||preg_match('/[\x00-\x1f\x7f]/',$filename))fail('Invalid filename.');
 if(strtolower(pathinfo($filename,PATHINFO_EXTENSION))!=='pdf'||(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])!=='application/pdf'||file_get_contents($f['tmp_name'],false,null,0,5)!=='%PDF-')fail('Choose a valid PDF document.');
 $stored=bin2hex(random_bytes(24)).'.bin';$path=data_dir().'/files/'.$stored;
 if(!move_uploaded_file($f['tmp_name'],$path))fail('Could not save the document.',500);
 chmod($path,0600);
 try{
  $p->beginTransaction();$q=$p->prepare("INSERT INTO $table(title,filename,stored,bytes,created) VALUES(?,?,?,?,?)");
  $q->execute([$title,$filename,$stored,(int)$f['size'],gmdate('c')]);$id=(int)$p->lastInsertId();audit($p,$auditPrefix.'-upload',$id);$p->commit();
 }catch(Throwable $e){if($p->inTransaction())$p->rollBack();unlink($path);throw $e;}
 reply(['ok'=>true,'id'=>($isCatalog?'catalog-':'upload-').$id]);
}
if ($action === 'download-delete') {
 $id=(int)($_POST['id']??0);$q=$p->prepare("SELECT stored FROM $table WHERE id=?");$q->execute([$id]);$doc=$q->fetch();
 if(!$doc)fail('Document unavailable.',404);
 $p->beginTransaction();$q=$p->prepare("DELETE FROM $table WHERE id=?");$q->execute([$id]);audit($p,$auditPrefix.'-delete',$id);$p->commit();
 $path=data_dir().'/files/'.$doc['stored'];if(is_file($path))unlink($path);reply(['ok'=>true]);
}
