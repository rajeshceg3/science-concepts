// Journey state for The Moon's Two Views. A lesson is evidence of what a
// child tried, never a score. Self-paced: Next and Back are always
// available, and the honest limits stay visible.
export const questions = {
  sameface: {
    title: 'Watch the Moon go once around Earth. The painted crater never leaves the middle of the face we see. What does that tell us?',
    choices: [
      'We always see the same side of the Moon.',
      'The Moon has no far side at all.',
      'The crater follows us around the Earth.',
    ],
    answer: 0,
    why: [
      'Yes - night after night, year after year, it is always the same face. People drew that same face thousands of years ago.',
      'There IS a far side - a whole other half. We just never get to see it from Earth. Watch the space view: the Moon is a full ball.',
      'The crater is painted on the Moon and stays put. The question is why that painted face always points at us.',
    ],
  },
  spin: {
    title: 'Here is the trick question: while the Moon travels around Earth, is it spinning, or holding still?',
    choices: [
      'It spins - one full turn per trip.',
      'It never spins at all.',
      'It spins as fast as it can.',
    ],
    answer: 0,
    why: [
      'It spins - exactly one full turn per trip around Earth. Watch the arrow on the Moon: one turn, one trip.',
      'It LOOKS like it never spins, because we never see it turn. But from space the Moon makes one full turn each trip.',
      'Not fast - exactly one turn per trip. That perfect match is the whole secret of the two views.',
    ],
  },
  nospin: {
    title: 'Now the pretend Moon: same trip, but it NEVER spins. Watch where the crater points. What would we see from Earth over one month?',
    choices: [
      'Every side of the Moon, one after another.',
      'The same face, just like always.',
      'Nothing - the Moon would go dark.',
    ],
    answer: 0,
    why: [
      'Right - a Moon that never spins shows us ALL its sides, one after another. So the real Moon must spin to hide one.',
      'That is the surprise! No spin means the crater sweeps past our view as the Moon travels - we would see everything.',
      'Sunlight has nothing to do with spinning. The Moon stays lit the same way - we would just see every side of it.',
    ],
  },
  match: {
    title: 'So why does the REAL Moon always show us the same face?',
    choices: [
      'Its spin matches its trip exactly - one turn per trip.',
      'Earth holds the near side with a magnet.',
      'The far side is too heavy to turn toward us.',
    ],
    answer: 0,
    why: [
      'Exactly - spin and trip take the same time, so the near face stays aimed at us forever. The two views are one perfect match.',
      'No magnets needed. The Moon simply spins once per trip - the timing does all the work.',
      'The far side is not heavier. The Moon spins freely - once per trip - and that perfect match hides the far side.',
    ],
  },
  darkside: {
    title: 'A song calls the far side "the dark side of the Moon". Watch where the sunlight falls. Is the far side always dark?',
    choices: [
      'No - it gets just as much sun as the side we see.',
      'Yes - the Sun never reaches it.',
      'Yes - it sits in shadow forever.',
    ],
    answer: 0,
    why: [
      'Right - the far side is dark for two weeks, then lit for two weeks. Just like the near side! "Far side" is the honest name.',
      'Watch the sunlit half travel around the Moon. The far side gets its own two weeks of full sunshine every month.',
      'Nothing on the Moon sits in shadow forever. Every part of the Moon gets day and night, two weeks each.',
    ],
  },
  phases: {
    title: 'One more view-puzzle: why does the Moon seem to change shape - crescent, half, full?',
    choices: [
      'We see different slices of its sunlit half as it travels.',
      'Earth\'s shadow covers different parts each night.',
      'Clouds in space shade it.',
    ],
    answer: 0,
    why: [
      'Yes - the Sun always lights exactly half the Moon. As the Moon travels, we see different slices of that lit half. The shape never really changes - our view does.',
      'Earth\'s shadow on the Moon is an eclipse - rare, and over in hours. The monthly shapes are just our changing view of the sunlit half.',
      'There are no space clouds. It is all about which slice of the lit half we can see from here.',
    ],
  },
};

export const transfer = {
  title: 'A pen pal on the other side of the world writes: "Lucky you - you can see the Moon! Here in my country we only ever see the Moon\'s far side." Can that be true?',
  choices: [
    'No - everyone on Earth sees the same near face.',
    'Yes - each country gets its own side.',
    'Yes - but only on full-moon nights.',
  ],
  answer: 0,
  why: [
    'Exactly - the near face points at ALL of Earth at once. Your pen pal sees the very same face you do. Nobody on Earth gets the far side.',
    'The Moon\'s near face points at the whole Earth - north, south, everywhere. One planet, one view.',
    'Full moon or new moon, the face toward us is always the same one - everywhere on Earth.',
  ],
};

export const teachback = {
  prompt: 'Tell a friend in your own words: the Moon spins - so why do we never see it turn?',
  reveal: 'One good way to say it: the Moon turns once per trip - in the exact same time the trip takes. So its face stays aimed at us the whole way around, like a dancer who turns but always faces you.',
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
