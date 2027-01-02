import { app, BrowserWindow, ipcMain } from 'electron';
import { join } from 'node:path';
import type { BackendStatus } from '@desktop-locker/shared';

let mainWindow: BrowserWindow | null = null;

ipcMain.handle('desktop-locker:backend-status', (event): BackendStatus => {
  if (!mainWindow || event.sender !== mainWindow.webContents) {
    throw new Error('Backend status is only available to the Desktop Locker window.');
  }
  return {
    availability: 'not-linked',
    encryptionAvailable: false,
    storageAvailable: false,
    detail: 'The C++ core is not built or loaded by Electron yet.',
  };
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#30333d',
    title: 'Desktop Locker',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
