// Journey state for The Rocket That Pushes Back. A lesson is evidence of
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
    answer: 0,
    why: [
      'Yes - air out one way, balloon the other way. The leaving air and the balloon pushed each other apart.',
      'Watch the scene again: the air pours out of the neck, and the balloon shoots the opposite way. Never the same way.',
      'This has nothing to do with floating. Even a heavy balloon does it - the push-pair does the flying.',
    ],
  },
  throws: {
    title: 'Watch the pellet rocket. What does a real rocket throw to make itself go?',
    choices: [
      'Its own hot gas, thrown backward very fast.',
      'Nothing - fire just makes it lighter.',
      'Ropes of flame that grab the sky.',
    ],
    answer: 0,
    why: [
      'Right - a rocket burns fuel into hot gas and throws that gas backward, very fast. The flame you see IS the thrown gas.',
      'Burning does not make things float away. The gas has to GO somewhere - and it goes backward, fast. That throw is the engine.',
      'The flame grabs nothing - there is nothing out there to grab. It is gas, being thrown. The throw is what counts.',
    ],
  },
  against: {
    title: 'Here is the big one. Out in empty space, with nothing around at all, what does the rocket push against?',
    choices: [
      'Its own exhaust - the gas it throws away.',
      'The air behind it, like a swimmer pushes water.',
      'It cannot push at all - rockets stop in space.',
    ],
    answer: 0,
    why: [
      'Exactly - the rocket pushes against its own exhaust, and the exhaust pushes back. The pair is all inside the story: rocket and gas. Nothing outside is needed.',
      'That is the swimmer\'s way - and rockets are NOT swimmers. Watch the space scene: there is no water, no air, and it still speeds up. The gas it carries is the thing it pushes on.',
      'Rockets are the ONLY engines that work in empty space - because they bring the thing they push on with them.',
    ],
  },
  pair: {
    title: 'When the rocket shoves the gas backward, what does the gas do to the rocket?',
    choices: [
      'Shoves it forward - every push has a push-back.',
      'Nothing - gas is too light to push anything.',
      'Slows it down - throwing things always costs speed.',
    ],
    answer: 0,
    why: [
      'Yes - every push has a push-back, on two different things. NASA says it in one line: for every action there is an equal and opposite reaction.',
      'Light things push too - and the rocket throws SO much gas, SO fast. Watch the tally: the momentum the gas takes backward exactly matches what the rocket gains forward.',
      'Throwing costs the rocket its gas, not its speed. The push-back ADDS speed - watch the speed number climb with every puff.',
    ],
  },
  coast: {
    title: 'The tank is empty and the engine is off. Out in space, what does the rocket do now?',
    choices: [
      'Keeps its speed forever - space has no brakes.',
      'Slows to a stop, like a bike when you stop pedalling.',
      'Falls back to where it started.',
    ],
    answer: 0,
    why: [
      'Right - with no pushes left and no air to rub against, the rocket just keeps its speed. A bike stops because the ground and air rub it; space rubs nothing.',
      'A bike stops because of rubbing - ground, air, brakes. Space has none of those. No new push means no CHANGE - the speed just stays.',
      'Nothing pulls it back out there (we left gravity out of this toy on purpose). Coasting is free, and it never ends.',
    ],
  },
  harder: {
    title: 'Two rockets race. One throws its gas HARDER. The other just carries MORE gas. What do you see?',
    choices: [
      'Both go faster - throwing harder and throwing more both add push.',
      'Only the harder-throwing one speeds up.',
      'Neither - only the rocket\'s size matters.',
    ],
    answer: 0,
    why: [
      'Yes - both work! Every pellet adds its own push-back, so more pellets means more pushes. And a faster throw means each push is stronger. Real rockets chase both.',
      'Carrying more gas works too - every extra pellet is one more push-back. Watch the tallies: both rockets end faster.',
      'Size matters, but it is not the only thing: the same pushes move a lighter rocket more. The throws are the engine.',
    ],
  },
};

export const transfer = {
  title: 'A skater stands still on smooth ice and throws a heavy ball forward, as hard as she can. What happens to her?',
  choices: [
    'She slides backward - the ball\'s push has a push-back.',
    'She stays still - ice is slippery, so pushes slide off.',
    'She slides forward, following the ball.',
  ],
  answer: 0,
  why: [
    'Exactly - she and the ball are a push-pair, just like the rocket and its gas. Ball forward, skater backward. Same rule, same push-back - on the ice or in space.',
    'Slippery ice is exactly why you can SEE the push-back - nothing rubs it away. She slides, and she keeps sliding.',
    'Following the ball would mean the push-back vanished. Pushes always come in pairs - she goes the other way.',
  ],
};

export const teachback = {
  prompt: 'Tell a friend in your own words: a rocket has nothing to push against in space - so how does it move?',
  reveal: 'One good way to say it: the rocket carries the thing it pushes on. It throws its own gas backward, and the gas pushes it forward - every push has a push-back. That is why rockets work in empty space where nothing else does.',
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
