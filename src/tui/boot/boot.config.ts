/** Terminal boot timing, seconds. Shorter than the browser's: a terminal has no assets to load. */
export const TUI_BOOT_TIMING = { stepSeconds: 0.32, holdSeconds: 0.6 } as const;

/** Boot background: a vertical ink gradient, top and bottom colours. */
export const BOOT_GRADIENT = { top: 0x0a3a78, bottom: 0x021a61 } as const;

export const BOOT_LAYOUT = { barColumns: 40 } as const;
