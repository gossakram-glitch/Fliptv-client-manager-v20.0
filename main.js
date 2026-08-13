const { app, BrowserWindow, Notification, ipcMain, clipboard, dialog } = require('electron');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const APP_FOLDER = 'Client Manager All-in-One';
function paths(){
  const root = path.join(app.getPath('userData'), 'database');
  return { root, data:path.join(root,'clients.json'), backup:path.join(root,'clients.backup.json'), docs:path.join(app.getPath('documents'),APP_FOLDER,'clients.json'), auth:path.join(root,'profiles.json') };
}
function safeRead(file){
  try { if(!fs.existsSync(file)) return null; const x=JSON.parse(fs.readFileSync(file,'utf8')); return x && Array.isArray(x.clients) ? x : null; } catch { return null; }
}
function chooseState(){
  const p=paths();
  const all=[p.data,p.docs,p.backup].map(safeRead).filter(Boolean);
  if(!all.length) return {clients:[],notificationReads:{},notified:{},version:12};
  // Never choose an empty database over a non-empty one.
  all.sort((a,b)=>b.clients.length-a.clients.length || String(b.savedAt||'').localeCompare(String(a.savedAt||'')));
  return all[0];
}
function writeAtomic(file,state){
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const tmp=file+'.tmp-'+process.pid;
  fs.writeFileSync(tmp,JSON.stringify(state,null,2),'utf8');
  fs.renameSync(tmp,file);
}

function authRead(){
  const p=paths().auth;
  try{ if(!fs.existsSync(p)) return {profiles:[]}; const x=JSON.parse(fs.readFileSync(p,'utf8')); return x && Array.isArray(x.profiles) ? x : {profiles:[]}; }catch{return {profiles:[]};}
}
function hashPassword(password,salt){return crypto.scryptSync(String(password),String(salt),64).toString('hex');}
function createPasswordRecord(password){const salt=crypto.randomBytes(16).toString('hex');return {salt,hash:hashPassword(password,salt)};}
function verifyPassword(password,record){try{return crypto.timingSafeEqual(Buffer.from(hashPassword(password,record.salt),'hex'),Buffer.from(record.hash,'hex'));}catch{return false;}}
function saveAuth(state){const p=paths().auth;fs.mkdirSync(path.dirname(p),{recursive:true});writeAtomic(p,state);}
function saveState(incoming){
  const current=chooseState();
  const next=Object.assign({notificationReads:{},notified:{},version:12},incoming||{});
  if(!Array.isArray(next.clients)) next.clients=[];
  // A blank state can only be saved when there was never any client.
  if(current.clients.length>0 && next.clients.length===0) return {ok:false,state:current,reason:'refused-empty-overwrite'};
  const p=paths();
  try{
    fs.mkdirSync(p.root,{recursive:true});
    fs.mkdirSync(path.dirname(p.docs),{recursive:true});
    if(fs.existsSync(p.data)){
      fs.copyFileSync(p.data,p.backup);
      try{
        const backupDir=path.join(p.root,'backups');
        fs.mkdirSync(backupDir,{recursive:true});
        const stamp=new Date().toISOString().replace(/[:.]/g,'-');
        fs.copyFileSync(p.data,path.join(backupDir,`clients-${stamp}.json`));
        const files=fs.readdirSync(backupDir).filter(x=>x.endsWith('.json')).sort().reverse();
        files.slice(20).forEach(x=>{try{fs.unlinkSync(path.join(backupDir,x))}catch{}});
      }catch{}
    }
    next.savedAt=new Date().toISOString();
    writeAtomic(p.data,next); writeAtomic(p.docs,next);
    return {ok:true,state:next,paths:p};
  }catch(e){return {ok:false,state:current,error:String(e)}}
}
function createWindow(){
  const w=new BrowserWindow({width:1480,height:940,minWidth:1100,minHeight:720,backgroundColor:'#070b14',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false}});
  w.loadFile(path.join(__dirname,'index.html'));

  // Reliable native Windows context menu.
  // We explicitly handle clipboard operations instead of relying on Electron roles.
  w.webContents.on('context-menu', (event, params) => {
    event.preventDefault();
    const { Menu, clipboard, shell } = require('electron');
    const template = [];

    const hasSelection = Boolean(params.selectionText);
    const editable = Boolean(params.isEditable);

    if (hasSelection) {
      template.push({
        label: 'Copier',
        enabled: true,
        click: () => clipboard.writeText(String(params.selectionText))
      });
    }

    if (editable) {
      if (template.length) template.push({ type: 'separator' });

      template.push({
        label: 'Couper',
        enabled: !params.readOnly && hasSelection,
        click: () => {
          if (params.readOnly || !hasSelection) return;
          clipboard.writeText(String(params.selectionText));
          w.webContents.executeJavaScript(
            "document.execCommand('delete')"
          ).catch(() => {});
        }
      });

      template.push({
        label: 'Coller',
        enabled: !params.readOnly,
        click: () => {
          const text = clipboard.readText();
          if (!text) return;
          w.webContents.insertText(text);
        }
      });

      template.push({
        label: 'Tout sélectionner',
        enabled: true,
        click: () => {
          w.webContents.executeJavaScript(
            "document.execCommand('selectAll')"
          ).catch(() => {});
        }
      });
    } else if (hasSelection) {
      template.push({
        type: 'separator'
      });
      template.push({
        label: 'Tout sélectionner',
        enabled: true,
        click: () => {
          w.webContents.executeJavaScript(
            "document.execCommand('selectAll')"
          ).catch(() => {});
        }
      });
    }

    if (params.linkURL) {
      if (template.length) template.push({ type: 'separator' });
      template.push({
        label: 'Copier le lien',
        enabled: true,
        click: () => clipboard.writeText(String(params.linkURL))
      });
      template.push({
        label: 'Ouvrir le lien',
        enabled: true,
        click: () => shell.openExternal(String(params.linkURL))
      });
    }

    if (!template.length) {
      template.push({
        label: 'Actualiser',
        enabled: true,
        click: () => w.reload()
      });
    }

    Menu.buildFromTemplate(template).popup({ window: w });
  });

  // Make Ctrl+C / Ctrl+V work reliably in every editable field.
  w.webContents.on('before-input-event', (event, input) => {
    if (!input.control && !input.meta) return;
    const key = String(input.key || '').toLowerCase();
    if (!['c', 'v', 'x', 'a'].includes(key)) return;

    if (input.type === 'keyDown') {
      if (key === 'c') {
        event.preventDefault();
        w.webContents.executeJavaScript(
          "(() => { const s=window.getSelection(); return s ? s.toString() : ''; })()"
        ).then(text => clipboard.writeText(String(text || ''))).catch(() => {});
      } else if (key === 'v') {
        event.preventDefault();
        w.webContents.insertText(clipboard.readText());
      } else if (key === 'x') {
        event.preventDefault();
        w.webContents.executeJavaScript(
          "(() => { const s=window.getSelection(); return s ? s.toString() : ''; })()"
        ).then(text => {
          if (!text) return;
          clipboard.writeText(String(text));
          return w.webContents.executeJavaScript("document.execCommand('delete')");
        }).catch(() => {});
      } else if (key === 'a') {
        event.preventDefault();
        w.webContents.executeJavaScript("document.execCommand('selectAll')").catch(() => {});
      }
    }
  });
}

ipcMain.on('get-state-sync',e=>{e.returnValue=chooseState()});
ipcMain.on('save-state-sync',(e,state)=>{e.returnValue=saveState(state)});
ipcMain.handle('storage-info',()=>paths());
ipcMain.handle('copy-text',(_e,text)=>{try{clipboard.writeText(String(text||''));return true}catch{return false}});
ipcMain.on('show-notification',(_e,d)=>{if(Notification.isSupported())new Notification({title:String(d?.title||'Client Manager'),body:String(d?.body||'')}).show()});
ipcMain.handle('open-data-folder',()=>{const p=paths();fs.mkdirSync(path.dirname(p.data),{recursive:true});return require('electron').shell.openPath(path.dirname(p.data))});
ipcMain.handle('export-backup',async()=>{const state=chooseState();const {filePath}=await dialog.showSaveDialog({title:'Exporter la base clients',defaultPath:'clients-backup.json',filters:[{name:'JSON',extensions:['json']}]});if(!filePath||filePath==='')return false;fs.writeFileSync(filePath,JSON.stringify(state,null,2),'utf8');return true});
ipcMain.handle('import-backup',async()=>{
  const {filePaths}=await dialog.showOpenDialog({title:'Importer une sauvegarde',properties:['openFile'],filters:[{name:'Sauvegarde JSON',extensions:['json']}]});
  if(!filePaths||!filePaths[0]) return {ok:false,cancelled:true};
  try{
    const imported=JSON.parse(fs.readFileSync(filePaths[0],'utf8'));
    if(!imported || !Array.isArray(imported.clients)) return {ok:false,error:'Fichier de sauvegarde invalide.'};
    const current=chooseState();
    if(current.clients.length && !dialog.showMessageBoxSync){
      return {ok:false,error:'Import annulé.'};
    }
    if(current.clients.length){
      const r=dialog.showMessageBoxSync({type:'warning',buttons:['Annuler','Remplacer'],defaultId:0,cancelId:0,title:'Remplacer les clients ?',message:`La sauvegarde contient ${imported.clients.length} client(s).`,detail:'Les clients actuellement enregistrés seront remplacés. Une sauvegarde automatique sera conservée avant le remplacement.'});
      if(r!==1) return {ok:false,cancelled:true};
    }
    const result=saveState({...imported,version:13,importedAt:new Date().toISOString()});
    return result.ok ? {ok:true,count:imported.clients.length} : {ok:false,error:result.error||result.reason||'Impossible d’importer la sauvegarde.'};
  }catch(e){return {ok:false,error:'Impossible de lire la sauvegarde : '+String(e)}}
});



ipcMain.handle('auth-state',()=>{const a=authRead();return {profiles:a.profiles.map(x=>x.username),setupRequired:a.profiles.length===0};});
ipcMain.handle('create-profile',(_e,{username,password})=>{
  username=String(username||'').trim(); password=String(password||'');
  if(username.length<2||password.length<4) return {ok:false,error:'Le profil doit avoir au moins 2 caractères et le mot de passe 4 caractères.'};
  const a=authRead(); if(a.profiles.some(x=>x.username.toLowerCase()===username.toLowerCase())) return {ok:false,error:'Ce profil existe déjà.'};
  const rec=createPasswordRecord(password); a.profiles.push({username,...rec,createdAt:new Date().toISOString()}); saveAuth(a); return {ok:true,username};
});
ipcMain.handle('verify-login',(_e,{username,password})=>{const a=authRead();const p=a.profiles.find(x=>x.username===String(username||''));return {ok:!!p&&verifyPassword(String(password||''),p)};});
ipcMain.handle('change-password',(_e,{username,currentPassword,newPassword})=>{const a=authRead();const p=a.profiles.find(x=>x.username===String(username||''));if(!p||!verifyPassword(String(currentPassword||''),p))return {ok:false,error:'Mot de passe actuel incorrect.'};if(String(newPassword||'').length<4)return {ok:false,error:'Le nouveau mot de passe doit contenir au moins 4 caractères.'};Object.assign(p,createPasswordRecord(newPassword),{updatedAt:new Date().toISOString()});saveAuth(a);return {ok:true};});
app.whenReady().then(()=>{const p=paths();fs.mkdirSync(p.root,{recursive:true});fs.mkdirSync(path.dirname(p.docs),{recursive:true});createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()})});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
