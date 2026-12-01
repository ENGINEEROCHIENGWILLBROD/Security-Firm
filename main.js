const { app, BrowserWindow, Menu } = require('electron');
function createWindow() {
  const win = new BrowserWindow({ width: 1280, height: 800, icon: 'icon.png', autoHideMenuBar: true });
  Menu.setApplicationMenu(null);
  win.loadFile('index.html');
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
