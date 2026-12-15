import type { BootStrings, BootTiming } from './boot.types';

export const BOOT_STRINGS: BootStrings = {
  osName: 'Halcyon OS Ultimate Home Premium Basic Edition',
  status: [
    'Applying gloss {p}%',
    'Hydrating icons',
    'Rendering dolphins',
    'Polishing the taskbar to a high shine',
    'Inflating bubbles {p}%',
    'Teaching fish to swim in straight lines',
    'Calibrating lens flare (more)',
    'Reticulating aurora',
    'Waxing every corner until it is round',
    'Asking Pip to calm down',
    'Almost there {p}%',
  ],
  promptTitle: 'Halcyon Account Control',
  promptBody: 'Do you want to allow GLOSS to make changes to your afternoon?',
  promptDetail: 'Publisher: Halcyon Bay Parks & Recreation. Origin: the year 2008.',
  allow: 'Allow',
  skip: 'Skip',
  skipHint: 'Press any key to skip',
};

export const BOOT_TIMING: BootTiming = {
  stepMs: 520,
  holdMs: 600,
};

/** The orb mark. Invented: four droplets around a lens, not any real logo. */
export const BOOT_ORB_SVG = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="bo-core" cx="50%" cy="65%" r="60%"><stop offset="0" stop-color="#B2E48E"/><stop offset="0.5" stop-color="#36C0BB"/><stop offset="1" stop-color="#054999"/></radialGradient>
<linearGradient id="bo-hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<circle cx="60" cy="60" r="54" fill="url(#bo-core)" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>
<g fill="#ffffff" fill-opacity="0.92">
<path d="M60 22c8 12 12 19 12 25a12 12 0 0 1-24 0c0-6 4-13 12-25z"/>
<path d="M98 60c-12 8-19 12-25 12a12 12 0 0 1 0-24c6 0 13 4 25 12z" fill-opacity="0.75"/>
<path d="M60 98c-8-12-12-19-12-25a12 12 0 0 1 24 0c0 6-4 13-12 25z" fill-opacity="0.6"/>
<path d="M22 60c12-8 19-12 25-12a12 12 0 0 1 0 24c-6 0-13-4-25-12z" fill-opacity="0.75"/>
</g>
<ellipse cx="60" cy="34" rx="38" ry="22" fill="url(#bo-hi)"/>
</svg>`;

/** Prompt icon: a glossy droplet with a check, invented. */
export const BOOT_PROMPT_ICON_SVG = `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="bp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FCD61"/><stop offset="1" stop-color="#3E9A3A"/></linearGradient></defs>
<path d="M24 3C33 15 40 23 40 30a16 16 0 0 1-32 0C8 23 15 15 24 3z" fill="url(#bp-g)" stroke="#16631D" stroke-width="1.5"/>
<path d="M17 30l5 5 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="20" cy="18" rx="5" ry="8" fill="#fff" fill-opacity="0.5"/>
</svg>`;

/** How often the bar and status line refresh. A timer, not rAF: it must advance in background tabs too. */
export const BOOT_TICK_MS = 40;

/** Number of segments in the progress bar. */
export const BOOT_BAR_SEGMENTS = 20;
