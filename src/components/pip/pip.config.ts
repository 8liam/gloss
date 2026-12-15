import type { PipTopic } from './pip.types';

export const PIP_NAME = 'Pip';
export const PIP_BUBBLE_MS = 4200;
/** Extra time per character so long lines stay readable. */
export const PIP_MS_PER_CHAR = 45;

/** Lines per topic. Escalating topics walk the list in order; the last line repeats. */
export const PIP_LINES = {
  minimize: [
    'Minimize? There is nothing to minimize. Everything here is already the right size.',
    'I tried to minimize. I am a dolphin. I am exactly as big as I am.',
    'Would you like help minimizing? I have prepared a short tutorial. It is forty minutes long.',
    'You have pressed Minimize four times. I have filed a report with myself.',
    'Fine. I am now minimized. (I am not minimized.)',
    'Please stop. The button has feelings. It does not, but I do.',
  ],
  respawn: [
    "It looks like you're falling. Would you like help with that?",
    'It looks like you fell. I have saved a copy of the fall for later.',
    'Falling detected! Tip: try the opposite of falling.',
  ],
  checkpoint: ['Checkpoint saved! I also saved the checkpoint before that. Just in case.', 'Another checkpoint! You are doing a great job of reaching checkpoints.'],
  strike: ['Your edges are going flat! Would you like me to make them round again? I cannot.', 'That was a Flattener. Do not let it touch you twice. Twice is a lot.'],
  orb: ['You picked up an orb! Please do not drop it. Orbs are very round.', 'Orb acquired. Deliver it while it is still shiny!'],
  restored: ['The colour is coming back! I can feel my gradients.', 'Restoration progress! This district is getting glossier.'],
  idle: ['Did you know? You can jump. I recommend it.', 'Have you tried going faster? It works for me.', 'I am always here. Always.'],
} as const satisfies Record<PipTopic, readonly string[]>;

/** Pip: an invented glass dolphin drawn in SVG. */
export const PIP_SVG = `<svg viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="pip-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9F4FF"/><stop offset="0.45" stop-color="#73DED7"/><stop offset="1" stop-color="#0082C3"/></linearGradient>
<linearGradient id="pip-hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="pip-bubble" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#B2E1DE" stop-opacity="0.15"/></radialGradient>
</defs>
<ellipse cx="60" cy="88" rx="30" ry="5" fill="#0C2B5F" fill-opacity="0.18"/>
<path d="M14 54c6-20 30-34 56-30 9-10 18-12 22-11-4 5-6 9-6 14 13 6 21 16 22 26 1 6-3 8-8 6-5 7-17 12-31 12-6 6-14 9-20 8 3-3 5-6 5-9-20-2-36-6-40-16z" fill="url(#pip-body)" stroke="#045AB4" stroke-opacity="0.65" stroke-width="2" stroke-linejoin="round"/>
<path d="M106 63c4 2 8 0 9-3-3-1-6 0-9 3z" fill="#73DED7" stroke="#045AB4" stroke-opacity="0.6" stroke-width="1.5"/>
<path d="M22 50c10-14 28-22 48-19-14 3-28 9-36 19z" fill="url(#pip-hi)"/>
<circle cx="88" cy="46" r="5" fill="#0C2B5F"/>
<circle cx="89.6" cy="44.4" r="1.8" fill="#fff"/>
<path d="M94 58c4 2 7 2 10 0" fill="none" stroke="#0C2B5F" stroke-width="2" stroke-linecap="round"/>
<circle cx="18" cy="20" r="7" fill="url(#pip-bubble)" stroke="#fff" stroke-opacity="0.8"/>
<circle cx="30" cy="9" r="4" fill="url(#pip-bubble)" stroke="#fff" stroke-opacity="0.8"/>
</svg>`;
