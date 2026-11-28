// Journey state for The Light Messenger. A lesson is evidence of what a
// child tried, never a score. Self-paced: Next and Back are always
// available, and the honest limits stay visible.
export const questions = {
  room: {
    title: 'The lamp switched on. How did the bright reach the eye?',
    choices: [
      'The light traveled from the lamp to the eye.',
      'The bright appeared everywhere at the same moment.',
      'The eye reached out and grabbed it.',
    ],
    answer: 0,
    why: [
      'Yes. Light is a traveler - it goes from the lamp, across the room, into the eye. It is just SO fast that a room takes it only a few billionths of a second.',
      'It feels instant because rooms are small. But the light really travels: we slowed the messenger down so you could watch it cross.',
      'Eyes are receivers, not grabbers. The light does the traveling; the eye just collects what arrives.',
    ],
  },
  straight: {
    title: 'A card slid into the beam, and a sharp shadow appeared. What does the shadow tell us?',
    choices: [
      'Light travels in straight lines, so the card can block it cleanly.',
      'Light bends around everything, so the card made a hole in it.',
      'The card ate the light.',
    ],
    answer: 0,
    why: [
      'Exactly. Straight lines cannot sneak around the card, so no light lands behind it. That sharp edge is the shadow - proof the messenger walks a straight road.',
      'If light bent around things, shadows would be blurry or gone. Shadows are sharp because light keeps a straight path.',
      'The card is just in the way. Light that hits it stops (or bounces); light that misses it keeps going straight.',
    ],
  },
  bounce: {
    title: 'The mirror sent the light off on a new path. What did the mirror change?',
    choices: [
      'The light\'s direction. It keeps the same speed.',
      'The light\'s speed. Bounced light is slower.',
      'The light itself - it is a different light now.',
    ],
    answer: 0,
    why: [
      'Right. A bounce changes where the messenger goes, never how fast it goes. Moonlight is exactly this: the Sun\'s light, bounced off the Moon, still traveling at full light speed.',
      'Nothing can slow light by bouncing it. Every messenger, bounced or straight, travels at the same enormous speed.',
      'It is the very same light. The mirror only turned it, the way a ball bounces off a wall.',
    ],
  },
  moon: {
    title: 'The messenger took 1.3 ticks to reach us from the Moon (1 tick = 1 second). The Moon you see right now is...',
    choices: [
      'The Moon as it was about a second ago.',
      'The Moon exactly as it is at this moment.',
      'A picture the Moon sent last week.',
    ],
    answer: 0,
    why: [
      'Yes. The light arriving now left the Moon 1.3 seconds ago, so you always see the Moon a little over a second in the past. NASA says exactly this.',
      'Nobody can see anything "right now" - the news has to travel first. For the Moon the lateness is only 1.3 seconds, so it hardly matters.',
      'Not a week - only 1.3 seconds. The Moon is our closest neighbor; the lateness grows with distance.',
    ],
  },
  sun: {
    title: 'Now the trip takes 8.3 ticks (1 tick = 1 minute). The sunshine landing on your face left the Sun...',
    choices: [
      'About 8 minutes ago.',
      'Just now, this instant.',
      'About 8 hours ago.',
    ],
    answer: 0,
    why: [
      'Right. Sunlight needs about 8 minutes and 20 seconds for the trip. The Sun you see is the Sun as it was 8 minutes ago - older news from farther away.',
      'Even the fastest thing in the universe cannot be instant. The Sun is so far that its light is 8 minutes old on arrival.',
      'Minutes, not hours: 8.3 minutes. Countable and real - NASA states the same number.',
    ],
  },
  star: {
    title: 'This star\'s messenger traveled 4.3 years to reach your eye. If the star winked out TODAY (pretend!), we would...',
    choices: [
      'Keep seeing it shine for 4.3 more years.',
      'See it go dark right away.',
      'Never see it again, starting last year.',
    ],
    answer: 0,
    why: [
      'Exactly. All the light already on its way keeps coming. The "off" news itself needs 4.3 years to arrive - so we would see it shine on, 4.3 years of old news still in the pipe.',
      'The going-dark is also news, and news travels at light speed too. We can only learn about it 4.3 years later.',
      'The past is exactly what we see: the star as it was 4.3 years ago. Looking far away IS looking back in time.',
    ],
  },
};

export const transfer = {
  title: 'A lighthouse-lamp on a far planet flashes once. The trip to us takes 10 light-minutes. Astronomers see the flash exactly at noon. When did the lamp actually flash?',
  choices: [
    'At 11:50 - ten minutes before we saw it.',
    'Exactly at noon.',
    'At 12:10 - ten minutes after we saw it.',
  ],
  answer: 0,
  why: [
    'Yes. The news took 10 minutes to arrive, so it left 10 minutes before noon: 11:50. Every message from space is older than the moment you receive it.',
    'Noon is when the news ARRIVED, not when it was sent. The messenger spent 10 minutes on the road.',
    'Later than noon would mean the flash happened after we saw it - messages never arrive before they are sent.',
  ],
};

export const teachback = {
  prompt: 'Tell a friend in your own words: why is every telescope a time machine?',
  reveal: 'One good way to say it: light needs time to travel, so every picture is a picture from the past. The farther away something is, the older its picture when it finally reaches you. A telescope just collects light that has been traveling a very long time.',
};

export const STEP_COUNT = 8; // 0 cover … 7 transfer

export function createJourney() {
  return { step: 0, answers: {}, feedbackFor: null, transferChoice: null, transferFeedback: false, taughtBack: false, acted: {} };
}

export function reduceJourney(s, a) {
  const n = { ...s, answers: { ...s.answers }, acted: { ...s.acted } };
  switch (a.type) {
    case 'reset': return createJourney();
    case 'acted': if (typeof a.step === 'string') n.acted[a.step] = true; return n;
    case 'start': if (s.step === 0) n.step = 1; return n;
    case 'next': if (s.step < STEP_COUNT - 1) { n.step++; n.feedbackFor = null; } return n;
    case 'back': if (s.step > 0) { n.step--; n.feedbackFor = null; } return n;
    case 'answer':
      if (typeof a.question === 'string' && Number.isInteger(a.choice) && questions[a.question] && a.choice >= 0 && a.choice < questions[a.question].choices.length) {
        n.answers[a.question] = a.choice; n.feedbackFor = a.question;
      }
      return n;
    case 'answerTransfer':
      if (Number.isInteger(a.choice) && a.choice >= 0 && a.choice < transfer.choices.length) { n.transferChoice = a.choice; n.transferFeedback = true; }
      return n;
    case 'teachback': n.taughtBack = true; return n;
    default: return s;
  }
}
