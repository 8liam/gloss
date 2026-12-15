export const UI_SCREENS = ['boot', 'title', 'settings', 'pause', 'hud', 'photo', 'credits', 'credits-flat'] as const;
export const UI_SOUNDS = ['click', 'toggle', 'slide', 'open', 'prompt', 'shutter'] as const;

/** Screens that sit on top of a base screen. */
export const OVERLAY_SCREENS = ['settings', 'pause', 'photo'] as const;

/** Screens during which the HUD redraws each frame. */
export const LIVE_SCREENS = ['hud', 'pause', 'photo'] as const;

/** Base screens that stay mounted when shown again, so focus and state survive an overlay closing. */
export const REUSED_BASE_SCREENS = ['title', 'hud'] as const;

export const UI_ROOT_CLASS = 'gloss-ui';

/** Toast copy for bus events. "{x}" fields are filled at runtime. */
export const EVENT_TOASTS = {
  restored: '{area} is {percent}% restored',
  collectible: { fish: 'New fish: {id}', gadget: 'New gadget: {id}', wallpaper: 'New wallpaper: {id}' },
  route: 'Route time {time}',
  routeBeatGhost: 'Route time {time}. Ghost beaten!',
  delivery: 'Delivered in {time}',
  orb: 'Orb picked up. Deliver it fast.',
} as const;
