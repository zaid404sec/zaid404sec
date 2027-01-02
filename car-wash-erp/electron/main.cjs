const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

// Keep the existing WashDesk data folder so the Prime Auto Care Windows
// build retains records and the same local session between app updates.
app.setPath('userData', path.join(app.getPath('appData'), 'WashDesk'));

let mainWindow = null;
const gotSingleInstanceLock = app.requestSingleInstanceLock();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    title: 'Prime Auto Care — Business Manager',
    backgroundColor: '#111111',
    icon: path.join(__dirname, '..', 'prime-auto-care-icon-512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const canOpenExternal = value => {
    try {
      const parsed = new URL(value);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return true;
      if (parsed.protocol === 'tel:') return /^tel:\+?[0-9]{7,16}$/i.test(value);
      if (parsed.protocol === 'mailto:') return /^mailto:[^@\s?]+@[^@\s?]+\.[^@\s?]+(?:\?subject=[^\r\n]*)?$/i.test(value);
      return false;
    } catch { return false; }
  };
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (canOpenExternal(url)) {
      void shell.openExternal(url).catch(error => console.error('Open external link:', error));
    }
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL() && canOpenExternal(url)) {
      event.preventDefault();
      void shell.openExternal(url).catch(error => console.error('Open external link:', error));
    }
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
  Menu.setApplicationMenu(null);
}

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
