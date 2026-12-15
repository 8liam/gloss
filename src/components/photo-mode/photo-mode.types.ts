export interface PhotoState {
  /** 0..PHOTO_FLARE_MAX. Lives only in photo mode; never written to settings (which cap at 1). */
  lensFlare: number;
  /** Exposure in stops. */
  exposure: number;
  hideHud: boolean;
}

export interface PhotoModeProps {
  initial?: Partial<PhotoState>;
  /** Live changes, for the renderer. */
  onChange: (state: PhotoState) => void;
  onCapture: (state: PhotoState) => void;
  onExit: () => void;
  /** True when photosensitive mode is on. Caps the flare so the renderer never strobes or blows out. */
  photosensitive?: () => boolean;
  onUiSound: (sound: 'click' | 'shutter' | 'slide') => void;
}

export interface PhotoModeView {
  readonly root: HTMLElement;
  state(): PhotoState;
}
