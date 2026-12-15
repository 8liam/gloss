import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS, DEFAULT_KEYBINDS, LOCKED_PHYSICS_ROWS, MOVEMENT_SETTINGS, createDefaultSettings } from '../../../src/lib/contracts';
import { BOOT_STRINGS } from '../../../src/components/boot/boot.config';
import { bootProgress, formatBootLine } from '../../../src/components/boot/boot.logic';
import { FLAT_CREDITS_SECTIONS, CREDITS_SECTIONS } from '../../../src/components/credits/credits.config';
import { SPEAKERS } from '../../../src/components/dialogue/dialogue.config';
import { glossLevel, speedReadout } from '../../../src/components/hud/hud.logic';
import { PIP_LINES } from '../../../src/components/pip/pip.config';
import { pipLine } from '../../../src/components/pip/pip.logic';
import { formatLockedValue, rebind } from '../../../src/components/settings/settings.logic';
import { AA_CONTRAST, GLASS_BODY_ALPHA, PALETTE } from '../../../src/components/shared/shared.config';
import { blendHex, contrastRatio, escalatingLine, formatParDelta, formatTimer, keyLabel, typewriterCount } from '../../../src/components/shared/ui-format';
import { FOUND_WALLPAPERS } from '../../../src/components/title/title.config';
import { availableWallpapers, fillTemplate, wallpaperFor, wrongTime } from '../../../src/components/title/title.logic';
import { FLAT_TOASTS } from '../../../src/components/toasts/toasts.config';
import { a11yClasses } from '../../../src/components/ui-root/ui-root.logic';

describe('format helpers', () => {
  it('formats timers', () => {
    expect(formatTimer(83.456)).toBe('1:23.45');
    expect(formatTimer(0)).toBe('0:00.00');
    expect(formatTimer(-3)).toBe('0:00.00');
  });

  it('signs par deltas so colour is never the only cue', () => {
    expect(formatParDelta(70, 72)).toBe('-2.00');
    expect(formatParDelta(72.35, 72)).toBe('+0.35');
    expect(formatParDelta(72, 72)).toBe('±0.00');
  });

  it('labels key codes', () => {
    expect(keyLabel('KeyW')).toBe('W');
    expect(keyLabel('Digit3')).toBe('3');
    expect(keyLabel('ControlLeft')).toBe('Left Ctrl');
    expect(keyLabel('F5')).toBe('F5');
  });

  it('escalates and then repeats the last line', () => {
    expect(escalatingLine(['a', 'b', 'c'], 0, '')).toBe('a');
    expect(escalatingLine(['a', 'b', 'c'], 2, '')).toBe('c');
    expect(escalatingLine(['a', 'b', 'c'], 99, '')).toBe('c');
    expect(escalatingLine([], 1, 'none')).toBe('none');
  });

  it('counts typewriter characters', () => {
    expect(typewriterCount('hello', 0, 10)).toBe(0);
    expect(typewriterCount('hello', 250, 10)).toBe(2);
    expect(typewriterCount('hello', 10_000, 10)).toBe(5);
    expect(typewriterCount('hello', 10, 0)).toBe(5);
  });
});

describe('boot', () => {
  it('walks every status line and ends at 100%', () => {
    expect(bootProgress(0, 100, 5)).toEqual({ index: 0, percent: 0, done: false });
    expect(bootProgress(250, 100, 5).index).toBe(2);
    expect(bootProgress(500, 100, 5)).toEqual({ index: 4, percent: 100, done: true });
  });

  it('fills the percent placeholder', () => {
    expect(formatBootLine('Applying gloss {p}%', 37)).toBe('Applying gloss 37%');
  });

  it('has the required copy', () => {
    expect(BOOT_STRINGS.osName).toBe('Halcyon OS Ultimate Home Premium Basic Edition');
    expect(BOOT_STRINGS.promptBody).toBe('Do you want to allow GLOSS to make changes to your afternoon?');
    expect(BOOT_STRINGS.status).toEqual(expect.arrayContaining(['Applying gloss {p}%', 'Hydrating icons', 'Rendering dolphins']));
  });
});

describe('pip', () => {
  it('escalates minimize lines and repeats the last', () => {
    const lines = PIP_LINES.minimize;
    expect(pipLine('minimize', 0)).toBe(lines[0]);
    expect(pipLine('minimize', 1)).toBe(lines[1]);
    expect(pipLine('minimize', 500)).toBe(lines[lines.length - 1]);
    expect(lines.length).toBeGreaterThanOrEqual(4);
  });

  it('opens the respawn topic with the falling line', () => {
    expect(pipLine('respawn', 0)).toBe("It looks like you're falling. Would you like help with that?");
  });
});

describe('copy rules', () => {
  const allCopy = [
    ...Object.values(PIP_LINES).flat(),
    ...BOOT_STRINGS.status,
    BOOT_STRINGS.promptBody,
    ...CREDITS_SECTIONS.flatMap((s) => [s.heading, ...s.lines]),
    ...FLAT_CREDITS_SECTIONS.flatMap((s) => [s.heading, ...s.lines]),
    ...FLAT_TOASTS,
  ].join('\n');

  it('never genders anyone with pronouns', () => {
    expect(allCopy).not.toMatch(/\b(he|him|his|she|her|hers|himself|herself)\b/i);
  });

  it('never names a real OS or font vendor product', () => {
    expect(allCopy).not.toMatch(/windows|vista|mac ?os|\baqua\b|segoe|frutiger|microsoft|apple/i);
  });

  it('keeps flat copy lowercase', () => {
    for (const toast of FLAT_TOASTS) expect(toast).toBe(toast.toLowerCase());
    for (const section of FLAT_CREDITS_SECTIONS) for (const line of [section.heading, ...section.lines]) expect(line).toBe(line.toLowerCase());
  });

  it('has a name plate for every character', () => {
    for (const id of CHARACTER_IDS) expect(SPEAKERS[id].name.length).toBeGreaterThan(0);
  });
});

describe('settings helpers', () => {
  it('rebinds and swaps duplicates', () => {
    const next = rebind(DEFAULT_KEYBINDS, 'jump', 'KeyW');
    expect(next.jump).toBe('KeyW');
    expect(next.forward).toBe('Space');
    expect(new Set(Object.values(next)).size).toBe(Object.values(next).length);
  });

  it('formats every locked physics row', () => {
    for (const row of LOCKED_PHYSICS_ROWS) expect(formatLockedValue(MOVEMENT_SETTINGS[row.key])).not.toBe('undefined');
    expect(formatLockedValue(true)).toBe('On');
    expect(formatLockedValue(64)).toBe('64');
  });
});

describe('title helpers', () => {
  it('tells the wrong time with confidence', () => {
    const t = wrongTime(new Date(2008, 5, 1, 14, 0), 197);
    expect(t.label).toBe('5:17 PM');
    expect(wrongTime(new Date(2008, 5, 1, 23, 30), 60).label).toBe('12:30 AM');
  });

  it('lists the default wallpaper first and deduplicates', () => {
    const list = availableWallpapers(['media-dusk', 'aurora', 'media-dusk']);
    expect(list.map((w) => w.id)).toEqual(['aurora', 'media-dusk']);
  });

  it('renders unknown wallpaper ids with a stable recipe', () => {
    const a = wallpaperFor('secret-pier');
    expect(a.label).toBe('Secret pier');
    expect(wallpaperFor('secret-pier').recipe).toEqual(a.recipe);
    expect(FOUND_WALLPAPERS.map((w) => w.recipe)).toContainEqual(a.recipe);
  });

  it('fills templates and leaves unknown keys', () => {
    expect(fillTemplate('Chapter {chapter}, {area}', { chapter: 2 })).toBe('Chapter 2, {area}');
  });
});

describe('hud helpers', () => {
  it('buckets the gloss meter', () => {
    expect(glossLevel(0)).toBe('flat');
    expect(glossLevel(0.1)).toBe('low');
    expect(glossLevel(0.5)).toBe('ok');
    expect(glossLevel(1)).toBe('full');
  });

  it('rounds speed', () => {
    expect(speedReadout(249.6)).toBe('250');
    expect(speedReadout(-1)).toBe('0');
  });
});

describe('accessibility', () => {
  it('maps settings to root classes', () => {
    const s = createDefaultSettings();
    expect(Object.values(a11yClasses(s)).some(Boolean)).toBe(false);
    const changed = { ...s, accessibility: { ...s.accessibility, motionEffects: false, photosensitive: true, colourblind: 'tritanopia' as const } };
    const classes = a11yClasses(changed);
    expect(classes['ui-reduce-motion']).toBe(true);
    expect(classes['ui-photosensitive']).toBe(true);
    expect(classes['ui-colourblind']).toBe(true);
  });

  it('keeps text pairs at WCAG AA', () => {
    const glassBodyOverDarkest = blendHex(PALETTE.glassWhite, GLASS_BODY_ALPHA, PALETTE.serverNavy);
    const pairs: [string, string][] = [
      [PALETTE.ink, glassBodyOverDarkest],
      [PALETTE.ink, PALETTE.glassWhite],
      [PALETTE.white, PALETTE.glassBlue],
      [PALETTE.white, PALETTE.gelBlue],
      [PALETTE.flatOutline, PALETTE.flatSky],
      [PALETTE.white, PALETTE.flatDim],
      [PALETTE.flatSky, PALETTE.flatOutline],
      [PALETTE.glassBlue, PALETTE.glassWhite],
    ];
    for (const [fg, bg] of pairs) expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(AA_CONTRAST);
  });

  it('computes known contrast ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
});
