// Journey state for The Black-Hole Observatory. A lesson is evidence of what
// a child tried, never a score. Self-paced: Next and Back are always
// available, and the honest unknowns stay visible.
export const questions = {
  pull: {
    title: 'Both balls started at the same height. Which lump pulled its ball down faster?',
    choices: ['The bigger lump.', 'The smaller lump.', 'They pulled the same.'],
    answer: 0,
    why: [
      'Yes. More mass means a stronger pull at the same distance. That is gravity\'s first rule.',
      'The small lump has less mass, so its pull is gentler. The big lump wins.',
      'Not this time. Same distance, different masses - the bigger mass pulls harder.',
    ],
  },
  swap: {
    title: 'The star was swapped for a black hole with the very same mass. What happened to the planet\'s path?',
    choices: ['Nothing changed. Same pull, same path.', 'The planet got sucked in.', 'The planet flew away.'],
    answer: 0,
    why: [
      'Exactly. The mass in the middle did not change, so the pull did not change. Black holes do not suck things in.',
      'Nothing got sucked in. The mass stayed the same, so the pull stayed the same - watch the path, it never moved.',
      'Flying away would need the pull to weaken. Same mass, same distance, same pull.',
    ],
  },
  squeeze: {
    title: 'We squeezed the lump smaller and smaller. The mass never changed. What DID change?',
    choices: ['How close a visitor can get to all of it.', 'How heavy it is.', 'How fast time moves.'],
    answer: 0,
    why: [
      'Right. A spread-out star stops you at its surface. Squeezed small, the same mass lets you come much, much closer - and close in, the pull is fiercer.',
      'The scale never moved. Same lumps of mass the whole time - that is the point of the experiment.',
      'Time is not our toy here. What changed is closeness: small things let you stand nearer to all their mass.',
    ],
  },
  horizon: {
    title: 'What is the event horizon?',
    choices: [
      'A boundary: inside it, escaping would take faster-than-light, so nothing gets out.',
      'A solid wall around the black hole.',
      'The black hole\'s surface, like the ground on Earth.',
    ],
    answer: 0,
    why: [
      'Yes. Escape gets harder as you approach, and at the boundary it would take faster-than-light speed. Even light stays in. It is a point of no return, not a thing.',
      'There is no wall and nothing to touch. It is a boundary in space - cross it and you cannot come back.',
      'A black hole has no surface to stand on. The horizon is just the closeness where escape becomes impossible.',
    ],
  },
  orbit: {
    title: 'A planet loops this black hole from far away, year after year. What will it keep doing?',
    choices: ['Circling safely, as long as it stays far.', 'Slowly spiralling into the black hole.', 'Getting pulled in all at once.'],
    answer: 0,
    why: [
      'Yes. From far away, a black hole\'s pull is just the pull of its mass - the same as any star\'s. Far-away orbits are safe orbits.',
      'Nothing drags it inward. Far away, the pull is ordinary gravity, and ordinary gravity keeps planets in loops.',
      'There is no sudden grab. Its path is set by the same pull that was there before - quiet and steady.',
    ],
  },
  evidence: {
    title: 'The star is looping around a spot where nothing shines. How do we know something heavy is there?',
    choices: [
      'The loop weighs it: the star\'s path needs a heavy partner, even an invisible one.',
      'Telescopes can see the black hole glowing.',
      'We guess - there is no way to tell.',
    ],
    answer: 0,
    why: [
      'Exactly. A loop needs something to pull on the star. From the loop\'s size and speed we can weigh the invisible partner. Real astronomers did this at the center of our galaxy - and won a Nobel Prize.',
      'Black holes give off no light of their own. We find them by what they do to things we can see.',
      'It is not a guess. The star\'s loop is evidence, and from it we can even work out the hidden mass.',
    ],
  },
};

export const transfer = {
  title: 'Far away, a planet circles a bright star. Tonight, astronomers announce the star has collapsed: same mass, squeezed into a black hole. What happens to the planet?',
  choices: [
    'It keeps circling, on the same path as before.',
    'It gets sucked straight into the black hole.',
    'It drifts away into empty space.',
  ],
  answer: 0,
  why: [
    'Yes. Same mass, same distance, same pull - the planet\'s path never felt the swap. Only getting close is dangerous, and this planet is far away.',
    'There is no sucking. The pull did not grow when the star shrank, because the mass did not change.',
    'The pull did not vanish - the mass is all still there, just squeezed. Same pull, same path.',
  ],
};

export const teachback = {
  prompt: 'Tell a friend in your own words: if black holes are invisible, how do astronomers know one is there?',
  reveal: 'One good way to say it: you watch the things you CAN see. A star looping around an empty spot must be pulled by something heavy - and the loop\'s size and speed even tell you how heavy. Black holes hide, but their pull cannot.',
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
