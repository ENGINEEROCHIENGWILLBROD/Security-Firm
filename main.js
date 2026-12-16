const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

/* The app opens the live site, so every GitHub update arrives without reinstalling. */
const SITE = 'https://engineerochiengwillbrod.github.io/Security-Firm/';
const OFFLINE = 'data:text/html;charset=utf-8,' + encodeURIComponent(
  '<body style="font-family:Arial;background:#CED4CE;color:#2F3B4C;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center">' +
  '<h2 style="color:#9B2F33">SECURITY MANAGEMENT SYSTEM</h2><p>Connect to the internet for the first start.<br>After that the app also opens offline.</p>' +
  '<button onclick="location.href=\'' + SITE + '\'" style="padding:10px 22px;font-weight:700">TRY AGAIN</button></div></body>');

/* A second copy must quit straight away and never open a window */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

function createWindow() {
  const win = new BrowserWindow({ width: 1280, height: 800, icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, backgroundColor: '#CED4CE',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  Menu.setApplicationMenu(null);
  win.maximize();
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(SITE) && !url.startsWith('data:')) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && url.startsWith('http')) win.loadURL(OFFLINE); });
  win.loadURL(SITE);
}
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
if (gotLock) app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
