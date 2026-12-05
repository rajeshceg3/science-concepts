// Journey state for The Space Ripple Detector. A lesson is evidence of
// what a child tried, never a score. Self-paced; honest limits visible.
export const questions = {
  pond: {
    title: 'Two stones splash into a pond. Where the rings cross, what happens to the water?',
    choices: [
      'The waves add up or cancel out - a pattern forms.',
      'The waves stop each other dead.',
      'Nothing - the rings pass through without a trace.',
    ],
    answer: 0,
    arts: ['interfere', 'stopdead', 'passthrough'],
    caps: ['add and cancel', 'stop dead', 'pass through'],
    why: [
      'Right - peak meeting peak makes a bigger wave; peak meeting valley cancels out. The crossing pattern carries news about where the stones fell. Hold on to that idea: light waves do the same.',
      'Waves do not just stop - where they meet they add or cancel, and the pattern is the interesting part.',
      'They do not pass through without a trace - where they cross, they add up or cancel. That pattern is how the detector reads the news.',
    ],
  },
  ripple: {
    title: 'Two black holes crash into one. What races out from the crash?',
    choices: [
      'A ripple in space itself - stretching and squeezing everything it passes, at light speed.',
      'A bright flash of fire, like an explosion.',
      'Sound waves, like a giant drum.',
    ],
    answer: 0,
    arts: ['spaceripple', 'flash', 'drumsound'],
    caps: ['a ripple in space', 'a flash of fire', 'sound waves'],
    why: [
      'Exactly - the crash shakes space itself. The ripple races out at the speed of light, stretching one direction and squeezing the other as it passes. It took 1.3 billion years to reach us - and we felt it.',
      'Black holes trap even light - there is no fire to see. What escapes is a shake in space itself.',
      'Space has no air, so no sound. The crash shakes space itself - a ripple, not a noise.',
    ],
  },
  stretch: {
    title: 'The ripple passes through a grid of dots. What does it do to the distances?',
    choices: [
      'Stretches one direction while it squeezes the other - then back again.',
      'Stretches everything equally in all directions.',
      'Moves every dot the same way, like wind.',
    ],
    answer: 0,
    arts: ['breathe', 'growall', 'windall'],
    caps: ['one grows, one shrinks', 'all grow equally', 'all drift sideways'],
    why: [
      'Yes - that is the signature. While one way grows, the other shrinks. That is why the detector is an L: when one arm is longer, the other is shorter, so comparing them doubles the news.',
      'Not equal - it pulls one way and squeezes the other. Equal stretching could never be felt; this difference can.',
      'It is not a wind - the dots do not travel anywhere. The DISTANCES between them breathe: longer one way, shorter the other.',
    ],
  },
  ruler: {
    title: 'Space stretches. Which ruler still tells the truth?',
    choices: [
      'Light - it keeps its own pace, so it arrives late when an arm grows. A metal ruler stretches with space and sees nothing.',
      'A metal ruler - metal is stiffer than space.',
      'No ruler can ever work - the measurement is impossible.',
    ],
    answer: 0,
    arts: ['lightruler', 'metalruler', 'noruler'],
    caps: ['light', 'a metal ruler', 'no ruler works'],
    why: [
      'That is the whole secret. The metal ruler really does stretch with space - useless. But light\'s speed never changes, so on a stretched arm the light simply arrives LATER. Time is the ruler that does not stretch.',
      'Metal is not stiffer than space - the ruler stretches right along with everything else and notices nothing. Only light\'s steady pace betrays the change.',
      'It is possible - that is what LIGO does! The trick: do not use a thing as the ruler, use the steady pace of light.',
    ],
  },
  arms: {
    title: 'How does the L-shaped detector feel a passing ripple?',
    choices: [
      'One arm\'s light comes back late while the other\'s comes back early - the pattern where they meet wobbles.',
      'The laser gets brighter when a ripple passes.',
      'The mirrors shake like drums.',
    ],
    answer: 0,
    arts: ['beams', 'brighter', 'mirrorshake'],
    caps: ['late and early beams', 'a brighter laser', 'shaking mirrors'],
    why: [
      'Right - the laser splits, each beam walks its arm 300 times, and the ripple makes one trip longer and the other shorter. Where the beams meet, peaks and valleys slide - the wobble is the signal.',
      'The laser\'s brightness stays the same - it is the TIMING that changes. Late and early beams make the meeting pattern slide.',
      'The mirrors barely move - 1/1,000 of a proton\'s width! The light\'s timing is what betrays the ripple.',
    ],
  },
  tiny: {
    title: 'How big is the real stretch LIGO feels in its 4 km arms?',
    choices: [
      'About 1/1,000 of a proton\'s width - the smallest measurement ever made.',
      'About a centimeter - small, but a ruler could see it.',
      'About a hair\'s width - you could just feel it.',
    ],
    answer: 0,
    arts: ['proton', 'centimeter', 'hair'],
    caps: ['1/1000 of a proton', 'a centimeter', 'a hair width'],
    why: [
      'Real number: the arm grows by less than a thousandth of a proton\'s width. That is why the arms are 4 km long and the light bounces 300 times - 1,200 km of light path to grow the tiny change just enough to catch it.',
      'A centimeter would be trillions of times too big. The real stretch is 1/1,000 of a proton - drawn much bigger on every screen here.',
      'Far smaller than a hair - about 1/1,000 of a proton\'s width. Nobody could feel it; the L can.',
    ],
  },
};

export const transfer = {
  title: 'A far-off drum goes BOOM. You cannot see the drum - yet you know it sounded. How?',
  choices: [
    'The window rattles - you catch the boom by what it shakes. LIGO\'s window is its laser light.',
    'You hear the drum itself, straight through the air.',
    'Somebody texts you the news.',
  ],
  answer: 0,
  arts: ['window', 'drumair', 'textmsg'],
  caps: ['the window rattles', 'hear it straight', 'a text message'],
  why: [
    'Exactly - the boom is gone before you could look; the rattle is the evidence. LIGO never sees the black holes either. It catches the ripple by what it shakes: light beams in a giant L, coming home out of step.',
    'The drum is much too far - just as the black holes are 1.3 billion years away. What reaches you is the shaking it causes.',
    'No texting from black holes. The news travels by itself - and the rattling window, or the wobbling light, is how you read it.',
  ],
};

export const teachback = {
  prompt: 'Say it to a friend: if the ripple stretches the detector AND every ruler, how can LIGO feel it?',
  reveal: 'A ruler stretches along with space, so it sees nothing. Light keeps its own pace, so on a stretched arm it arrives late. One arm grows while the other shrinks, so the beams return out of step. That wobble is the signal.',
};

export const STEP_COUNT = 8; // 0 cover ... 7 transfer

/* choices shuffle per journey (redesign Nov 30): the right answer was always
   chip 1 of 3 and the longest - a child could finish by tapping the top card.
   Order is dealt fresh each run; answers still record the ORIGINAL index, so
   feedback text and the settled receipt stay anchored to the content. */
const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export function createJourney() {
  const order = {};
  for (const [id, q] of Object.entries(questions)) order[id] = shuffled(q.choices.length);
  order.transfer = shuffled(transfer.choices.length);
  return { step: 0, answers: {}, feedbackFor: null, transferChoice: null, transferFeedback: false, taughtBack: false, acted: {}, revealed: {}, order };
}

export function reduceJourney(s, a) {
  const n = { ...s, answers: { ...s.answers }, acted: { ...s.acted }, revealed: { ...(s.revealed || {}) } };
  switch (a.type) {
    case 'start': n.step = 1; return n;
    /* r17 (his rule Nov 26): the question is revealed only on the Next press,
       never when the animation ends - the toy stays re-watchable until then */
    case 'reveal': n.revealed[a.step] = true; return n;
    case 'next': if (s.step < STEP_COUNT - 1) { n.step++; n.feedbackFor = null; } return n;
    case 'back': if (s.step > 0) { n.step--; n.feedbackFor = null; } return n;
    case 'reset': return createJourney();
    case 'answer':
        n.answers[a.question] = a.choice; n.feedbackFor = a.question;
        return n;
    case 'answerTransfer': n.transferChoice = a.choice; n.transferFeedback = true; return n;
    case 'teachback': n.taughtBack = true; return n;
    case 'acted': n.acted[a.step] = true; return n;
    default: return n;
  }
}
