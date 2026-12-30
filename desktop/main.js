// ODJ-S masaüstü penceresi. web/ klasörünü app:// adresinden, internet gerekmeden açar.
const {app, BrowserWindow, dialog, Menu, protocol, net, shell} = require('electron');
const path = require('path');
const {pathToFileURL} = require('url');

const ROOT = path.join(__dirname, '..', 'web');
protocol.registerSchemesAsPrivileged([{scheme: 'app', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);

function open() {
  const win = new BrowserWindow({
    width: 1440, height: 860, minWidth: 420, minHeight: 640,
    backgroundColor: '#ef6248', title: 'ODJ-S', autoHideMenuBar: true,
    webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false}
  });
  // dış bağlantılar kullanıcının tarayıcısında açılır
  const outside = url => { if (/^https:\/\//.test(url)) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({url}) => { outside(url); return {action: 'deny'}; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://odjs/')) { e.preventDefault(); outside(url); } });
  // kayıt sürerken kapatılırsa sorar (Electron bu soruyu kendisi göstermez)
  win.webContents.on('will-prevent-unload', e => {
    const tr = app.getLocale().startsWith('tr');
    const leave = dialog.showMessageBoxSync(win, {
      type: 'warning', defaultId: 0, cancelId: 0,
      buttons: tr ? ['Kayda dön', 'Kaydetmeden kapat'] : ['Keep recording', 'Close without saving'],
      message: tr ? 'Miks kaydı sürüyor. Kapatırsan kayıt silinir.' : 'Your mix is still recording. If you close now, it will be lost.'
    });
    if (leave === 1) e.preventDefault();
  });
  win.loadURL('app://odjs/index.html');
  return win;
}

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const file = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(ROOT + path.sep)) return new Response('', {status: 403});
    return net.fetch(pathToFileURL(file).toString());
  });
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  open();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
