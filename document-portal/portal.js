'use strict';
const $=id=>document.getElementById(id),portal=$('portal');
if(typeof portal.showModal==='function')portal.showModal();else{portal.setAttribute('open','');portal.classList.add('fallback');}
portal.addEventListener('cancel',e=>{e.preventDefault();location.assign('/');});
let state=null,userList=[],category=null;
function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
function message(text,error=false){$('status').replaceChildren();if(text)$('status').append(node('div',text,'message'+(error?' error':'')));}
async function request(action,data=null,params={}){
 const url=new URL('api.php',location.href);url.searchParams.set('action',action);for(const [k,v]of Object.entries(params))url.searchParams.set(k,v);
 const options={credentials:'same-origin',cache:'no-store'};
 if(data){const body=data instanceof FormData?data:new FormData();if(!(data instanceof FormData))for(const [k,v]of Object.entries(data))body.set(k,String(v));body.set('csrf',state?.csrf||'');options.method='POST';options.body=body;}
 const response=await fetch(url,options);let result;try{result=await response.json();}catch{throw Error('The portal service is unavailable. Please contact the administrator.');}
 if(!response.ok){if(response.status===401&&action!=='login')await load();throw Error(result.error||'Request failed.');}return result;
}
function setActiveSection(view){
 const sections={'categories-button':['categories','documents'],'upload-button':['upload-view'],'users-button':['users-view'],'requests-button':['requests-view'],'download-center-button':['download-center-view'],'operations-button':['operations']};
 for(const [id,views] of Object.entries(sections)){
  const button=$(id);const active=views.includes(view);
  button.classList.toggle('section-active',active);
  if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
}
function show(view){setActiveSection(view);for(const id of ['categories','documents','operations','upload-view','users-view','requests-view','download-center-view'])$(id).hidden=id!==view;$('catalogs-admin').hidden=view!=='categories'||state?.user?.role!=='admin';message('');$('portal').querySelector('.portal-body').scrollTop=0;}
function busy(form,callback){form.addEventListener('submit',async e=>{e.preventDefault();const btn=form.querySelector('[type="submit"]');btn.disabled=true;message('');try{await callback(new FormData(form));}catch(err){message(err.message,true);}finally{btn.disabled=false;}});}
async function load(){
 state=await request('state');const signed=!!state.user;
 for(const id of ['request-view','request-success','invitation-view'])$(id).hidden=true;
 $('login-view').hidden=signed;$('workspace').hidden=!signed;portal.classList.toggle('wide',signed);portal.setAttribute('aria-labelledby',signed?'workspace-title':'portal-title');
 document.querySelectorAll('.admin-only').forEach(el=>el.hidden=state.user?.role!=='admin');
 if(!signed){setActiveSection(null);$('login-password').value='';return;}
 $('account-name').textContent=state.user.username+' / '+(state.user.role==='admin'?'Administrator':'Document access');
 $('categories').replaceChildren();$('upload-category').replaceChildren();
 const descriptions={financial:'Financial reports and statements',company:'Registration and statutory corporate records',certificates:'Certifications and memberships',contracts:'Contracts and agreements',disclosures:'Public corporate disclosures'};
 for(const [key,title]of Object.entries(state.categories)){
  const button=node('button',undefined,'category');button.type='button';
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M5 3h9l5 5v13H5z M14 3v5h5 M8 12h8 M8 16h6');icon.append(path);
  const badge=node('span',String(state.counts?.[key]??0),'category-count');
  button.append(icon,badge,node('strong',title),node('span',descriptions[key]));button.addEventListener('click',()=>documents(key).catch(e=>message(e.message,true)));$('categories').append(button);
  const option=node('option',title);option.value=key;$('upload-category').append(option);
 }
 $('operations-badge').textContent=state.counts?.operations?String(state.counts.operations):'';
 uploadVisibility();
 show('categories');
 if(state.user.role==='admin')refreshCatalogs().catch(e=>{$('catalogs-list').textContent=e.message;});
}
async function getUsers(){userList=(await request('users')).users;return userList;}
function checks(container,selected=[]){container.replaceChildren();const viewers=userList.filter(u=>u.active&&u.role!=='admin');if(!viewers.length)container.append(node('p','No active viewers. Only administrators will have access.','muted'));
 for(const u of viewers){const label=node('label',undefined,'user-check');const input=document.createElement('input');input.type='checkbox';input.value=u.id;input.checked=selected.includes(u.id);label.append(input,node('span',u.username));container.append(label);}}
function selected(container){return [...container.querySelectorAll('input:checked')].map(e=>Number(e.value));}
// v391: pagination with a measured page size. For every list the number of rows per page is the largest
// number (up to a cap, not below a minimum) for which the portal window still fits the screen at 75% scale or more:
//   windowHeight(rows) <= (innerHeight - 48 - 32) / 0.75     (48 = site footer, 32 = margin, as in portal-fit.js)
// The list is rendered, measured and reduced one row at a time until the inequality holds.
const pages={},ZMIN=0.75,ZFLOOR=0.5,MINROWS={documents:3,operations:6,users:2,requests:2,dc:3},CAP={documents:10,operations:24,users:10,requests:8,dc:10},MOBILE={documents:6,operations:12,users:5,requests:4,dc:6};
let lastPager=null;
function portalFits(z){
 const D=$('portal');if(!D||innerWidth<=700)return true;
 D.style.zoom='';D.style.setProperty('max-height','none','important');
 return D.offsetHeight<=(innerHeight-48-32)/z;
}
function portalZoom(){ // same formula as portal-fit.js, applied at once so no unscaled frame is painted
 const D=$('portal');if(!D||innerWidth<=700)return;
 const need=D.offsetHeight,avail=innerHeight-48-32,k=Math.min(1,avail/need);D.style.zoom=k<1?Math.max(.5,k-.005).toFixed(3):'';
}
function pager(key,items,kind,renderPage,anchor){
 lastPager=[key,items,kind,renderPage,anchor];
 const total=items.length,start=Math.min(pages[key]||0,Math.max(0,total-1));
 let nav=document.getElementById(anchor.id+'-pager');
 if(!nav){nav=node('nav',undefined,'pager');nav.id=anchor.id+'-pager';nav.setAttribute('aria-label','Pages');anchor.after(nav);}
 const draw=per=>{
  const n=Math.max(1,Math.ceil(total/per)),pg=Math.min(Math.floor(start/per)+1,n);
  renderPage(items.slice((pg-1)*per,pg*per));
  nav.replaceChildren();nav.hidden=total<=per;
  if(total>per){
   nav.append(node('span','Showing '+((pg-1)*per+1)+'–'+Math.min(pg*per,total)+' of '+total,'pager-range'));
   const go=p=>{pages[key]=(p-1)*per;pager(key,items,kind,renderPage,anchor);const c=document.getElementById(anchor.id+'-pager')?.querySelector('[aria-current]');if(c)c.focus();};
   const btn=(label,p,dis,cur)=>{const b=node('button',label,'quiet');b.type='button';b.disabled=dis;if(cur)b.setAttribute('aria-current','page');b.addEventListener('click',()=>go(p));nav.append(b);};
   // at most 7 page buttons (1 … current±1 … last) so the bar never wraps onto extra lines
   btn('Previous',pg-1,pg===1);let prev=0;for(let i=1;i<=n;i++){if(i===1||i===n||Math.abs(i-pg)<=1){if(i-prev>1)nav.append(node('span','…','pager-gap'));btn(String(i),i,false,i===pg);prev=i;}}btn('Next',pg+1,pg===n);
  }
 };
 if(innerWidth<=700){draw(MOBILE[kind]);return;}
 // 1) largest page size that keeps the window at >=75% scale, but not below a readable minimum;
 // 2) on very short screens keep that minimum and accept a smaller scale, never below 50% (the window must still fit).
 let per=Math.min(CAP[kind],Math.max(1,total));draw(per);
 const floor=Math.min(MINROWS[kind],per);
 while(per>floor&&!portalFits(ZMIN)){per--;draw(per);}
 while(per>1&&!portalFits(ZFLOOR)){per--;draw(per);}
 portalZoom();
}
let pagerTimer;addEventListener('resize',()=>{clearTimeout(pagerTimer);pagerTimer=setTimeout(()=>{if(lastPager&&lastPager[4].offsetParent)pager(...lastPager);},150);});
function hidePager(anchor){const nav=document.getElementById(anchor.id+'-pager');if(nav)nav.hidden=true;}

const FILE_ICONS={pdf:['#e0473d','PDF'],docx:['#2b6cb0','DOC'],xlsx:['#1e8e5a','XLS'],image:['#8b5cf6','IMG']};
function fileKind(d){if(d.mime==='application/pdf')return 'pdf';if(d.mime==='image/png'||d.mime==='image/jpeg')return 'image';if(d.mime.includes('spreadsheet'))return 'xlsx';if(d.mime.includes('wordprocessing'))return 'docx';return 'pdf';}
function fileTile(d,refresh){
 const kind=fileKind(d);const [color,label]=FILE_ICONS[kind];
 const tile=node('div',undefined,'file-tile');
 const open=node('a',undefined,'file-open');open.href='api.php?action=file&id='+d.id+(kind!=='docx'&&kind!=='xlsx'?'&view=1':'');if(kind!=='docx'&&kind!=='xlsx'){open.target='_blank';open.rel='noopener';}
 const icon=node('div',undefined,'file-icon');icon.style.background=color;
 if(kind==='image'){const img=document.createElement('img');img.src='api.php?action=file&id='+d.id+'&view=1';img.alt='';icon.append(img);icon.classList.add('has-image');}
 else icon.textContent=label;
 open.append(icon,node('span',d.title,'file-name'),node('span',(d.bytes/1024).toFixed(0)+' KB','file-meta'));
 tile.append(open);
 if(state.user.role==='admin'){
  const menuBtn=node('button','⋯','file-menu-btn');menuBtn.type='button';menuBtn.setAttribute('aria-label','More actions');
  const menu=node('div',undefined,'file-menu');menu.hidden=true;
  const dl=node('a','Download');dl.href='api.php?action=file&id='+d.id;menu.append(dl);
  const rename=node('button','Rename','quiet');rename.type='button';
  const renameForm=node('form',undefined,'permission-form');renameForm.hidden=true;
  const grid=node('div',undefined,'form-grid');
  const titleLabel=node('label','Document title');const titleInput=node('input');titleInput.name='title';titleInput.required=true;titleInput.maxLength=240;titleInput.value=d.title;titleLabel.append(titleInput);
  const filenameLabel=node('label','Download filename');const filenameInput=node('input');filenameInput.name='filename';filenameInput.required=true;filenameInput.maxLength=180;filenameInput.value=d.filename;filenameLabel.append(filenameInput);grid.append(titleLabel,filenameLabel);
  renameForm.append(grid);const renameSave=node('button','Save','quiet');renameSave.type='submit';renameForm.append(renameSave);
  rename.addEventListener('click',()=>renameForm.hidden=!renameForm.hidden);
  busy(renameForm,async data=>{data.set('id',d.id);await request('update-document',data);await refresh();message('Document updated.');});
  const del=node('button','Delete','quiet danger');del.type='button';del.addEventListener('click',async()=>{if(!confirm('Delete “'+d.title+'”? This cannot be undone.'))return;try{await request('delete-document',{id:d.id});await refresh();message('Document deleted.');}catch(e){message(e.message,true);}});
  menu.append(rename,renameForm,del);
  menuBtn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();document.querySelectorAll('.file-menu').forEach(m=>{if(m!==menu)m.hidden=true;});menu.hidden=!menu.hidden;});
  tile.append(menuBtn,menu);
 }
 return tile;
}
document.addEventListener('click',e=>{if(!e.target.closest('.file-tile'))document.querySelectorAll('.file-menu').forEach(m=>m.hidden=true);});
function documentRow(d,container,refresh){

 const row=node('article',undefined,'document-row');const isPublic=d.category==='disclosures'||(d.category==='certificates'&&Number(d.public)===1);row.append(node('h3',d.title),node('p',d.filename+' · '+new Date(d.created).toLocaleDateString()+' · '+(d.bytes/1024).toFixed(0)+' KB'+(isPublic?' · Public in Download Center':''),'document-meta'));
 const actions=node('div',undefined,'actions');
 for(const view of [true,false]){if(view&&!['application/pdf','image/png','image/jpeg'].includes(d.mime))continue;const a=node('a',view?'View document':'Download');a.href='api.php?action=file&id='+d.id+(view?'&view=1':'');if(view){a.target='_blank';a.rel='noopener';}actions.append(a);}
 if(state.user.role==='admin'){
  const edit=node('button','Access','quiet');edit.type='button';const form=node('form',undefined,'permission-form');form.hidden=true;form.append(node('p','Select the users who may access this document.','muted'));const list=node('div',undefined,'user-checks');checks(list,d.users);form.append(list);const save=node('button','Save Access','quiet');save.type='submit';form.append(save);edit.addEventListener('click',()=>form.hidden=!form.hidden);busy(form,async()=>{await request('permissions',{id:d.id,users:JSON.stringify(selected(list))});form.hidden=true;message('Access updated.');});actions.append(edit);
  const rename=node('button','Edit','quiet');rename.type='button';
  const renameForm=node('form',undefined,'permission-form');renameForm.hidden=true;
  const grid=node('div',undefined,'form-grid');
  const titleLabel=node('label','Document title');const titleInput=node('input');titleInput.name='title';titleInput.required=true;titleInput.maxLength=240;titleInput.value=d.title;titleLabel.append(titleInput);
  const filenameLabel=node('label','Download filename');const filenameInput=node('input');filenameInput.name='filename';filenameInput.required=true;filenameInput.maxLength=180;filenameInput.value=d.filename;filenameLabel.append(filenameInput);grid.append(titleLabel,filenameLabel);
  renameForm.append(grid,node('p','Keep the file extension. Document contents and access permissions stay the same.','muted'));
  const controls=node('div',undefined,'actions');const renameSave=node('button','Save Changes','quiet');renameSave.type='submit';const cancel=node('button','Cancel','quiet');cancel.type='button';controls.append(renameSave,cancel);renameForm.append(controls);
  rename.addEventListener('click',()=>{renameForm.hidden=!renameForm.hidden;rename.setAttribute('aria-expanded',String(!renameForm.hidden));if(!renameForm.hidden){form.hidden=true;titleInput.focus();}});
  cancel.addEventListener('click',()=>{renameForm.reset();titleInput.value=d.title;filenameInput.value=d.filename;renameForm.hidden=true;rename.setAttribute('aria-expanded','false');rename.focus();});
  busy(renameForm,async data=>{data.set('id',d.id);await request('update-document',data);await refresh();message('Document updated. Contents and access permissions are unchanged.');});
  actions.append(rename);row.append(renameForm);
  if(d.category==='certificates'){const pub=node('button',isPublic?'Make Private':'Make Public','quiet');pub.type='button';pub.addEventListener('click',async()=>{pub.disabled=true;try{await request('set-public',{id:d.id,public:isPublic?'0':'1'});await refresh();message(isPublic?'Certificate hidden from the Download Center.':'Certificate is now public in the Download Center.');}catch(e){message(e.message,true);pub.disabled=false;}});actions.append(pub);}
  const del=node('button','Delete','quiet danger');del.type='button';del.addEventListener('click',async()=>{if(!confirm('Delete “'+d.title+'”? This cannot be undone.'))return;del.disabled=true;try{await request('delete-document',{id:d.id});await refresh();message('Document deleted.');}catch(e){message(e.message,true);del.disabled=false;}});actions.append(del);row.append(actions,renameForm,form);
 }else row.append(actions);container.append(row);
}
async function documents(key,keep=false){
 if(!keep)pages['doc:'+key]=0;category=key;exitReorder();{const rb=$('documents').querySelector('.reorder-btn');if(rb)rb.hidden=true;}const data=await request('documents',null,{category:key});if(state.user.role==='admin')await getUsers();show('documents');$('category-title').textContent=state.categories[key];$('document-count').textContent=data.documents.length+' documents';$('document-list').replaceChildren();
 if(!data.documents.length){hidePager($('document-list'));$('document-list').append(node('p','No documents are available in this category.','empty'));return;}
 reorderButton($('document-list'),state.user.role==='admin'&&['certificates','disclosures'].includes(key)&&data.documents.length>1?key:null,()=>data.documents.map(d=>({id:String(d.id),title:d.title,meta:d.filename+' · '+new Date(d.created).toLocaleDateString()+(d.category==='disclosures'||Number(d.public)===1?' · Public':' · Private')})),()=>{notifyDownloadCenter();return documents(key,true);});
 pager('doc:'+key,data.documents,'documents',list=>{$('document-list').replaceChildren();for(const d of list)documentRow(d,$('document-list'),()=>documents(key,true));},$('document-list'));
}
let currentFolder=null;
function breadcrumb(path){
 const nav=$('folder-breadcrumb');nav.replaceChildren();
 const home=node('button','Operations');home.type='button';home.className='crumb';if(!path.length)home.setAttribute('aria-current','page');
 home.addEventListener('click',()=>folderView(null).catch(e=>message(e.message,true)));nav.append(home);
 path.forEach((seg,i)=>{
  nav.append(node('span',' / ','crumb-sep'));
  const btn=node('button',seg.name);btn.type='button';btn.className='crumb';
  if(i===path.length-1)btn.setAttribute('aria-current','page');
  else btn.addEventListener('click',()=>folderView(seg.id).catch(e=>message(e.message,true)));
  nav.append(btn);
 });
}
function folderTile(f,refresh){
 const tile=node('div',undefined,'file-tile');
 const open=node('button',undefined,'file-open');open.type='button';
 const icon=node('div',undefined,'file-icon folder-icon');
 icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor"/></svg>';
 open.append(icon,node('span',f.name,'file-name'),node('span',f.count===1?'1 file':f.count+' files','file-meta'));
 open.addEventListener('click',()=>folderView(f.id).catch(e=>message(e.message,true)));
 tile.append(open);
 if(state.user.role==='admin'){
  const menuBtn=node('button','⋯','file-menu-btn');menuBtn.type='button';menuBtn.setAttribute('aria-label','Folder actions');
  const menu=node('div',undefined,'file-menu');menu.hidden=true;
  const rename=node('button','Rename','quiet');rename.type='button';rename.addEventListener('click',async()=>{menu.hidden=true;const name=prompt('New folder name:',f.name);if(name===null)return;const trimmed=name.trim();if(!trimmed||trimmed===f.name)return;try{await request('rename-folder',{id:f.id,name:trimmed});await refresh();message('Folder renamed.');}catch(e){message(e.message,true);}});
  const del=node('button','Delete Folder','quiet danger');del.type='button';del.addEventListener('click',async()=>{menu.hidden=true;if(!confirm('Delete “'+f.name+'”?'))return;try{await request('delete-folder',{id:f.id});await refresh();message('Folder deleted.');}catch(e){message(e.message,true);}});
  menu.append(rename,del);
  menuBtn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();document.querySelectorAll('.file-menu').forEach(m=>{if(m!==menu)m.hidden=true;});menu.hidden=!menu.hidden;});
  tile.append(menuBtn,menu);
 }
 return tile;
}
async function folderView(folderId,keep=false){
 const okey='op:'+(folderId||'root');if(!keep)pages[okey]=0;
 currentFolder=folderId;
 const [foldersData,docsData,freshState]=await Promise.all([
  request('folders',null,folderId?{parent_id:folderId}:{}),
  request('folder-documents',null,folderId?{folder_id:folderId}:{}),
  request('state')
 ]);
 state.counts=freshState.counts;$('operations-badge').textContent=state.counts?.operations?String(state.counts.operations):'';
 show('operations');
 breadcrumb(docsData.path);
 $('folder-title').textContent=docsData.folder?docsData.folder.name:'Operations';
 const total=foldersData.folders.length+docsData.documents.length;
 $('folder-document-count').textContent=docsData.documents.length+' file(s), '+foldersData.folders.length+' folder(s)';
 $('operations-admin-bar').hidden=state.user.role!=='admin';
 $('folder-form').hidden=true;$('folder-form').reset();
 $('folder-upload').hidden=state.user.role!=='admin';
 const items=foldersData.folders.map(f=>['f',f]).concat(docsData.documents.map(d=>['d',d]));
 pager(okey,items,'operations',list=>{$('folder-grid').replaceChildren();$('folder-document-list').replaceChildren();
  for(const [t,x] of list){if(t==='f')$('folder-grid').append(folderTile(x,()=>folderView(folderId,true)));else $('folder-document-list').append(fileTile(x,()=>folderView(folderId,true)));}},$('folder-document-list'));
 if(!foldersData.folders.length&&!docsData.documents.length)$('folder-document-list').append(node('p','This folder is empty.'+(state.user.role==='admin'?' Use “+ New Folder” or add files below.':''),'empty'));
}
$('new-folder-button').addEventListener('click',()=>{$('folder-form').hidden=!$('folder-form').hidden;if(!$('folder-form').hidden)$('folder-form').querySelector('input').focus();});
$('folder-form-cancel').addEventListener('click',()=>{$('folder-form').reset();$('folder-form').hidden=true;});
busy($('folder-form'),async data=>{if(currentFolder)data.set('parent_id',currentFolder);await request('create-folder',data);$('folder-form').reset();$('folder-form').hidden=true;await folderView(currentFolder,true);message('Folder created.');});
async function uploadFolderFiles(files){
 if(!files||!files.length)return;
 const data=new FormData();if(currentFolder)data.set('folder_id',currentFolder);for(const f of files)data.append('documents[]',f);
 message('Uploading '+files.length+' file(s)…');
 try{
  const result=await request('folder-upload',data);
  await folderView(currentFolder,true);
  if(result.failed.length)message(result.uploaded+' file(s) uploaded. '+result.failed.length+' failed: '+result.failed.map(f=>f.name+' — '+f.reason).join('; '),true);
  else message(result.uploaded+' file(s) uploaded.');
 }catch(e){message(e.message,true);}
}
$('folder-files-input').addEventListener('change',e=>{uploadFolderFiles([...e.target.files]);e.target.value='';});
$('folder-dropzone').addEventListener('click',()=>$('folder-files-input').click());
$('folder-dropzone').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('folder-files-input').click();}});
$('folder-dropzone').addEventListener('dragover',e=>{e.preventDefault();$('folder-dropzone').classList.add('drag');});
$('folder-dropzone').addEventListener('dragleave',()=>$('folder-dropzone').classList.remove('drag'));
$('folder-dropzone').addEventListener('drop',e=>{e.preventDefault();$('folder-dropzone').classList.remove('drag');uploadFolderFiles([...e.dataTransfer.files]);});
document.addEventListener('paste',e=>{if($('operations').hidden||state.user?.role!=='admin')return;const files=[...(e.clipboardData?.files||[])];if(files.length)uploadFolderFiles(files);});

busy($('login-form'),async data=>{await request('login',data);$('login-form').reset();await load();});
$('password-toggle').addEventListener('click',()=>{const show=$('login-password').type==='password';$('login-password').type=show?'text':'password';$('password-toggle').textContent=show?'Hide':'Show';$('password-toggle').setAttribute('aria-label',show?'Hide password':'Show password');$('password-toggle').setAttribute('aria-pressed',String(show));});
$('sign-out').addEventListener('click',async()=>{try{await request('logout',{});await load();message('You have signed out.');}catch(e){message(e.message,true);}});
// v376: Public option for certificates; disclosures are always public.
function uploadVisibility(){const c=$('upload-category').value;$('upload-public-row').hidden=c!=='certificates';$('upload-disclosure-note').hidden=c!=='disclosures';if(c!=='certificates')$('upload-public-row').querySelector('input').checked=false;}
$('upload-category').addEventListener('change',uploadVisibility);$('upload-form').addEventListener('reset',()=>setTimeout(uploadVisibility));
$('categories-button').addEventListener('click',()=>show('categories'));
$('operations-button').addEventListener('click',()=>folderView(null).catch(e=>message(e.message,true)));
$('upload-button').addEventListener('click',async()=>{try{await getUsers();show('upload-view');checks($('upload-users'));}catch(e){message(e.message,true);}});
busy($('upload-form'),async data=>{const f=data.get('document');if(!f.size||f.size>20*1024*1024)throw Error('Choose a file up to 20 MB.');data.set('users',JSON.stringify(selected($('upload-users'))));const key=data.get('category');await request('upload',data);$('upload-form').reset();await documents(key);message('Document uploaded.');});
async function users(keep=false){if(!keep)pages.users=0;await getUsers();show('users-view');pager('users',userList,'users',list=>{$('user-list').replaceChildren();for(const u of list){const row=node('article',undefined,'user-row');row.append(node('h3',u.username),node('p',u.role+' · '+(u.active?'Active':'Disabled'),'muted'));if(u.role!=='admin'){
 const form=node('form');const grid=node('div',undefined,'form-grid');const label=node('label','New password (leave blank to keep)');const password=document.createElement('input');password.name='password';password.type='password';password.autocomplete='new-password';password.minLength=12;password.maxLength=72;label.append(password);const activeLabel=node('label','Status');const select=document.createElement('select');select.name='active';for(const [value,text]of [['1','Active'],['0','Disabled']]){const o=node('option',text);o.value=value;select.append(o);}select.value=String(u.active);activeLabel.append(select);grid.append(label,activeLabel);form.append(grid);const save=node('button','Save User','quiet');save.type='submit';form.append(save);busy(form,async data=>{data.set('id',u.id);await request('update-user',data);await users(true);message('User updated. Existing sessions were revoked.');});
 form.className='permission-form';form.hidden=true;const acts=node('div',undefined,'actions');const edit=node('button','Edit','quiet');edit.type='button';edit.setAttribute('aria-expanded','false');edit.addEventListener('click',()=>{form.hidden=!form.hidden;edit.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)password.focus();});acts.append(edit);row.append(acts,form);
 }$('user-list').append(row);}},$('user-list'));}
$('users-button').addEventListener('click',()=>users().catch(e=>message(e.message,true)));
busy($('user-form'),async data=>{await request('create-user',data);$('user-form').reset();await users();message('User created. Assign documents using Access.');});


let invitationToken='';
function publicView(view,title){
 for(const id of ['login-view','request-view','request-success','invitation-view','workspace'])$(id).hidden=id!==view;
 portal.classList.remove('wide');portal.setAttribute('aria-labelledby',title);message('');$(title).focus();
}
$('request-access-button').addEventListener('click',e=>{e.preventDefault();publicView('request-view','request-title');});
document.querySelectorAll('.public-back').forEach(b=>b.addEventListener('click',()=>publicView('login-view','portal-title')));
$('portal-title').tabIndex=-1;
busy($('request-form'),async data=>{await request('request-access',data);$('request-form').reset();publicView('request-success','success-title');});
busy($('invitation-form'),async data=>{
 if(data.get('password')!==data.get('confirm_password'))throw Error('Passwords do not match.');
 data.set('token',invitationToken);await request('accept-invitation',data);invitationToken='';$('invitation-form').reset();
 await load();publicView('login-view','portal-title');message('Your account is ready. Sign in with your new username and password. Documents appear after your administrator assigns access.');
});
async function accessRequests(keep=false){
 if(!keep)pages.requests=0;
 const data=await request('access-requests');show('requests-view');$('request-list').replaceChildren();$('invitation-result').replaceChildren();
 if(!data.requests.length){hidePager($('request-list'));$('request-list').append(node('p','No access requests yet.','empty'));}
 else pager('requests',data.requests,'requests',list=>{$('request-list').replaceChildren();for(const r of list){
  const row=node('article',undefined,'document-row');row.append(node('h3',r.full_name+' · '+r.company),node('p',r.email,'document-meta'),node('p',r.reason,'request-reason'),node('p',r.status.toUpperCase()+' · '+new Date(r.created).toLocaleString(),'muted'));
  if(r.status==='activated')row.append(node('p','Account activated. Assign documents in Document Library.','muted'));
  if(r.status==='approved')row.append(node('p','Link expires: '+new Date(r.expires*1000).toLocaleString()+' · Email: '+(r.mail_status==='accepted_by_server'?'accepted by mail server (delivery unconfirmed)':'not sent'),'muted'));
  if(r.status!=='activated'){
   const actions=node('div',undefined,'actions');
   for(const [decision,label]of (r.status==='approved'?[['resend','New invitation link'],['reject','Revoke invitation']]:r.status==='rejected'?[['approve','Approve']]:[['approve','Approve'],['reject','Reject']])){
    const b=node('button',label,'quiet');b.type='button';b.addEventListener('click',async()=>{
     b.disabled=true;try{
      const result=await request('review-request',{id:r.id,decision});await accessRequests(true);
      if(result.invitation_url){
       const box=$('invitation-result');box.append(node('h3','Invitation for '+r.email),node('p',result.mail_accepted?'Email accepted by the server; delivery is not confirmed. You can also copy the link and send it privately.':'Email could not be sent. Copy this link and send it privately to the applicant.','muted'));
       const label=node('label','One-time link · valid for 24 hours');const input=document.createElement('input');input.readOnly=true;input.value=result.invitation_url;label.append(input);box.append(label);
       const copy=node('button','Copy link','quiet');copy.type='button';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(input.value);copy.textContent='Copied';}catch{input.focus();input.select();message('Copy the selected link.');}});box.append(copy);box.scrollIntoView({block:'nearest'});
      }else message('Request rejected. Any unused invitation was revoked.');
     }catch(e){message(e.message,true);}finally{b.disabled=false;}
    });actions.append(b);
   }row.append(actions);
  }$('request-list').append(row);
 }},$('request-list'));
}
$('requests-button').addEventListener('click',()=>accessRequests().catch(e=>message(e.message,true)));
// Keep invitation secrets out of HTTP requests and remove them from the address bar.
function readInvitation(){const match=location.hash.match(/^#invite=([a-f0-9]{64})$/);if(!match)return false;invitationToken=match[1];history.replaceState(null,'',location.pathname+location.search);return true;}
readInvitation();
window.addEventListener('hashchange',()=>{if(readInvitation())publicView('invitation-view','invitation-title');});
load().then(()=>{if(invitationToken)publicView('invitation-view','invitation-title');}).catch(e=>{message(e.message,true);$('login-form').querySelector('[type="submit"]').disabled=true;});

async function downloadCenter(keep=false){
 if(!keep)pages.dc=0;
 if(state.user?.role!=='admin')return;
 exitReorder();show('download-center-view');
 const response=await fetch('/download-center/api.php?action=list&_='+Date.now(),{cache:'no-store'});
 if(!response.ok)throw Error('Download Center is unavailable.');
 const data=await response.json();
 reorderButton($('download-center-list'),'tds',()=>data.documents.map(d=>({id:d.id,title:d.title,meta:Math.ceil(d.bytes/1024)+' KB · '+(d.id.startsWith('upload-')?'Uploaded PDF':'Packaged PDF')})),()=>{notifyDownloadCenter();return downloadCenter(true);});
 pager('dc',data.documents,'dc',list=>{$('download-center-list').replaceChildren();for(const d of list){
  const row=node('article',undefined,'document-row');row.append(node('h3',d.title),node('p',Math.ceil(d.bytes/1024)+' KB · '+(d.id.startsWith('upload-')?'Uploaded PDF':'Packaged PDF'),'muted'));
  const actions=node('div',undefined,'actions');const link=node('a','Open PDF');link.href='/download-center/api.php?action=file&id='+encodeURIComponent(d.id);link.target='_blank';link.rel='noopener';actions.append(link);
  if(d.id.startsWith('upload-')){const del=node('button','Delete','quiet danger');del.type='button';del.addEventListener('click',async()=>{if(!confirm('Remove “'+d.title+'” from the public Download Center?'))return;del.disabled=true;try{await request('download-delete',{id:d.id.slice(7)});notifyDownloadCenter();await downloadCenter(true);message('Document removed from Download Center.');}catch(e){message(e.message,true);del.disabled=false;}});actions.append(del);}
  row.append(actions);$('download-center-list').append(row);
 }},$('download-center-list'));
 if(data.uploads_unavailable)message('Uploaded documents are temporarily unavailable.',true);
 return data;
}
async function refreshCatalogs(){
 const response=await fetch('/download-center/api.php?action=catalog-list',{cache:'no-store'});
 if(!response.ok)throw Error('Catalogs could not be loaded.');
 const {documents}=await response.json();
 if(state?.user?.role!=='admin')return documents;
 const list=$('catalogs-list');
 list.replaceChildren();
 if(!documents.length)list.append(node('p','No catalogs have been published yet.','muted'));
 for(const catalog of documents){
  const row=node('article',undefined,'document-row');
  row.append(node('h3',catalog.title),node('p',Math.ceil(catalog.bytes/1024)+' KB','muted'));
  const actions=node('div',undefined,'actions');
  const id=encodeURIComponent(catalog.id);
  const open=node('a','Open PDF');
  open.href='/download-center/api.php?action=catalog-open&id='+id;
  open.target='_blank';open.rel='noopener';
  const link=node('a','Download PDF');
  link.href='/download-center/api.php?action=catalog-download&id='+id;
  const remove=node('button','Delete','quiet danger');remove.type='button';
  remove.addEventListener('click',async()=>{
   if(!confirm('Remove “'+catalog.title+'” from the public Download Center?'))return;
   remove.disabled=true;
   try{
    await request('download-delete',{category:'catalogs',id:catalog.id.slice('catalog-'.length)});
    notifyDownloadCenter();
    await refreshCatalogs();
    message('Catalog removed.');
   }catch(e){message(e.message,true);remove.disabled=false;}
  });
  actions.append(open,link,remove);row.append(actions);list.append(row);
 }
 return documents;
}
busy($('catalogs-form'),async data=>{
 const file=data.get('document');
 if(!file?.size||file.size>20*1024*1024||!file.name.toLowerCase().endsWith('.pdf'))throw Error('Choose a PDF up to 20 MB.');
 data.set('category','catalogs');
 const result=await request('download-upload',data);
 $('catalogs-form').reset();
 notifyDownloadCenter();
 const catalogs=await refreshCatalogs();
 if(!catalogs.some(catalog=>catalog.id===result.id))throw Error('The PDF was saved. Refresh the list to check publication.');
 message('Catalog published in Download Center.');
});
function notifyDownloadCenter(){try{localStorage.setItem('dt-download-center-updated',String(Date.now()));}catch{}}
$('download-center-button').addEventListener('click',()=>downloadCenter().catch(e=>message(e.message,true)));
busy($('download-center-form'),async data=>{const f=data.get('document');if(!f||!f.size||f.size>20*1024*1024||!f.name.toLowerCase().endsWith('.pdf'))throw Error('Choose a PDF up to 20 MB.');const result=await request('download-upload',data);$('download-center-form').reset();notifyDownloadCenter();const published=await downloadCenter();if(!published.documents.some(d=>d.id===result.id))throw Error('The PDF was saved, but publication could not be confirmed. Refresh the list before uploading it again.');message('PDF uploaded and verified in Download Center ('+published.documents.length+' documents).');});
// v454: Reorder mode for the TDS (Download Center), Certificates and Disclosures lists. Administrators only.
// The whole list is shown on one page in its own scroll box (v455), so Save Order stays on screen; rows move with the ⋮⋮ handle (mouse or touch) or the ↑ ↓ buttons.
// Nothing is stored until Save Order; the server checks the posted list against its current documents.
function reorderButton(listEl,list,items,reload){
 let head=listEl.previousElementSibling;
 if(head&&head.tagName==='H3'){const wrap=node('div',undefined,'section-heading reorder-head');head.before(wrap);wrap.append(head);head=wrap;}
 let btn=head&&head.querySelector('.reorder-btn');
 if(!btn&&head){btn=node('button','⇅ Reorder','quiet reorder-btn');btn.type='button';head.append(btn);}
 if(!btn)return;btn.hidden=!list;btn.onclick=()=>reorderMode(listEl,btn,list,items(),reload);
}
let reorderOpen=null;
function exitReorder(){if(reorderOpen)reorderOpen();}
function reorderMode(listEl,btn,list,items,reload){
 exitReorder();let order=items.slice();
 const pagerEl=document.getElementById(listEl.id+'-pager'),panel=node('div',undefined,'reorder-panel');
 const close=()=>{panel.remove();listEl.hidden=false;if(pagerEl)pagerEl.hidden=false;btn.hidden=false;reorderOpen=null;};
 reorderOpen=close;listEl.hidden=true;if(pagerEl)pagerEl.hidden=true;btn.hidden=true;
 panel.append(node('p','Drag ⋮⋮ or use ↑ ↓. The whole list is shown on one page while reordering. Visitors see this order in the Download Center.','reorder-hint'));
 const ul=node('ul',undefined,'reorder-list');panel.append(ul);
 const bar=node('div',undefined,'reorder-actions'),cancel=node('button','Cancel','quiet'),save=node('button','Save Order','primary');cancel.type=save.type='button';bar.append(cancel,save);panel.append(bar);
 listEl.before(panel);
 const draw=moved=>{const st=ul.scrollTop;ul.replaceChildren();order.forEach((d,i)=>{
  const li=node('li',undefined,'reorder-row'+(moved===d.id?' moved':''));
  const grip=node('span','⋮⋮','reorder-grip');grip.title='Drag to move';grip.setAttribute('aria-hidden','true');
  const text=node('div');text.append(node('h4',d.title),node('p',d.meta));
  const arrows=node('div',undefined,'reorder-arrows'),up=node('button','↑'),dn=node('button','↓');up.type=dn.type='button';
  up.title='Move up';dn.title='Move down';up.setAttribute('aria-label','Move “'+d.title+'” up');dn.setAttribute('aria-label','Move “'+d.title+'” down');
  up.disabled=i===0;dn.disabled=i===order.length-1;up.onclick=()=>move(i,i-1,true);dn.onclick=()=>move(i,i+1,true);arrows.append(up,dn);
  li.append(grip,node('span',String(i+1),'reorder-pos'),text,arrows);grip.addEventListener('pointerdown',e=>drag(e,li));ul.append(li);});
  ul.scrollTop=st;const m=moved===undefined?null:ul.querySelector('.reorder-row.moved');if(m)m.scrollIntoView({block:'nearest'});};
 const move=(a,b,keepFocus)=>{if(b<0||b>=order.length||a===b)return;const [x]=order.splice(a,1);order.splice(b,0,x);draw(x.id);
  if(keepFocus){const btns=ul.children[b]?.querySelectorAll('.reorder-arrows button');const f=btns&&(b<a?btns[0]:btns[1]);if(f&&!f.disabled)f.focus();}};
 const drag=(e,li)=>{
  if(e.button>0)return;e.preventDefault();
  const rows=[...ul.children],from=rows.indexOf(li),h=li.getBoundingClientRect().height+6,y0=e.clientY,box=ul,s0=box.scrollTop; // v455: the list scrolls in its own box
  let to=from,y=y0,raf=0;li.classList.add('drag');li.setPointerCapture(e.pointerId);rows.forEach(r=>{if(r!==li)r.classList.add('anim');});
  const place=()=>{const dy=y-y0+(box?box.scrollTop-s0:0);li.style.transform='translateY('+dy+'px)';to=Math.max(0,Math.min(rows.length-1,from+Math.round(dy/h)));
   rows.forEach((r,i)=>{if(r===li)return;let sh=0;if(from<to&&i>from&&i<=to)sh=-h;if(from>to&&i<from&&i>=to)sh=h;r.style.transform=sh?'translateY('+sh+'px)':'';});};
  const edge=()=>{raf=0;if(!box)return;const r=box.getBoundingClientRect(),k=y<r.top+50?-1:y>r.bottom-50?1:0;if(k){box.scrollTop+=k*10;place();raf=requestAnimationFrame(edge);}};
  const mv=ev=>{y=ev.clientY;place();if(!raf)raf=requestAnimationFrame(edge);};
  const up=()=>{li.removeEventListener('pointermove',mv);li.removeEventListener('pointerup',up);li.removeEventListener('pointercancel',up);if(raf)cancelAnimationFrame(raf);
   rows.forEach(r=>{r.classList.remove('anim');r.style.transform='';});li.classList.remove('drag');if(to!==from)move(from,to);};
  li.addEventListener('pointermove',mv);li.addEventListener('pointerup',up);li.addEventListener('pointercancel',up);
 };
 cancel.addEventListener('click',()=>{close();message('');});
 save.addEventListener('click',async()=>{save.disabled=cancel.disabled=true;
  try{await request('reorder',{list,order:JSON.stringify(order.map(d=>d.id))});close();await reload();message('Order saved. The Download Center now shows this order.');}
  catch(e){message(e.message,true);save.disabled=cancel.disabled=false;}});
 draw();message('');
}

