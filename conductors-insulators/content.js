export const questions = {
  key: {
    title: 'The bulb lit when the key filled the gap. What did the key do?',
    choices: ['It let electricity pass through.', 'It made new electricity.', 'It heated the wire so the bulb glowed more.'],
    answer: 0,
    why: [
      'Yes. A conductor lets electricity pass.',
      'The battery pushes. The key gives it a path.',
      'Heat is not it. The key let electricity pass.',
    ],
  },
  wood: {
    title: 'The bulb stayed dark. What does that say about wood?',
    choices: ['Wood blocks electricity.', 'Wood is lighter than metal.', 'The battery got weaker.'],
    answer: 0,
    why: [
      'Yes. Wood blocks it, so wood is an insulator.',
      'Weight is not it. Only the spoon changed.',
      'The battery is the same. Only the spoon changed.',
    ],
  },
  sort: {
    title: 'Which two things lit the bulb?',
    choices: ['Coin and paperclip, both metal.', 'Eraser and comb, both soft.', 'Coin and eraser, both flat.'],
    answer: 0,
    why: [
      'Yes. Metal is a conductor, so those two lit it.',
      'No. The eraser and the plastic blocked it.',
      'Shape is not it. Metal lit the bulb.',
    ],
  },
  switch: {
    title: 'When the switch is on, what is the metal strip doing?',
    choices: ['It closes the gap.', 'Making new electricity.', 'Heating the bulb so it lights.'],
    answer: 0,
    why: [
      'Yes. The strip is a conductor across the gap.',
      'The battery makes the push, not the strip.',
      'The strip fills the gap. It does not heat.',
    ],
  },
  coat: {
    title: 'Why is the outside of a cable made of plastic?',
    choices: ['Plastic is an insulator.', 'Plastic carries electricity faster.', 'Plastic stops the cable bending too far.'],
    answer: 0,
    why: [
      'Yes. The plastic coat is an insulator.',
      'Plastic does not carry electricity at all.',
      'Bending is not it. Plastic is an insulator.',
    ],
  },
  water: {
    title: 'Wet skin carries a little salt. Why must hands be dry near a plug or socket?',
    choices: ['Salty water on skin can let electricity pass through you.', 'Water makes plugs slippery, so they fall out.', 'Wet hands make the socket hot.'],
    answer: 0,
    why: [
      'Yes. Salty water is a conductor.',
      'Slippery is not the danger. Salty water is.',
      'Sockets stay cool. Salty water conducts.',
    ],
  },
};

export const transfer = {
  title: 'A toy lantern will not light. Inside, a square of dry cardboard has slipped between the battery and the metal contact. What is wrong?',
  choices: [
    'Cardboard is an insulator, so it blocks the loop.',
    'The battery is too strong.',
    'The bulb is too bright.',
  ],
  answer: 0,
  why: [
    'Yes. Cardboard is an insulator, so it blocks the loop.',
    'A strong battery would not stop it. Cardboard blocks the loop.',
    'Brightness is not it. Cardboard blocks the loop.',
  ],
};

export const teachback = {
  prompt: '',
  reveal: 'A conductor lets electricity pass. The key, the coin and the paperclip are conductors. An insulator blocks it. The spoon, the eraser and the comb are insulators.',
};

export const STEP_COUNT = 8;
