import { hashString } from '../shared/ui-format';
import { DEFAULT_WALLPAPER, FOUND_WALLPAPERS, WRONG_CLOCK_OFFSET_MINUTES } from './title.config';
import type { Wallpaper, WrongTime } from './title.types';

/** The clock gadget's confidently wrong time. Pure. */
export function wrongTime(now: Date, offsetMinutes: number = WRONG_CLOCK_OFFSET_MINUTES): WrongTime {
  const total = (((now.getHours() * 60 + now.getMinutes() + offsetMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(total / 60);
  const minutes = total % 60;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const suffix = hours24 < 12 ? 'AM' : 'PM';
  return { hours24, minutes, label: `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}` };
}

function titleCase(id: string): string {
  const words = id.split('-').filter(Boolean);
  const text = words.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Recipe for a found wallpaper id. Unknown ids reuse a recipe picked by hash, so new story data still renders. */
export function wallpaperFor(id: string): Wallpaper {
  if (id === DEFAULT_WALLPAPER.id) return DEFAULT_WALLPAPER;
  const known = FOUND_WALLPAPERS.find((w) => w.id === id);
  if (known) return known;
  const base = FOUND_WALLPAPERS[hashString(id) % FOUND_WALLPAPERS.length] ?? DEFAULT_WALLPAPER;
  return { id, label: titleCase(id), recipe: base.recipe };
}

/** Selectable wallpapers: the default first, then every found one, without duplicates. */
export function availableWallpapers(found: readonly string[]): Wallpaper[] {
  const ids = [DEFAULT_WALLPAPER.id, ...found.filter((id) => id !== DEFAULT_WALLPAPER.id)];
  return [...new Set(ids)].map(wallpaperFor);
}

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
