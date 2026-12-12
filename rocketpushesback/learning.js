// Lesson state for The Rocket That Pushes Back. A lesson is evidence of
// what a child tried, never a score. Self-paced: Next and Back are always
// available, and the honest limits stay visible.
export const questions = {
  balloon: {
    title: 'The balloon was blown up and let go. Air rushed out of the neck. Which way did the balloon fly?',
    choices: [
      'The opposite way from the escaping air.',
      'The same way as the escaping air.',
      'Straight up, because air is lighter than the room.',
    ],
    arts: ['balloonOpp', 'balloonSame', 'balloonUp'],
    caps: ['opposite way', 'same way', 'straight up'],
    answer: 0,
    why: [
      'Yes, air out one way, balloon the other way. The leaving air and the balloon pushed each other apart.',
      'Watch the scene again: the air pours out of the neck, and the balloon shoots the opposite way. Never the same way.',
      'This has nothing to do with floating. Even a heavy balloon does it, the push-pair does the flying.',
    ],
  },
  throws: {
    title: 'Watch the pellet rocket. What does a real rocket throw to make itself go?',
    choices: [
      'Ropes of flame that grab the sky.',
      'Its own hot gas, thrown backward very fast.',
      'Nothing, fire just makes it lighter.',
    ],
    arts: ['rocketRopes', 'rocketGas', 'rocketLight'],
    caps: ['flame ropes', 'its hot gas', 'gets lighter'],
    answer: 1,
    why: [
      'The flame grabs nothing, there is nothing out there to grab. It is gas, being thrown. The throw is what counts.',
      'Right, a rocket burns fuel into hot gas and throws that gas backward, very fast. The flame you see is the thrown gas.',
      'Burning does not make things float away. The gas has to go somewhere, and it goes backward, fast. That throw is the engine.',
    ],
  },
  against: {
    title: 'Here is the big one. Out in empty space, with nothing around at all, what does the rocket push against?',
    choices: [
      'The air behind it, like a swimmer pushes water.',
      'It cannot push at all, rockets stop in space.',
      'Its own exhaust, the gas it throws away.',
    ],
    arts: ['pushAir', 'rocketStops', 'pushExhaust'],
    caps: ['the air', 'nothing at all', 'its own gas'],
    answer: 2,
    why: [
      'That is the swimmer\'s way, and rockets are not swimmers. Watch the space scene: there is no water, no air, and it still speeds up. The gas it carries is the thing it pushes on.',
      'Rockets are the only engines that work in empty space, because they bring the thing they push on with them.',
      'Exactly, the rocket pushes against its own exhaust, and the exhaust pushes back. The pair is all inside the story: rocket and gas. Nothing outside is needed.',
    ],
  },
  pair: {
    title: 'When the rocket shoves the gas backward, what does the gas do to the rocket?',
    choices: [
      'Shoves it forward, every push has a push-back.',
      'Nothing, gas is too light to push anything.',
      'Slows it down, throwing things always costs speed.',
    ],
    arts: ['pairFwd', 'pairNone', 'pairSlow'],
    caps: ['pushes it forward', 'does nothing', 'slows it down'],
    answer: 0,
    why: [
      'Yes, every push has a push-back, on two different things. NASA says it in one line: for every action there is an equal and opposite reaction.',
      'Light things push too, and the rocket throws so much gas, so fast. Watch the tally: the momentum the gas takes backward exactly matches what the rocket gains forward.',
      'Throwing costs the rocket its gas, not its speed. The push-back adds speed, watch the speed number climb with every puff.',
    ],
  },
  coast: {
    title: 'The tank is empty and the engine is off. Out in space, what does the rocket do now?',
    choices: [
      'Falls back to where it started.',
      'Keeps its speed forever, space has no brakes.',
      'Slows to a stop, like a bike when you stop pedalling.',
    ],
    arts: ['coastBack', 'coastOn', 'coastStop'],
    caps: ['falls back', 'keeps going', 'slows and stops'],
    answer: 1,
    why: [
      'Nothing pulls it back out there (we left gravity out of this toy on purpose). Coasting is free, and it never ends.',
      'Right, with no pushes left and no air to rub against, the rocket just keeps its speed. A bike stops because the ground and air rub it; space rubs nothing.',
      'A bike stops because of rubbing, ground, air, brakes. Space has none of those. No new push means no change, the speed just stays.',
    ],
  },
  harder: {
    title: 'Two rockets race. One throws its gas harder. The other just carries more gas. What do you see?',
    choices: [
      'Only the harder-throwing one speeds up.',
      'Neither, only the rocket\'s size matters.',
      'Both go faster, throwing harder and throwing more both add push.',
    ],
    arts: ['onlyOne', 'neitherMoves', 'bothFaster'],
    caps: ['only one', 'neither one', 'both speed up'],
    answer: 2,
    why: [
      'Carrying more gas works too, every extra pellet is one more push-back. Watch the tallies: both rockets end faster.',
      'Size matters, but it is not the only thing: the same pushes move a lighter rocket more. The throws are the engine.',
      'Yes, both work! Every pellet adds its own push-back, so more pellets means more pushes. And a faster throw means each push is stronger. Real rockets chase both.',
    ],
  },
};

export const transfer = {
  title: 'A skater stands still on smooth ice and throws a heavy ball forward, as hard as she can. What happens to her?',
  choices: [
    'She stays still, ice is slippery, so pushes slide off.',
    'She slides forward, following the ball.',
    'She slides backward, the ball\'s push has a push-back.',
  ],
  arts: ['skateStill', 'skateFwd', 'skateBack'],
  caps: ['stays still', 'slides forward', 'slides back'],
  answer: 2,
  why: [
    'Slippery ice is exactly why you can see the push-back, nothing rubs it away. She slides, and she keeps sliding.',
    'Following the ball would mean the push-back vanished. Pushes always come in pairs, she goes the other way.',
    'Exactly, she and the ball are a push-pair, just like the rocket and its gas. Ball forward, skater backward. Same rule, same push-back, on the ice or in space.',
  ],
};

export const teachback = {
  ask: 'Say it to a friend in your own words: how does a rocket move in space, with nothing to push against?',
  reveal: 'One good way to say it: the rocket carries the thing it pushes on. It throws its own gas backward, and the gas pushes it forward, every push has a push-back. That is why rockets work in empty space where nothing else does.',
};

export const STEP_COUNT = 8; // 0 cover to 7 transfer

export function createLesson() {
  return { step: 0, answers: {}, feedbackFor: null, transferChoice: null, transferFeedback: false, taughtBack: false, acted: {} };
}

export function reduceLesson(s, a) {
  const n = { ...s, answers: { ...s.answers }, acted: { ...s.acted } };
  switch (a.type) {
    case 'reset': return createLesson();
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
    case 'teachback': n.taughtBack = s.taughtBack === 'ask' ? 'reveal' : 'ask'; return n;
    default: return s;
  }
}
