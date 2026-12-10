const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

/* Security Management System Super Admin - Windows desktop app.
   It opens the live Super Admin page, so every GitHub update arrives with the "Update" button and no reinstalling. */
const SITE = 'https://engineerochiengwillbrod.github.io/Security-Firm/super-admin/';
const OFFLINE = 'data:text/html;charset=utf-8,' + encodeURIComponent(
  '<body style="font-family:Arial;background:#edf1f5;color:#26364b;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center">' +
  '<h2 style="color:#9f2936">SECURITY MANAGEMENT SYSTEM - SUPER ADMIN</h2><p>Could not connect. Check your internet connection.</p>' +
  '<button onclick="location.href=\'' + SITE + '\'" style="padding:10px 22px;font-weight:700">TRY AGAIN</button></div></body>');

if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600,
    title: 'Security Management System - Super Admin',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#edf1f5',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: false }
  });
  Menu.setApplicationMenu(null);
  win.maximize();
  // Never open other sites inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(SITE) && !url.startsWith('data:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && url.startsWith('http')) win.loadURL(OFFLINE); });
  win.loadURL(SITE);
}

app.on('second-instance', () => {
  const w = BrowserWindow.getAllWindows()[0];
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
