const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('clientManager', {
  getStateSync(){return ipcRenderer.sendSync('get-state-sync')||{clients:[]}},
  saveStateSync(state){return ipcRenderer.sendSync('save-state-sync',state||{})},
  storageInfo(){return ipcRenderer.invoke('storage-info')},
  copyText(text){return ipcRenderer.invoke('copy-text',String(text||''))},
  notify(title,body){ipcRenderer.send('show-notification',{title,body})},
  openDataFolder(){return ipcRenderer.invoke('open-data-folder')},
  exportBackup(){return ipcRenderer.invoke('export-backup')},
  importBackup(){return ipcRenderer.invoke('import-backup')},
  authState(){return ipcRenderer.invoke('auth-state')},
  createProfile(username,password){return ipcRenderer.invoke('create-profile',{username,password})},
  verifyLogin(username,password){return ipcRenderer.invoke('verify-login',{username,password})},
  changePassword(username,currentPassword,newPassword){return ipcRenderer.invoke('change-password',{username,currentPassword,newPassword})}
});
