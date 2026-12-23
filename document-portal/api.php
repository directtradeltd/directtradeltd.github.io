<?php
declare(strict_types=1);
require __DIR__.'/core.php';

header('Cache-Control: no-store, private');header('X-Content-Type-Options: nosniff');header('X-Frame-Options: DENY');header('Referrer-Policy: no-referrer');
$local=in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
$secure=isset($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off';
if(!$secure&&!$local)fail('HTTPS is required.',403);
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
session_name('DT_PORTAL');session_set_cookie_params(['lifetime'=>0,'path'=>'/document-portal/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);session_start();
try {
 $p=db();$u=current_user($p);$_SESSION['csrf']??=bin2hex(random_bytes(32));
 $action=$_GET['action']??'state';
 if($_SERVER['REQUEST_METHOD']==='POST'){
  if(!hash_equals($_SESSION['csrf'],(string)($_POST['csrf']??'')))fail('Session expired. Reload and try again.',403);
 }elseif(!in_array($action,['state','documents','users','file','access-requests','folders','folder-documents'],true))fail('Method not allowed.',405);
 if($action==='state'){
  $counts=array_fill_keys(array_keys(CATEGORIES),0);$counts['operations']=0;
  if($u){
   if($u['role']==='admin'){$q=$p->query('SELECT category,COUNT(*) c FROM documents WHERE folder_id IS NULL GROUP BY category');}
   else{$q=$p->prepare('SELECT d.category,COUNT(*) c FROM documents d JOIN access a ON a.document_id=d.id WHERE a.user_id=? AND d.folder_id IS NULL GROUP BY d.category');$q->execute([$u['id']]);}
   foreach($q->fetchAll() as $row)if(isset($counts[$row['category']]))$counts[$row['category']]=(int)$row['c'];
   $counts['operations']=(int)$p->query("SELECT COUNT(*) FROM documents WHERE category='operations'")->fetchColumn();
  }
  reply(['user'=>$u?array_intersect_key($u,array_flip(['id','username','role'])):null,'csrf'=>$_SESSION['csrf'],'categories'=>CATEGORIES,'counts'=>$counts]);
 }
 if($action==='login'){
  $username=strtolower(trim((string)($_POST['username']??'')));$password=(string)($_POST['password']??'');
  if(strlen($username)>80||strlen($password)>1024)fail('Invalid username or password.',401);
  $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'');$account=hash('sha256',$username);$now=time();
  $p->exec('BEGIN IMMEDIATE');
  $q=$p->prepare('DELETE FROM attempts WHERE at<?');$q->execute([$now-900]);
  $q=$p->prepare('SELECT SUM(ip=?) AS ips,SUM(account=?) AS accounts FROM attempts');$q->execute([$ip,$account]);$count=$q->fetch();
  if((int)$count['ips']>=30||(int)$count['accounts']>=10){$p->exec('COMMIT');header('Retry-After: 900');fail('Too many attempts. Try again in 15 minutes.',429);}
  $q=$p->prepare('INSERT INTO attempts VALUES(?,?,?)');$q->execute([$ip,$account,$now]);$p->exec('COMMIT');
  $q=$p->prepare('SELECT * FROM users WHERE username=?');$q->execute([$username]);$record=$q->fetch();
  $hash=$record['password']??'$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
  if(!password_verify($password,$hash)||!$record||!$record['active'])fail('Invalid username or password.',401);
  session_regenerate_id(true);$_SESSION=['uid'=>(int)$record['id'],'version'=>(int)$record['version'],'started'=>$now,'last'=>$now,'csrf'=>bin2hex(random_bytes(32))];
  audit($p,'login');reply(['ok'=>true]);
 }

 if($action==='request-access'){
  public_limit($p,'access-request',5);
  $name=trim((string)($_POST['full_name']??''));$company=trim((string)($_POST['company']??''));
  $email=strtolower(trim((string)($_POST['email']??'')));$reason=trim((string)($_POST['reason']??''));
  if($name===''||strlen($name)>240||$company===''||strlen($company)>240||$reason===''||strlen($reason)>4000||strlen($email)>254||!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Enter your name, company, valid email and reason for access.');
  // Do not disclose whether an email already has a pending, rejected or approved request.
  $q=$p->prepare("INSERT OR IGNORE INTO access_requests(full_name,company,email,reason,created) VALUES(?,?,?,?,?)");
  $q->execute([$name,$company,$email,$reason,gmdate('c')]);
  if($q->rowCount()===1){
   $requestId=(int)$p->lastInsertId();
   $sent=access_request_mail($requestId,$name,$company,$email,$reason);
   audit($p,$sent?'request-notification-accepted':'request-notification-failed',$requestId);
   if(!$sent)error_log('Document portal: access request notification failed for request #'.$requestId);
  }
  reply(['ok'=>true]);
 }
 if($action==='accept-invitation'){
  public_limit($p,'accept-invitation',15);
  $token=(string)($_POST['token']??'');$username=strtolower(trim((string)($_POST['username']??'')));$password=(string)($_POST['password']??'');
  if(!preg_match('/^[a-f0-9]{64}$/D',$token))fail('This invitation is invalid or expired. Ask the administrator for a new link.');
  if(!preg_match('/^[a-z0-9][a-z0-9._@-]{2,79}$/D',$username))fail('Username must be 3–80 letters, numbers or . _ @ -');
  if(strlen($password)<12||strlen($password)>72)fail('Use a password of 12–72 bytes.');
  if($password!==(string)($_POST['confirm_password']??''))fail('Passwords do not match.');
  $p->exec('BEGIN IMMEDIATE');
  $q=$p->prepare("SELECT id FROM access_requests WHERE token_hash=? AND status='approved' AND expires>? AND user_id IS NULL");$q->execute([hash('sha256',$token),time()]);$id=$q->fetchColumn();
  if(!$id){$p->exec('ROLLBACK');fail('This invitation is invalid or expired. Ask the administrator for a new link.');}
  $q=$p->prepare('SELECT 1 FROM users WHERE username=?');$q->execute([$username]);if($q->fetchColumn()){$p->exec('ROLLBACK');fail('Username already exists. Choose another username.');}
  $q=$p->prepare("INSERT INTO users(username,password,role) VALUES(?,?,'viewer')");$q->execute([$username,password_hash($password,PASSWORD_DEFAULT)]);$uid=(int)$p->lastInsertId();
  $q=$p->prepare("UPDATE access_requests SET status='activated',user_id=?,token_hash=NULL,expires=NULL WHERE id=?");$q->execute([$uid,$id]);audit($p,'activate-invitation',(int)$id);$p->exec('COMMIT');
  reply(['ok'=>true]);
 }
 if(!$u)fail('Please sign in.',401);
 if($action==='logout'){audit($p,'logout');$_SESSION=[];session_destroy();setcookie(session_name(),'', ['expires'=>time()-3600,'path'=>'/document-portal/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);reply(['ok'=>true]);}
 if($action==='documents'){
  $category=(string)($_GET['category']??'');if(!isset(CATEGORIES[$category]))fail('Unknown category.');
  $sql='SELECT d.id,d.title,d.category,d.filename,d.mime,d.bytes,d.created,d.public FROM documents d WHERE category=?';$args=[$category];
  if($u['role']!=='admin'){$sql.=' AND EXISTS(SELECT 1 FROM access a WHERE a.document_id=d.id AND a.user_id=?)';$args[]=$u['id'];}
  $q=$p->prepare($sql.' ORDER BY created DESC,id DESC');$q->execute($args);$docs=$q->fetchAll();
  if(in_array($category,ORDER_LISTS,true))$docs=order_apply($p,$category,$docs,fn($d)=>$d['id']); // v454
  if($u['role']==='admin')foreach($docs as &$d){$q=$p->prepare('SELECT user_id FROM access WHERE document_id=?');$q->execute([$d['id']]);$d['users']=array_map('intval',$q->fetchAll(PDO::FETCH_COLUMN));}unset($d);
  reply(['documents'=>$docs]);
 }
 if($action==='folders'){
  $parentId=$_GET['parent_id']??'';
  if($parentId===''){$q=$p->query('SELECT id,name,created FROM folders WHERE parent_id IS NULL ORDER BY created DESC,id DESC');}
  else{$q=$p->prepare('SELECT id,name,created FROM folders WHERE parent_id=? ORDER BY created DESC,id DESC');$q->execute([(int)$parentId]);}
  $folders=$q->fetchAll();
  foreach($folders as &$f)$f['count']=folder_document_count($p,(int)$f['id']);unset($f);
  reply(['folders'=>$folders]);
 }
 if($action==='create-folder'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $name=trim((string)($_POST['name']??''));$parentId=(string)($_POST['parent_id']??'');
  if($name===''||strlen($name)>120||!preg_match('//u',$name)||preg_match('/[\x00-\x1f\x7f]/',$name))fail('Enter a folder name up to 120 characters.');
  $parent=null;if($parentId!==''){$q=$p->prepare('SELECT id FROM folders WHERE id=?');$q->execute([(int)$parentId]);if(!$q->fetchColumn())fail('Parent folder unavailable.',404);$parent=(int)$parentId;}
  $q=$p->prepare('INSERT INTO folders(name,created,parent_id) VALUES(?,?,?)');$q->execute([$name,gmdate('c'),$parent]);$id=(int)$p->lastInsertId();
  audit($p,'create-folder',$id);reply(['ok'=>true,'id'=>$id,'name'=>$name]);
 }
 if($action==='rename-folder'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);$name=trim((string)($_POST['name']??''));
  if($name===''||strlen($name)>120||!preg_match('//u',$name)||preg_match('/[\x00-\x1f\x7f]/',$name))fail('Enter a folder name up to 120 characters.');
  $q=$p->prepare('SELECT id FROM folders WHERE id=?');$q->execute([$id]);if(!$q->fetchColumn())fail('Folder unavailable.',404);
  $q=$p->prepare('UPDATE folders SET name=? WHERE id=?');$q->execute([$name,$id]);audit($p,'rename-folder',$id);reply(['ok'=>true]);
 }
 if($action==='delete-folder'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);$q=$p->prepare('SELECT id FROM folders WHERE id=?');$q->execute([$id]);if(!$q->fetchColumn())fail('Folder unavailable.',404);
  $q=$p->prepare('SELECT COUNT(*) FROM folders WHERE parent_id=?');$q->execute([$id]);$children=(int)$q->fetchColumn();
  $q=$p->prepare('SELECT COUNT(*) FROM documents WHERE folder_id=?');$q->execute([$id]);$docs=(int)$q->fetchColumn();
  if($children>0||$docs>0)fail('This folder is not empty. Delete its contents first.');
  $q=$p->prepare('DELETE FROM folders WHERE id=?');$q->execute([$id]);audit($p,'delete-folder',$id);reply(['ok'=>true]);
 }
 if($action==='folder-documents'){
  $folderId=$_GET['folder_id']??'';
  if($folderId===''){$q=$p->prepare("SELECT id,title,category,filename,mime,bytes,created FROM documents WHERE folder_id IS NULL AND category='operations' ORDER BY created DESC,id DESC");$q->execute();$docs=$q->fetchAll();reply(['folder'=>null,'path'=>[],'documents'=>$docs]);}
  $folderId=(int)$folderId;$q=$p->prepare('SELECT id,name,parent_id FROM folders WHERE id=?');$q->execute([$folderId]);$folder=$q->fetch();if(!$folder)fail('Folder unavailable.',404);
  $q=$p->prepare('SELECT id,title,category,filename,mime,bytes,created FROM documents WHERE folder_id=? ORDER BY created DESC,id DESC');$q->execute([$folderId]);$docs=$q->fetchAll();
  reply(['folder'=>$folder,'path'=>folder_path($p,$folderId),'documents'=>$docs]);
 }
 if($action==='folder-upload'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $folderIdRaw=(string)($_POST['folder_id']??'');$folderId=null;
  if($folderIdRaw!==''){$folderId=(int)$folderIdRaw;$q=$p->prepare('SELECT id FROM folders WHERE id=?');$q->execute([$folderId]);if(!$q->fetchColumn())fail('Folder unavailable.',404);}
  $files=$_FILES['documents']??null;if(!$files||!is_array($files['name'])||!count($files['name']))fail('Choose at least one file.');
  if(count($files['name'])>50)fail('Add at most 50 files at a time.');
  $types=['pdf'=>'application/pdf','png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document','xlsx'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
  $uploaded=0;$failed=[];
  for($i=0;$i<count($files['name']);$i++){
   try{
    if($files['error'][$i]!==UPLOAD_ERR_OK)throw new RuntimeException('Upload failed.');
    $tmp=$files['tmp_name'][$i];$size=(int)$files['size'][$i];
    if(!is_uploaded_file($tmp)||$size<1||$size>20*1024*1024)throw new RuntimeException('Maximum file size is 20 MB.');
    $filename=basename(str_replace('\\','/', $files['name'][$i]));$ext=strtolower(pathinfo($filename,PATHINFO_EXTENSION));
    if(strlen($filename)>180||preg_match('/[\x00-\x1f\x7f]/',$filename))throw new RuntimeException('Invalid filename.');
    if(!isset($types[$ext]))throw new RuntimeException('Allowed formats: PDF, PNG, JPG, DOCX, XLSX.');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($tmp);
    if(in_array($ext,['docx','xlsx'],true)){
     $zip=new ZipArchive();if($zip->open($tmp)!==true)throw new RuntimeException('Invalid Office document.');
     $marker=$ext==='docx'?'word/document.xml':'xl/workbook.xml';$valid=$zip->locateName('[Content_Types].xml')!==false&&$zip->locateName($marker)!==false;
     for($j=0;$j<$zip->numFiles;$j++){if(stripos($zip->getNameIndex($j),'vbaProject')!==false)$valid=false;}
     $zip->close();if(!$valid)throw new RuntimeException('Only non-macro DOCX and XLSX documents are allowed.');$mime=$types[$ext];
    }elseif($mime!==$types[$ext])throw new RuntimeException('File content does not match its extension.');
    $title=trim(pathinfo($filename,PATHINFO_FILENAME));if($title==='')$title=$filename;if(strlen($title)>240)$title=substr($title,0,240);
    $stored=bin2hex(random_bytes(24)).'.bin';$path=data_dir().'/files/'.$stored;
    if(!move_uploaded_file($tmp,$path))throw new RuntimeException('Could not save the document.');chmod($path,0600);
    try{
     $q=$p->prepare('INSERT INTO documents(title,category,filename,stored,mime,bytes,created,folder_id) VALUES(?,?,?,?,?,?,?,?)');
     $q->execute([$title,'operations',$filename,$stored,$mime,$size,gmdate('c'),$folderId]);audit($p,'folder-upload',(int)$p->lastInsertId());
    }catch(Throwable $e){unlink($path);throw $e;}
    $uploaded++;
   }catch(Throwable $e){$failed[]=['name'=>$files['name'][$i]??'','reason'=>$e->getMessage()];}
  }
  reply(['ok'=>true,'uploaded'=>$uploaded,'failed'=>$failed]);
 }
 if($action==='file'){
  $doc=allowed($p,$u,(int)($_GET['id']??0));if(!$doc)fail('Document unavailable.',404);
  $path=data_dir().'/files/'.$doc['stored'];if(!is_file($path))fail('Document unavailable.',404);
  audit($p,'download',(int)$doc['id']);session_write_close();
  $inline=($_GET['view']??'')==='1' && in_array($doc['mime'],['application/pdf','image/png','image/jpeg'],true);
  header('Content-Type: '.$doc['mime']);header('Content-Security-Policy: sandbox; default-src \'none\'; frame-ancestors \'none\'');
  header('Content-Disposition: '.($inline?'inline':'attachment').'; filename="document-'.(int)$doc['id'].'.'.pathinfo($doc['filename'],PATHINFO_EXTENSION).'"; filename*=UTF-8\'\''.rawurlencode($doc['filename']));
  header('Content-Length: '.filesize($path));readfile($path);exit;
 }
 if($u['role']!=='admin')fail('Administrator access required.',403);
 if(in_array($action,['download-upload','download-delete'],true))require __DIR__.'/download-admin.php';
 // v454: save the order of one list. The posted ids must be exactly the list's current documents.
 if($action==='reorder'){
  $list=(string)($_POST['list']??'');if(!in_array($list,ORDER_LISTS,true))fail('Unknown list.');
  $ids=json_decode((string)($_POST['order']??''),true);
  if(!is_array($ids)||!array_is_list($ids)||count($ids)>5000)fail('Invalid order.');
  foreach($ids as $id)if(!is_string($id)||strlen($id)>80)fail('Invalid order.');
  $now=order_ids($p,$list);$a=$ids;$b=$now;sort($a);sort($b);
  if(count($ids)!==count(array_unique($ids))||$a!==$b)fail('The list changed in the meantime. Reload it and try again.',409);
  $p->beginTransaction();
  try{
   $q=$p->prepare('DELETE FROM doc_order WHERE list=?');$q->execute([$list]);
   $q=$p->prepare('INSERT INTO doc_order(list,doc,pos) VALUES(?,?,?)');foreach($ids as $i=>$id)$q->execute([$list,$id,$i+1]);
   audit($p,'reorder-'.$list);$p->commit();
  }catch(Throwable $e){if($p->inTransaction())$p->rollBack();throw $e;}
  reply(['ok'=>true]);
 }

 if($action==='access-requests')reply(['requests'=>$p->query('SELECT id,full_name,company,email,reason,status,created,reviewed,expires,user_id,mail_status FROM access_requests ORDER BY id DESC LIMIT 500')->fetchAll()]);
 if($action==='review-request'){
  $id=(int)($_POST['id']??0);$decision=(string)($_POST['decision']??'');
  if(!in_array($decision,['approve','reject','resend'],true))fail('Invalid decision.');
  $p->exec('BEGIN IMMEDIATE');
  $q=$p->prepare('SELECT * FROM access_requests WHERE id=?');$q->execute([$id]);$r=$q->fetch();
  if(!$r||$r['status']==='activated'){$p->exec('ROLLBACK');fail('Request unavailable or already activated.');}
  if($decision==='reject'){
   $q=$p->prepare("UPDATE access_requests SET status='rejected',reviewed=?,token_hash=NULL,expires=NULL,mail_status=NULL WHERE id=?");$q->execute([gmdate('c'),$id]);audit($p,'reject-request',$id);$p->exec('COMMIT');reply(['ok'=>true]);
  }
  if($decision==='resend'&&$r['status']!=='approved'){$p->exec('ROLLBACK');fail('Approve the request first.');}
  $token=bin2hex(random_bytes(32));$expires=time()+86400;
  $q=$p->prepare("UPDATE access_requests SET status='approved',reviewed=?,token_hash=?,expires=?,mail_status='not_sent' WHERE id=?");
  $q->execute([gmdate('c'),hash('sha256',$token),$expires,$id]);audit($p,'invite-request',$id);$p->exec('COMMIT');
  $link='https://direct-trade.com.tr/document-portal/#invite='.$token;
  $sent=invitation_mail($r['email'],$link);
  $q=$p->prepare('UPDATE access_requests SET mail_status=? WHERE id=?');$q->execute([$sent?'accepted_by_server':'failed',$id]);
  reply(['ok'=>true,'invitation_url'=>$link,'mail_accepted'=>$sent,'expires'=>$expires]);
 }
 if($action==='users')reply(['users'=>$p->query('SELECT id,username,role,active FROM users ORDER BY username')->fetchAll()]);
 if($action==='create-user'){
  $username=strtolower(trim((string)($_POST['username']??'')));$password=(string)($_POST['password']??'');
  if(!preg_match('/^[a-z0-9][a-z0-9._@-]{2,79}$/D',$username))fail('Username must be 3–80 letters, numbers or . _ @ -');
  if(strlen($password)<12||strlen($password)>72)fail('Use a password of 12–72 bytes.');
  $q=$p->prepare('SELECT 1 FROM users WHERE username=?');$q->execute([$username]);if($q->fetch())fail('Username already exists.');
  $q=$p->prepare('INSERT INTO users(username,password,role) VALUES(?,?,?)');$q->execute([$username,password_hash($password,PASSWORD_DEFAULT),'viewer']);audit($p,'create-user',(int)$p->lastInsertId());reply(['ok'=>true]);
 }
 if($action==='update-user'){
  $id=(int)($_POST['id']??0);$q=$p->prepare('SELECT * FROM users WHERE id=?');$q->execute([$id]);$target=$q->fetch();
  if(!$target||$target['role']==='admin')fail('Administrator accounts are managed by the server installer.');
  $active=($_POST['active']??'')==='1'?1:0;$password=(string)($_POST['password']??'');
  if($password!==''&&(strlen($password)<12||strlen($password)>72))fail('Use a password of 12–72 bytes.');
  $q=$p->prepare('UPDATE users SET active=?,password=?,version=version+1 WHERE id=?');$q->execute([$active,$password!==''?password_hash($password,PASSWORD_DEFAULT):$target['password'],$id]);audit($p,'update-user',$id);reply(['ok'=>true]);
 }
 if($action==='upload'){
  $title=trim((string)($_POST['title']??''));$category=(string)($_POST['category']??'');$userIds=ids($p,(string)($_POST['users']??'[]'));
  if($title===''||strlen($title)>240||!isset(CATEGORIES[$category]))fail('Enter a title and valid category.');
  $f=$_FILES['document']??null;if(!$f||is_array($f['error'])||$f['error']!==UPLOAD_ERR_OK)fail('Upload failed. Check the server upload limit.');
  if(!is_uploaded_file($f['tmp_name'])||$f['size']<1||$f['size']>20*1024*1024)fail('Maximum file size is 20 MB.');
  $filename=basename(str_replace('\\','/', $f['name']));$ext=strtolower(pathinfo($filename,PATHINFO_EXTENSION));
  if(strlen($filename)>180||preg_match('/[\x00-\x1f\x7f]/',$filename))fail('Invalid filename.');
  $mime=(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);$types=['pdf'=>'application/pdf','png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document','xlsx'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
  if(!isset($types[$ext]))fail('Allowed formats: PDF, PNG, JPG, DOCX, XLSX.');
  if(in_array($ext,['docx','xlsx'],true)){
   $zip=new ZipArchive();if($zip->open($f['tmp_name'])!==true)fail('Invalid Office document.');
   $marker=$ext==='docx'?'word/document.xml':'xl/workbook.xml';$valid=$zip->locateName('[Content_Types].xml')!==false&&$zip->locateName($marker)!==false;
   for($i=0;$i<$zip->numFiles;$i++){if(stripos($zip->getNameIndex($i),'vbaProject')!==false)$valid=false;}
   $zip->close();if(!$valid)fail('Only non-macro DOCX and XLSX documents are allowed.');$mime=$types[$ext];
  }elseif($mime!==$types[$ext])fail('File content does not match its extension.');
  $stored=bin2hex(random_bytes(24)).'.bin';$path=data_dir().'/files/'.$stored;
  if(!move_uploaded_file($f['tmp_name'],$path))fail('Could not save the document.',500);chmod($path,0600);
  try{$p->beginTransaction();$public=$category==='disclosures'||($category==='certificates'&&($_POST['public']??'')==='1')?1:0;
   $q=$p->prepare('INSERT INTO documents(title,category,filename,stored,mime,bytes,created,public) VALUES(?,?,?,?,?,?,?,?)');$q->execute([$title,$category,$filename,$stored,$mime,(int)$f['size'],gmdate('c'),$public]);$id=(int)$p->lastInsertId();
   $q=$p->prepare('INSERT INTO access VALUES(?,?)');foreach($userIds as $uid)$q->execute([$id,$uid]);audit($p,'upload',$id);$p->commit();
  }catch(Throwable $e){if($p->inTransaction())$p->rollBack();unlink($path);throw $e;}reply(['ok'=>true]);
 }
 // Metadata-only edit: stable document id, stored file and access rows are untouched.
 if($action==='update-document'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);$doc=allowed($p,$u,$id);if(!$doc)fail('Document unavailable.',404);
  $title=trim((string)($_POST['title']??''));$filename=trim((string)($_POST['filename']??''));
  if($title===''||strlen($title)>240||!preg_match('//u',$title)||preg_match('/[\x00-\x1f\x7f]/',$title))fail('Enter a title up to 240 bytes.');
  if($filename===''||strlen($filename)>180||!preg_match('//u',$filename)||preg_match('/[\x00-\x1f\x7f\\\\\/:*?"<>|]/',$filename)||str_ends_with($filename,'.'))fail('Enter a valid filename up to 180 bytes, without path or special filename characters.');
  $ext=pathinfo($doc['filename'],PATHINFO_EXTENSION);
  if(strtolower(pathinfo($filename,PATHINFO_EXTENSION))!==strtolower($ext)||trim(pathinfo($filename,PATHINFO_FILENAME),'. ')==='')fail('Keep the original file extension: .'.$ext);
  $p->beginTransaction();
  $q=$p->prepare('UPDATE documents SET title=?,filename=? WHERE id=?');$q->execute([$title,$filename,$id]);
  audit($p,'update-document',$id);$p->commit();reply(['ok'=>true]);
 }
 if($action==='permissions'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);if(!allowed($p,$u,$id))fail('Document unavailable.',404);$userIds=ids($p,(string)($_POST['users']??'[]'));
  $p->beginTransaction();$q=$p->prepare('DELETE FROM access WHERE document_id=?');$q->execute([$id]);$q=$p->prepare('INSERT INTO access VALUES(?,?)');foreach($userIds as $uid)$q->execute([$id,$uid]);audit($p,'permissions',$id);$p->commit();reply(['ok'=>true]);
 }
 // v376: certificates can be shown in or hidden from the public Download Center, one document at a time.
 if($action==='set-public'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);$doc=allowed($p,$u,$id);if(!$doc)fail('Document unavailable.',404);
  if($doc['category']!=='certificates')fail('Only certificates have a public option.');
  $value=($_POST['public']??'')==='1'?1:0;
  $q=$p->prepare('UPDATE documents SET public=? WHERE id=?');$q->execute([$value,$id]);audit($p,$value?'make-public':'make-private',$id);reply(['ok'=>true,'public'=>$value]);
 }
 if($action==='delete-document'){
  if($u['role']!=='admin')fail('Administrator access required.',403);
  $id=(int)($_POST['id']??0);$doc=allowed($p,$u,$id);if(!$doc)fail('Document unavailable.',404);
  $p->beginTransaction();$q=$p->prepare('DELETE FROM documents WHERE id=?');$q->execute([$id]);audit($p,'delete-document',$id);$p->commit();$path=data_dir().'/files/'.$doc['stored'];if(is_file($path))unlink($path);reply(['ok'=>true]);
 }
 fail('Unknown action.',404);
}catch(Throwable $e){error_log('Document portal: '.$e->getMessage());reply(['error'=>'Portal unavailable. Please contact the administrator.'],503);}
