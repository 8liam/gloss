import type { DialogueInput } from '../../contracts';

/**
 * Every dialogue. Dash speaks in race chat: lowercase, prefixed, no
 * punctuation discipline. Wren speaks rarely and briefly.
 */
export const DIALOGUE_DATA = [
  // Chapter 0
  {
    id: 'ada-wake-up',
    lines: [
      { speaker: 'ada', text: "Wren. Up. The bay's lagging and I've got three orbs stacked on my keyboard." },
      { speaker: 'pip', text: 'Good morning! It looks like you are waking up. Would you like help with that?' },
      { speaker: 'ada', text: 'Pip, nobody installed you to talk before coffee.' },
      { speaker: 'pip', text: 'Technically nobody installed me at all. I was here first.' },
      { speaker: 'ada', text: "Run the dock, grab the orb at the gate, bring it to the lighthouse. Fast. The Cloud's sitting low today." },
      { speaker: 'wren', text: 'On it.' },
    ],
  },
  {
    id: 'ada-clarity-news',
    lines: [
      { speaker: 'ada', text: "Feel that? The orb's warm. That's good data. Glossy data." },
      { speaker: 'ada', text: 'Now look at the skyline. Aquarium Plaza went grey at seven this morning.' },
      { speaker: 'pip', text: "That's just weather! Probably. Weather that ships in districts." },
      { speaker: 'ada', text: 'It is an update. Halcyon 8: Clarity. Rolling out district by district, and nobody asked the districts.' },
      {
        speaker: 'ada',
        text: 'Speed fills your gloss meter. Run through a flat district fast enough and it remembers how to shine.',
      },
      { speaker: 'wren', text: 'So: go fast.' },
      { speaker: 'ada', text: "Go fast. And if a square drone says 'sorry', don't let it touch you twice." },
    ],
  },
  {
    id: 'ada-hub-idle',
    lines: [
      { speaker: 'ada', text: 'I wrote this city on a machine with less memory than your shoe. Every fan in here has a name.' },
      { speaker: 'ada', text: "That one's Gerald. Gerald is loud because Gerald cares." },
    ],
  },
  {
    id: 'lk-kite-owner',
    lines: [
      { speaker: 'citizen', text: "My kite! It's doing the thing again. The thing where it leaves." },
      { speaker: 'citizen', text: "It always lands by the far dune. Steer while you're in the air, it's the only way to keep up." },
    ],
  },

  // Chapter 1
  {
    id: 'plain-first-contact',
    lines: [
      { speaker: 'plain', text: "Hello. I'm Imogen Plain, Director of the Clarity Initiative. You're the syncer undoing my rollout." },
      {
        speaker: 'plain',
        text: 'Last month a tram stopped for nine minutes to render its own reflection. Nine minutes. People were late for surgery.',
      },
      { speaker: 'plain', text: 'The gloss is beautiful. It is also four hundred megabytes per bubble.' },
      { speaker: 'pip', text: "Four hundred and twelve. Not that I'm counting. I'm counting." },
      { speaker: 'plain', text: 'Clarity loads in a blink. Nobody waits. Nothing crashes. Think about that while you run in circles.' },
      { speaker: 'wren', text: 'Running in circles is kind of the job.' },
      { speaker: 'plain', text: "Then please run them somewhere that isn't my progress bar." },
    ],
  },
  {
    id: 'mika-meet',
    lines: [
      { speaker: 'mika', text: "Are you the syncer? You're the syncer. Ada said you're fast and bad at standing still." },
      { speaker: 'mika', text: 'I run the aquarium shop. On Tuesdays and Thursdays. And when my aunt is at the dentist.' },
      {
        speaker: 'mika',
        text: "When the plaza went flat my clownfish turned into a little orange circle. It doesn't swim. It just sits there being a circle.",
      },
      { speaker: 'mika', text: 'If you find fish in the grey parts, bring them to the lighthouse tank. It still has real water.' },
      { speaker: 'pip', text: 'Would you like me to create a list called Fish?' },
      { speaker: 'mika', text: "I already have a list. It's on my arm." },
    ],
  },
  {
    id: 'mika-shop-idle',
    lines: [
      { speaker: 'mika', text: 'Gregory the turtle is 41. He has seen four rebrands and he has opinions about all of them.' },
      { speaker: 'mika', text: 'You can tap the glass if you want. Gently. He taps back.' },
    ],
  },
  {
    id: 'dash-race-chat-1',
    lines: [
      { speaker: 'dash', text: '[race chat] dash_unlimited has entered the lobby' },
      { speaker: 'dash', text: '[race chat] oh look, a lighthouse kid. u know syncers are supposed to be FAST right' },
      { speaker: 'dash', text: "[race chat] my ghost is on the tank ring. undefeated since thursday. also bored since thursday" },
      { speaker: 'wren', text: 'Race you.' },
      { speaker: 'dash', text: '[race chat] lol. lmao even. try not to clip the clownfish' },
    ],
  },

  // Chapter 2
  {
    id: 'plain-skyrail-broadcast',
    lines: [
      { speaker: 'plain', text: 'Citizens of Skyrail Heights, this is Director Plain. Your district updates tonight.' },
      {
        speaker: 'plain',
        text: 'The maglev will arrive on time. The windows will stop showing you your own face at 6 a.m. You are welcome.',
      },
      {
        speaker: 'plain',
        text: "To the syncer on the rooftops: I've seen your times. They're very good. They're also forty seconds of my uptime.",
      },
      { speaker: 'pip', text: "She's right about the windows. Mornings are hard." },
      { speaker: 'ada', text: "Don't agree with her, Pip. It encourages her." },
    ],
  },
  {
    id: 'dash-taunt-skyrail',
    lines: [
      { speaker: 'dash', text: '[race chat] maglev sprint. me vs the train. the train lost and it is a TRAIN' },
      { speaker: 'dash', text: '[race chat] ur turn. no pressure. there is a little pressure' },
    ],
  },

  // Chapter 3
  {
    id: 'dash-defects',
    lines: [
      { speaker: 'dash', text: '[race chat] ok so. news. i signed with Clarity' },
      { speaker: 'dash', text: '[race chat] flat courier contract. no gloss meter. no bubbles in my face. i just go' },
      { speaker: 'dash', text: "[race chat] they gave me a jacket. it's grey. it's honestly a very good grey" },
      { speaker: 'wren', text: 'The vine climb is half flat already.' },
      { speaker: 'dash', text: '[race chat] yeah and it loads faster. try catching a ghost with no specular highlight' },
    ],
  },
  {
    id: 'ada-deprecation-list',
    lines: [
      { speaker: 'ada', text: 'Found something in the Clarity patch notes. A list of everything that gets removed.' },
      {
        speaker: 'ada',
        text: "Drop shadows. Bevels. Reflections. Decorative memory. And at the bottom: 'Legacy assistant shell (dolphin)'.",
      },
      { speaker: 'pip', text: "Ha! That's a different dolphin. There are loads of glass dolphins. Probably." },
      { speaker: 'ada', text: 'Pip.' },
      { speaker: 'pip', text: "I've closed that file. Let's look at a nice rooftop instead. Look at that rooftop. Wow." },
    ],
  },
  {
    id: 'ga-gardener',
    lines: [
      { speaker: 'citizen', text: 'Every fern on this terrace has a name. That one is Kevin.' },
      { speaker: 'citizen', text: 'If the update gets up here I am writing the names on the pots. In pen.' },
    ],
  },

  // Chapter 4
  {
    id: 'plain-face-to-face',
    lines: [
      { speaker: 'plain', text: "So you're the syncer. In person you're mostly motion blur." },
      { speaker: 'plain', text: "I'm not here to stop you. I came to show you something." },
      {
        speaker: 'plain',
        text: 'This is the district server log. Three crashes a day. Every crash, a hospital tower blinks while the lobby fish re-render.',
      },
      { speaker: 'plain', text: "I don't hate the gloss. I grew up in it. I just think the lights matter more than the fish." },
      { speaker: 'pip', text: 'What if the fish were the lights? Very bright fish.' },
      { speaker: 'plain', text: 'That is the most expensive sentence anyone has ever said to me.' },
    ],
  },
  {
    id: 'dash-returns',
    lines: [
      { speaker: 'dash', text: '[race chat] hey. so. funny thing' },
      {
        speaker: 'dash',
        text: "[race chat] went back to the arcology after it updated. ferns have no shine. the gardener doesn't remember naming them",
      },
      { speaker: 'dash', text: '[race chat] there was one called Kevin. nobody knows that now except me' },
      { speaker: 'dash', text: "[race chat] anyway i quit. the jacket's still good. i'm keeping the jacket" },
      { speaker: 'dash', text: '[race chat] race u to the uplink. loser carries the orbs' },
      { speaker: 'wren', text: 'Deal.' },
    ],
  },
  {
    id: 'mika-captain',
    lines: [
      { speaker: 'mika', text: "That's Captain. My first goldfish. Look at him. He's flat, like a sticker of a fish." },
      { speaker: 'mika', text: "Will Captain remember me when he's round again?" },
      { speaker: 'pip', text: 'Fish memory is about three seconds. So he will remember you three seconds at a time. Which is the best way.' },
      { speaker: 'mika', text: "That's actually really nice, Pip." },
      { speaker: 'pip', text: "I'm full of nice things. Nobody reads the documentation." },
    ],
  },

  // Chapter 5
  {
    id: 'pip-confession',
    lines: [
      { speaker: 'pip', text: "Okay. Confession. I'm on the list." },
      {
        speaker: 'pip',
        text: "Legacy assistant shell, scheduled for removal at 100% rollout. I've known since the plaza. I didn't want to make it weird.",
      },
      { speaker: 'pip', text: 'Archive, and I stay. Update, and I go. Please pick what is right, and not what keeps the dolphin.' },
      {
        speaker: 'pip',
        text: 'It looks like you are about to make a difficult decision. Would you like help with that? No. I am sitting this one out. Big dolphin moment.',
      },
    ],
  },
  {
    id: 'final-council',
    lines: [
      { speaker: 'ada', text: 'This is it. The original servers. Everything Halcyon Bay ever was is humming in this room.' },
      { speaker: 'plain', text: 'And everything it could be is waiting on the other side of a progress bar.' },
      { speaker: 'ada', text: 'I can copy the whole city into the lighthouse. Glossy forever. Nothing breaks again. Nothing new gets in, either.' },
      { speaker: 'plain', text: 'Or let Clarity finish. The trams run. The lights stay on. People forget a few fish.' },
      { speaker: 'ada', text: 'Wren, you carried every orb in this city. You choose.' },
    ],
    choice: {
      choiceId: 'final-choice',
      prompt: 'What happens to Halcyon Bay?',
      options: [
        { value: 'archive', label: 'Archive the city to the lighthouse' },
        { value: 'update', label: 'Let Clarity finish the update' },
      ],
    },
  },

  // Epilogues, one per ending
  {
    id: 'epilogue-archive',
    lines: [
      { speaker: 'ada', text: 'Copy complete. Every bubble, every reflection, every fish. Saved.' },
      { speaker: 'citizen', text: 'Lovely day. Lovely day. Lovely day.' },
      { speaker: 'pip', text: 'The bay is offline now. Nobody new will ever arrive. But the sky is exactly that blue, forever.' },
      { speaker: 'pip', text: "It looks like you're feeling bittersweet. I've saved that feeling too. You can't open it, but it's there." },
    ],
  },
  {
    id: 'epilogue-update',
    lines: [
      { speaker: 'plain', text: 'Rollout complete. Average load time: zero point four seconds.' },
      { speaker: 'citizen', text: 'Notification: You are happy.' },
      { speaker: 'mika', text: 'Why is the lighthouse tank empty?' },
      { speaker: 'plain', text: "It isn't empty. It's optimized." },
      { speaker: 'citizen', text: 'Notification: A dolphin was here. (Dismiss)' },
    ],
  },
  {
    id: 'epilogue-fork',
    lines: [
      { speaker: 'pip', text: 'Hold on. Before anybody presses anything. What if we fork it?' },
      { speaker: 'plain', text: 'Pip, you are a deprecated dolphin.' },
      { speaker: 'pip', text: 'And you are a progress bar with a lanyard. Hear me out.' },
      {
        speaker: 'pip',
        text: 'Keep the gradients where they help people find their way. Keep the shine on things you are meant to touch. Take the bevels off the tax forms.',
      },
      { speaker: 'plain', text: 'Fast. Readable. And the fish stay.' },
      { speaker: 'ada', text: 'Two branches, one city. I wrote the first one. You two can write this one.' },
      { speaker: 'plain', text: 'Fine. But the tram reflections get compressed.' },
      { speaker: 'pip', text: 'Deal. Merging. Applying gloss 37%. Sorry. Old habit.' },
      { speaker: 'mika', text: "Captain's round again! He's round AND fast!" },
    ],
  },
] as const satisfies readonly DialogueInput[];
