/// <reference types="vite/client" />

import type { DesktopLockerBridge } from '@desktop-locker/shared';

declare global {
  interface Window {
    desktopLocker?: DesktopLockerBridge;
  }
}

export {};
