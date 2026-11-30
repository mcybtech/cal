// MCybTech CAL — Main Electron Process
const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');

// Suppress benign internal Chromium X11/portal debug warnings in terminal
app.commandLine.appendSwitch('log-level', '3');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-speech-api');
app.commandLine.appendSwitch('disable-breakpad');

// On Linux / VMs without dedicated hardware GPU acceleration, avoid vaapi stalls
if (process.platform === 'linux') {
  app.disableHardwareAcceleration();
}

function resolveIndexPath() {
  const possiblePaths = [
    path.join(__dirname, '../dist/index.html'),
    path.join(__dirname, 'dist/index.html'),
    path.join(process.resourcesPath || '', 'app.asar/dist/index.html'),
    path.join(process.resourcesPath || '', 'app/dist/index.html'),
    path.join(app.getAppPath(), 'dist/index.html')
  ];

  for (const candidate of possiblePaths) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return path.join(__dirname, '../dist/index.html');
}

function createWindow() {
  let windowIcon;
  const icoPath = path.join(__dirname, '../public/icon.ico');
  const pngPath = path.join(__dirname, '../public/icon-512.png');

  if (process.platform === 'win32' && fs.existsSync(icoPath)) {
    windowIcon = icoPath;
  } else if (fs.existsSync(pngPath)) {
    windowIcon = pngPath;
  }

  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'MCybTech CAL — Cybersecurity Assessment Ledger',
    icon: windowIcon,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    backgroundColor: '#080d1a',
    show: false,
  });

  Menu.setApplicationMenu(null);

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });

  const targetFile = resolveIndexPath();
  mainWindow.loadFile(targetFile).catch((err) => {
    console.error('Failed to load application view:', err);
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  setTimeout(() => {
    if (!mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 300);
}

app.whenReady().then(() => {
  if (session.defaultSession) {
    session.defaultSession.clearCache().catch(() => {});
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const url = details.url;
      if (
        url.startsWith('file:') ||
        url.startsWith('devtools:') ||
        url.startsWith('data:') ||
        url.startsWith('blob:') ||
        url.startsWith('chrome:')
      ) {
        callback({ cancel: false });
      } else {
        callback({ cancel: true });
      }
    });
  }
});

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const windows = BrowserWindow.getAllWindows();
    if (windows.length > 0) {
      if (windows[0].isMinimized()) windows[0].restore();
      windows[0].focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
