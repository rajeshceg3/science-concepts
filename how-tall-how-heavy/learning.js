// Copy for How Tall, How Heavy. Why first: every beat starts with a question about
// something on the bench, and the reason arrives only after the child has answered.

export const beats = [
  {
    id: 'look',
    scene: 'towers-far',
    title: 'Which tower is taller?',
    copy: 'Two towers stand on the bench. Tap the taller one.',
    choices: ['The left tower.', 'The right tower.'],
    answer: 0,
    why: [
      'Six blocks against four. Your eyes did that without counting.',
      'Look again: the left stack is six blocks and the right is four.',
    ],
  },
  {
    id: 'close',
    scene: 'towers-near',
    title: 'Now which one is taller?',
    copy: 'Both stacks have five blocks. One block is a little taller than the other.',
    choices: ['The left tower.', 'The right tower.', 'I cannot tell by looking.'],
    answer: 2,
    why: [
      'Almost the same, so looking is not enough here.',
      'Almost the same, so looking is not enough here.',
      'Right. Close ones need a way that does not depend on your eyes.',
    ],
  },
  {
    id: 'clips',
    scene: 'pencil-clips',
    title: 'How long is this pencil?',
    copy: 'Lay the paperclips along the pencil, end to end, and count them.',
    act: 'Lay the paperclips',
    choices: ['About six paperclips.', 'About two paperclips.', 'About twelve paperclips.'],
    answer: 0,
    why: [
      'Six clips, end to end. Counting equal steps is measuring.',
      'Two clips is far too few. Lay them end to end and count.',
      'Twelve would be twice as many. The pencil is six clips long.',
    ],
  },
  {
    id: 'table',
    scene: 'table-two-ways',
    title: 'The same table, two answers',
    copy: 'One child measures the table with hand spans. Another measures it with paperclips.',
    choices: ['The table changed size.', 'The steps are different sizes.', 'One of them counted wrong.'],
    answer: 1,
    why: [
      'The table did not move. Only the steps changed.',
      'Yes. Four spans and twelve clips are both right. The steps are different sizes.',
      'Both counted correctly. Their steps were different sizes.',
    ],
  },
  {
    id: 'zero',
    scene: 'ruler-middle',
    title: 'Where should the ruler start?',
    copy: 'This ruler starts at the middle of the pencil, so it reads four.',
    choices: ['At the middle is fine.', 'At the end of the pencil.', 'Anywhere is fine.'],
    answer: 1,
    why: [
      'Four counts the gap from the middle, not the whole pencil.',
      'Yes. Start at the zero end, or the number counts a gap.',
      'Anywhere gives a new number every time. Start at the zero end.',
    ],
  },
  {
    id: 'weigh',
    scene: 'balance',
    title: 'Which one is heavier?',
    copy: 'A big ball and a small ball. Put them on the balance and watch.',
    act: 'Put them on the balance',
    choices: ['The big ball.', 'The small ball.', 'They weigh the same.'],
    answer: 1,
    why: [
      'The big ball is bigger, but its pan went up. Size is not weight.',
      'The small ball pulls its pan down. Big is not the same as heavy.',
      'One pan went down and one went up, so they are not equal.',
    ],
  },
  {
    id: 'rule',
    scene: 'bench-close',
    title: 'So what does a number need?',
    copy: 'You compared, you counted steps, you started at zero, and you weighed.',
    choices: ['A unit, like centimetres.', 'A colour.', 'Nothing else.'],
    answer: 0,
    why: [
      'Yes. Six paperclips, nine centimetres. The unit is half the answer.',
      'Colour does not say how much. A unit does.',
      'On its own a number says nothing. Six of what?',
    ],
  },
];
