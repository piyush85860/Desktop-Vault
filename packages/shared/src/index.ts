export type BackendAvailability = 'not-linked' | 'ready';

export interface BackendStatus {
  availability: BackendAvailability;
  encryptionAvailable: boolean;
  storageAvailable: boolean;
  detail: string;
}

export interface DesktopLockerBridge {
  readonly platform: string;
  readonly version: string;
  getBackendStatus(): Promise<BackendStatus>;
}
