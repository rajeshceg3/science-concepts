// Journey state for The Black-Hole Observatory. A lesson is evidence of what
// a child tried, never a score. Self-paced: Next and Back are always
// available, and the honest unknowns stay visible.
export const questions = {
  pull: {
    arts: ['bigpull', 'smallpull', 'samepull'],
    caps: ['bigger lump', 'smaller lump', 'the same'],
    title: 'Both balls started at the same height. Which lump pulled its ball down faster?',
    choices: ['The bigger lump.', 'The smaller lump.', 'They pulled the same.'],
    answer: 0,
    why: [
      'Yes. More mass means a stronger pull at the same distance.',
      'The small lump has less mass, so its pull is gentler. The big lump wins.',
      'Not this time. The distance was the same and the masses were different. The bigger mass pulls harder.',
    ],
  },
  swap: {
    arts: ['samepath', 'suckedin', 'flewaway'],
    caps: ['same path', 'sucked in', 'flew away'],
    title: 'The star was swapped for a black hole with exactly the same mass. What happened to the planet\'s path?',
    choices: ['Nothing changed. Same pull, same path.', 'The planet got sucked in.', 'The planet flew away.'],
    answer: 0,
    why: [
      'Yes. The star and the black hole have the same mass, so the pull did not change. A black hole does not suck things in from far away.',
      'Nothing got sucked in. The mass stayed the same, so the pull stayed the same. The path never moved.',
      'Flying away would need the pull to get weaker. The mass and the distance stayed the same, so the pull did too.',
    ],
  },
  squeeze: {
    arts: ['closer', 'heavier', 'timefast'],
    caps: ['get closer', 'heavier', 'time speeds up'],
    title: 'We squeezed the lump smaller and smaller. The mass never changed. What did change?',
    choices: ['How close a visitor can get to all of it.', 'How heavy it is.', 'How fast time moves.'],
    answer: 0,
    why: [
      'Right. A spread-out star stops you at its surface. The same mass squeezed small lets you come much closer, where the pull is fiercer.',
      'The mass never moved. It was the same amount the whole time.',
      'Time is not part of this model. What changed is closeness: a small lump lets you stand nearer to all of its mass.',
    ],
  },
  horizon: {
    arts: ['noescape', 'wall', 'surface'],
    caps: ['nothing gets out', 'a solid wall', 'a surface'],
    title: 'At that closeness, escape would need faster than light. What does that mean for anything inside?',
    choices: [
      'Nothing gets out, not even light.',
      'A solid wall stops it.',
      'It lands on the black hole\'s surface.',
    ],
    answer: 0,
    why: [
      'Yes. There, escape speed reaches the speed of light, and nothing is faster, so nothing inside can leave. This boundary is the event horizon.',
      'There is no wall and nothing to touch. The event horizon is a place in space, and once you cross it you cannot come back.',
      'A black hole has no surface to stand on. The event horizon is only the closeness where escape becomes impossible.',
    ],
  },
  orbit: {
    arts: ['circling', 'spiral', 'grabbed'],
    caps: ['keeps circling', 'spirals in', 'pulled in at once'],
    title: 'A planet loops this black hole from far away, year after year. What will it keep doing?',
    choices: ['Circling safely, as long as it stays far.', 'Slowly spiralling into the black hole.', 'Getting pulled in all at once.'],
    answer: 0,
    why: [
      'Yes. This planet orbits the black hole from far away, and from there it pulls just like any star of the same mass. Far orbits stay safe.',
      'Nothing drags it inward. Far away the pull is ordinary gravity, and ordinary gravity keeps planets looping.',
      'There is no sudden grab. The path comes from the same pull as before, quiet and steady.',
    ],
  },
  evidence: {
    arts: ['loopweighs', 'glowing', 'guess'],
    caps: ['the loop weighs it', 'seen glowing', 'just a guess'],
    title: 'The star is looping around a spot where nothing shines. How do we know something heavy is there?',
    choices: [
      'The loop weighs it: a heavy partner is there.',
      'Telescopes can see the black hole glowing.',
      'We guess. There is no way to tell.',
    ],
    answer: 0,
    why: [
      'Exactly. Black holes give off no light, so astronomers watch what they do to stars they can see. This loop\'s size and speed weigh the hidden mass.',
      'Black holes give off no light of their own. We find them by what they do to things we can see.',
      'It is not a guess. The loop is evidence, and from it we can work out the hidden mass.',
    ],
  },
};

export const transfer = {
  arts: ['keepcircling', 'suckedstraight', 'driftsaway'],
  caps: ['keeps circling', 'sucked straight in', 'drifts away'],
  title: 'Far away, a planet circles a bright star. Tonight, astronomers announce the star has collapsed: same mass, squeezed into a black hole. What happens to the planet?',
  choices: [
    'It keeps circling as before.',
    'It gets sucked straight in.',
    'It drifts away.',
  ],
  answer: 0,
  why: [
    'Yes. Same mass, same distance, same pull, so the planet\'s path never changed. Only getting close is dangerous, and this planet is far away.',
    'There is no sucking. The pull did not grow when the star shrank, because the mass did not change.',
    'The pull did not vanish. All the mass is still there, only squeezed. Same pull, same path.',
  ],
};

export const teachback = {
  ask: 'Tell a friend in your own words: if black holes are invisible, how do astronomers know one is there?',
  reveal: 'Astronomers watch what they can see. A star looping around an empty spot must be pulled by something heavy, and the size and speed of the loop show how heavy. Black holes hide, but their pull does not.',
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
