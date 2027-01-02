import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopLockerBridge } from '@desktop-locker/shared';

const bridge: DesktopLockerBridge = {
  platform: process.platform,
  version: '0.1.0',
  getBackendStatus: () => ipcRenderer.invoke('desktop-locker:backend-status'),
};

contextBridge.exposeInMainWorld('desktopLocker', bridge);
