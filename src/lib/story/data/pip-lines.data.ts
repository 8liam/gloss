import type { PipLinesInput } from '../story-data.schema';

/** Pip's HUD lines by situation. The HUD asks for one through StoryRuntime.pipLine. */
export const PIP_LINES_DATA = {
  falling: [
    'It looks like you are falling. Would you like help with that?',
    'Tip: the ground is closer than it appears.',
    "I've saved your fall as a draft.",
    'Falling detected. Have you tried landing?',
    "Would you like me to read the ground's terms of service before you arrive?",
  ],
  stopped: [
    'You stopped. Is everything okay? Should I play a gentle chime?',
    "Standing still makes the gloss sad. I'm not saying that to guilt you. The gloss told me.",
    'Idle syncers lose 3% shine per second. I made that number up, but it sounds right.',
    'Want me to rearrange the desktop while we wait?',
  ],
  'high-speed': [
    "You're going fast! Would you like me to make it faster? I can't. But would you like me to?",
    'Speed: excellent. Gloss: excellent. Me: excited. Please confirm excitement.',
    "At this speed the reflections can't keep up. They send their regards.",
    "You just broke the sound barrier. I've filed it under Recently Broken.",
  ],
  strike: [
    "A Flattener touched you! It said sorry. They always say sorry.",
    'Your edges have been simplified. I preferred them complicated.',
    'Strike one. Peripheral vision is now in beta.',
    'Please do not let it touch you again. The checkpoint is nice, but it is far.',
  ],
  'minimize-clicked': [
    "You pressed Minimize. I've minimized my expectations.",
    'Minimizing... the world is still here. It is very large. I tried.',
    'That button has never done anything. I keep it for emotional reasons.',
    "I can't minimize the city. I did make my fins a little smaller. Out of respect.",
    'Minimized to the tray. There is no tray. There was never a tray.',
  ],
  idle: [
    'Did you know? The Cloud is 70% water and 30% unread email.',
    "I'm a dolphin. Made of glass. Running on a lighthouse. Living the dream.",
    "Tip: if you hold still long enough, I'll keep giving you tips.",
    'Fun fact: I was version 1.0. I am still version 1.0. Everything else just kept going.',
    "I'm not on any lists. Why do you ask? Nobody asked. Great. Look at the bay.",
  ],
} as const satisfies PipLinesInput;
