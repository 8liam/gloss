import type { AmbientSetInput } from '../../contracts';

/** Citizen chatter per district. Glossy lines are warm and specific. Flat lines are toast notifications. */
export const AMBIENT_DATA = [
  {
    id: 'lk-citizens',
    glossy: [
      'Ada fixed my toaster with a spare fan. Now it toasts and it cools. Best of both.',
      "Tide's out. Somebody's kite is about to get away again.",
      'Stand still on the beach and you can hear the servers humming. Not that syncers ever stand still.',
      'My grandmother says the lighthouse used to run the whole city. She also says the bay used to be fizzier.',
      'Fresh orbs on the pier this morning. Still warm. I put my hands on one like a mug.',
    ],
    flat: [
      'Lagoon Key has been scheduled for clarity.',
      'Your island is up to date.',
      'Beach: Available.',
    ],
  },
  {
    id: 'ap-citizens',
    glossy: [
      'That tank has a turtle named Gregory. Gregory has seen things.',
      'I eat lunch here every day to watch the clownfish ignore me. Very calming.',
      'Stand on the blue tiles and the bubbles come up through the grates. Try it.',
      'My kid drew the plaza with every reflection. Four crayons just for the shine.',
      'The fountain plays a little chime on the hour. Nobody set it. It just started doing it in 2003.',
    ],
    flat: [
      'Plaza: Updated.',
      'Fish: 0 items.',
      'Reminder: You had a feeling here once. (Dismiss)',
      'Lunch break: Started.',
      'You have 1 new memory. It has been archived.',
    ],
  },
  {
    id: 'sh-citizens',
    glossy: [
      "The maglev hums a B-flat. I've been humming the harmony for eleven years.",
      'From up here you can watch the turbines wave at each other.',
      "My rooftop tomatoes came up glossy. I don't know how. I just water them.",
      'Bubble trail goes all the way to the arcology if you know where to look. Kids race it on weekends.',
    ],
    flat: ['Commute: 14 min.', 'Weather: Sky.', 'View: Available.', 'Tomatoes (3).', 'Your reflection has been removed for performance.'],
  },
  {
    id: 'ga-citizens',
    glossy: [
      'It is 90% humidity in here and 10% optimism.',
      "The ferns grew reflections last spring. We don't talk about it. We just water them.",
      'Mind the mist sprinklers. They go off on the hour and also whenever they feel like it.',
      'Every leaf on level nine was polished by hand. Mine. My hand. Ask me about it.',
    ],
    flat: ['Plant watered.', 'Humidity: OK.', 'Sprinkler event scheduled.', 'Leaf (green).', 'Fern names: Not found.'],
  },
  {
    id: 'md-citizens',
    glossy: [
      'Breaking news: everything is still shiny. More at eleven.',
      'I used to read the headlines off the fish tank. Now the fish are the headline.',
      'The billboards used to say good morning to you by name. Mine spelled it wrong. I loved it.',
      'Our weather presenter is a gradient. She tested very well.',
    ],
    flat: ['News: Available.', 'Headline.', 'Your opinion has been saved.', 'Story (1 of 1).', 'Good morning, User.'],
  },
  {
    id: 'tc-echoes',
    glossy: [
      "Is this the Cloud? It's softer than I thought.",
      'I uploaded my holiday photos in 2004. They live here now. They look happy.',
      'Every saved file hums a little. Listen.',
      'Somewhere in here is the first email anyone sent in Halcyon Bay. It just says "is this working".',
    ],
    flat: ['Sync complete.', 'Storage: Optimized.', 'Holiday (2004): Deleted to free up space.', 'Echo: Not found.'],
  },
] as const satisfies readonly AmbientSetInput[];
