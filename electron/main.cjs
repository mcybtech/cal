const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('path');

// Performance & Network Isolation: Suppress all Chromium background subsystems
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-speech-api');
app.commandLine.appendSwitch('disable-breakpad');

// Hardware Acceleration: Enable smooth 60fps GPU rendering
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');

// Suppress benign internal Chromium X11/portal debug warnings in terminal
app.commandLine.appendSwitch('log-level', '3');

function createWindow() {
  const windowIcon =
    process.platform === 'win32'
      ? path.join(__dirname, '../public/icon.ico')
      : path.join(__dirname, '../public/icon-512.png');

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

  // Security Hardening: Deny auxiliary window spawning and popup windows
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // Security Hardening: Block in-app navigation away from application bundle
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) {
      event.preventDefault();
    }
  });

  // Security Hardening: Block webview tag creation
  mainWindow.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });

  mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  setTimeout(() => {
    if (!mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 500);
}

// Air-gap session firewall: block all non-local requests
app.whenReady().then(() => {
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
});

// Single instance lock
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
