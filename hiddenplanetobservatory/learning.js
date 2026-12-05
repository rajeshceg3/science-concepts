// Journey state for The Hidden-Planet Observatory. A lesson is evidence of
// what a child tried, never a score. Self-paced: Next and Back are always
// available, and the honest limits stay visible.
export const questions = {
  still: {
    pre: 'Nothing pulls this star. Where will the 8 marks land?', // shown before the watch/tap: a prediction only, never the result
    title: 'Eight ticks, nothing pulling. What did the marks show?',
    choices: [
      'The star stayed put - all 8 marks piled on the same spot.',
      'The star drifted away slowly, like a leaf on water.',
      'The marks danced around with no pattern at all.',
    ],
    answer: 0,
    arts: ['pile', 'drift', 'scatter'],
    caps: ['one spot', 'drifted off', 'no pattern'],
    why: [
      'Right - nothing pulling means nothing moves. A still star is what "no hidden planet" looks like. That is our starting point.',
      'Stars do not drift like leaves - each one sits in its place unless something pulls it. Watch again: the marks pile up on one spot.',
      'No pattern would mean a broken telescope, not a planet. The real clue is tidier: watch what a PULL does next.',
    ],
  },
  wobble: {
    pre: 'Predict: where will this star\'s marks go, tick by tick?', // shown before the watch/tap: a prediction only, never the result
    title: 'This star\'s marks make a tiny circle - around and around, right on time, never stopping. What can do that to a star?',
    choices: [
      'Something keeps pulling it around - something we cannot see.',
      'The star is broken and spinning loose.',
      'The telescope is wobbling, not the star.',
    ],
    answer: 0,
    arts: ['pulled', 'broken', 'telescope'],
    caps: ['something pulls', 'broken star', 'shaky telescope'],
    why: [
      'Yes - a pull that goes around and around, always on time. Stars do not wobble for no reason. Something is out there, pulling. Planet hunters call it the wobble method.',
      'Stars are not machines that break like that. A circle this steady, this on-time, needs a cause - and the cause is a pull.',
      'A wobbly telescope would smear every star in the sky the same way - but only THIS star circles. The wobble belongs to the star.',
    ],
  },
  expert: {
    pre: 'No telescope ever saw the planet. Watch, then tell: how did you know it was there?', // shown before the watch/tap: a prediction only, never the result
    title: 'Here is the big one. No telescope ever saw the planet. So how did you know it was there?',
    choices: [
      'The star told on it - the wobble is the planet\'s pull, seen on the star.',
      'A lucky guess - some people just guess right.',
      'We could not know - invisible things stay secret forever.',
    ],
    answer: 0,
    arts: ['startells', 'guess', 'secret'],
    caps: ['the star told', 'lucky guess', 'stays secret'],
    why: [
      'Exactly - you never saw the planet. You saw what the planet DID. The pull is invisible, but its push-pull on the star is not. That is how Neptune was found, and how most far-away planets are found today.',
      'This was no guess - the circle repeats right on time, and only a steady pull does that. Guessing is not needed when the evidence keeps repeating.',
      'Invisible is not the same as unknowable. A hidden thing still touches what you CAN see. Watching carefully beats giving up.',
    ],
  },
  compare: {
    pre: 'Two stars, a light puller and a heavy one. Which star will circle wider?', // shown before the watch/tap: a prediction only, never the result
    title: 'One star wobbles big, one barely. Which has the heavier hidden planet?',
    choices: [
      'The big wobbler - a heavier planet pulls harder.',
      'The tiny wobbler - a heavy planet holds its star still.',
      'You cannot tell - wobble size says nothing.',
    ],
    answer: 0,
    arts: ['bigheavy', 'tinyheavy', 'canttell'],
    caps: ['big wobble, heavy', 'tiny wobble, heavy', 'cannot tell'],
    why: [
      'Right - same star, harder pull, wider swing. The wobble\'s SIZE tells you how heavy the hidden puller is. Big wobbles are easy. Small ones take patience.', // Gate 3 A (r7): raise beat 5
      'Pulling harder never means moving less. The heavy planet yanks its star around the widest circle of all.',
      'The wobble is the evidence - its size is exactly what tells light pullers from heavy ones.',
    ],
  },
  patience: {
    pre: 'How many marks will it take before the secret shows?', // shown before the watch/tap: a prediction only, never the result
    title: 'After 3 marks the sky looked ordinary. When did the secret show itself?',
    choices: [
      'Only after many patient marks - a whole circle of them, tick after tick.',
      'Right away, from the very first mark.',
      'Never - dots near a star prove nothing, even a hundred of them.',
    ],
    answer: 0,
    arts: ['manymarks', 'firstmark', 'neverdots'],
    caps: ['many marks', 'the first mark', 'never'],
    why: [
      'Yes - one mark is a dot. Three marks are dots. But twenty-four marks make a circle, and a circle is a puller. Planet hunters really do watch the same star for months and years.',
      'The first mark alone shows nothing - any star could sit there. The secret is in the pattern, and patterns need patience.',
      'Dots alone prove nothing, but a repeating circle of dots is evidence no accident can make. Patient watching turns dots into discoveries.',
    ],
  },
};

export const transfer = {
  pre: 'You cannot see the wind. How could you tell it is there?',
  title: 'You cannot see the wind. How do you know it is there?',
  choices: [
    'The flag tells you - the invisible wind shows itself on what it pushes.',
    'You cannot know - invisible means impossible to detect.',
    'The flag moves itself - cloth just dances sometimes.',
  ],
  answer: 0,
  arts: ['flag', 'cantknow', 'magic'],
  caps: ['the flag tells', 'cannot know', 'dances alone'],
  why: [
    'Exactly - the same trick twice. You cannot see the doer, but you can watch what it does: the flag is the star, the wind is the planet.',
    'Invisible things still push visible things. The flag IS the evidence - just like the wobbling star.',
    'Cloth never dances by itself. A push you can see means a pusher - even one you cannot see.',
  ],
};

export const teachback = {
  prompt: 'Say it to a friend: a planet is too far to see. How did you find it?',
  reveal: 'I never saw it. I watched its star, mark after mark, until the marks drew a steady circle. A steady circle needs a puller. Watching what it pulls finds it.',
};

export const STEP_COUNT = 7; // 0 cover ... 6 transfer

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
