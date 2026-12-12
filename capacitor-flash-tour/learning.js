// Journey content for the Capacitor Lab. Ages 7 to 8. Each step is one
// question the last answer raised. The learner guesses first, then watches.
// why[] lines up with choices[]: why[answer] teaches with an analogy and its
// limit, every wrong why repairs that exact idea and points at the scene.
export const steps = [
  {
    id: 'need',
    yes: 'Yes! Saving up is the trick. Let us watch it work.',
    q: 'A camera flash goes dark, then BOOM, bright. But its battery is slow, like a thin garden hose. What could turn a slow trickle into one big gush?',
    choices: [
      'A bigger lightbulb inside the flash.',
      'A tank that saves up, then empties fast.',
      'A much longer wire running from the battery.'
    ],
    answer: 1,
    why: [
      'A bigger bulb needs an even bigger gush, so it makes the problem harder. Look at the thin wire: it cannot gush by itself.',
      'Think of a water tank under a thin hose: the trickle fills it slowly, then you open the tap and it gushes. The tank is the saver. A tank holds water, though, and ours holds electricity.',
      'A longer wire only makes the trickle slower. Watch the hose: its length never makes it gush.'
    ],
    watchTitle: 'Fill the capacitor with the thin wire',
    note: 'Tap the button. Watch the thin wire fill the capacitor, plate by plate.',
    act: 'Fill them up',
    cheer: 'Yes! A saver that fills slowly and empties fast.',
    analogy: 'The water tank is the saver, the thin hose is the battery.',
    limit: 'A tank holds water. Ours holds electricity.',
    bridge: 'Next: does it fill at the same speed all the way up?'
  },
  {
    id: 'slows',
    yes: 'Yes! Let us watch the flow.',
    q: 'Our tank is filling from the thin hose. Do you think it fills at the same speed all the way to the top?',
    choices: [
      'Yes, it fills at the same speed.',
      'No, it slows down as it gets fuller.',
      'No, it speeds up when it nears the top.'
    ],
    answer: 1,
    why: [
      'The same speed would only be true if nothing pushed back. Watch the arrow on the wire: it gets thinner as the plates fill.',
      'Think of a tank filling from a hose: the higher the water, the harder it pushes back, so the flow slows. A capacitor slows too, but its push back comes from crowded bits, not from weight.',
      'Speeding up would need the tank to pull water in. Watch again: the arrow gets thinner, not thicker.'
    ],
    watchTitle: 'Watch the arrow in the hose',
    note: 'Tap the button and watch how thick the flow arrow stays as the plates fill.',
    act: 'Fill and watch the flow',
    cheer: 'Spot on! Fuller means slower.',
    analogy: 'Rising water pushes back against the hose, so the flow slows.',
    limit: 'In a capacitor the push back comes from crowded bits, not from weight.',
    bridge: 'Next: what does the capacitor hold?'
  },
  {
    id: 'plates',
    yes: 'Yes! Let us watch the bits.',
    q: 'A capacitor is two metal plates with a small gap. The battery moves tiny bits of electricity from one plate to the other. Can the bits jump across the gap?',
    choices: [
      'Yes, they flow straight across.',
      'No, they pile up on their plate.',
      'No, they vanish into the metal plate.'
    ],
    answer: 1,
    why: [
      'If they crossed, the plates would stay empty, like a tank with a hole. Watch the plates: the bits stay on their own side.',
      'Think of kids at a shut door: they bunch up and cannot pass. The bits are the kids and the gap is the door. Kids can walk away, though, and these bits just stay put.',
      'Nothing vanishes. Watch the plate: every bit stays, and the pile grows.'
    ],
    watchTitle: 'Look at the two plates',
    note: 'Tap the button. The battery moves bits from one plate to the other, so the plates hold opposite bits. This is a simple picture.',
    act: 'Charge the plates',
    cheer: 'You got it! The bits pile up and wait.',
    analogy: 'The kids at the shut door are the bits, the gap is the door.',
    limit: 'Kids can leave. The bits cannot.',
    bridge: 'Next question: why does the last bit go in so slowly?'
  },
  {
    id: 'crowd',
    yes: 'Yes! Let us watch the crowd.',
    q: 'The plate is getting crowded with bits. Why do you think the last bit is the hardest one to push in?',
    choices: [
      'The plate gets tired of new bits.',
      'The bits already there push it back.',
      'The battery slowly runs out of its push.'
    ],
    answer: 1,
    why: [
      'Plates never get tired. Watch the small arrows: the old bits push back on the new one.',
      'Think of a crowded bus: the last passenger has to squeeze past everyone already inside. The bits on the plate are the passengers. Bits push with electric force, not with elbows.',
      'The battery keeps pushing just as hard. What changed is the crowd, so look at the arrows from the old bits.'
    ],
    watchTitle: 'Push one more bit in',
    note: 'Tap the button. The crowd is already big. Watch the arrows and how slowly the plate fills.',
    act: 'Push more bits in',
    cheer: 'Nice thinking! The crowd pushes back.',
    analogy: 'The bus passengers are the bits already on the plate.',
    limit: 'Bits push by electric force, not by elbows.',
    bridge: 'Next question: how can we make room for more bits?'
  },
  {
    id: 'size',
    yes: 'Yes! Let us watch it grow.',
    q: 'We want to save more push for a bigger flash. What could we do to the plates so they hold more?',
    choices: [
      'Paint the plates a bright colour.',
      'Make the plates much bigger.',
      'Move the plates far apart.'
    ],
    answer: 1,
    why: [
      'Paint changes how the plates look, not how many bits fit. Watch the gauge: only size moves it.',
      'Think of a wider tank: more floor, so it holds more water. Bigger plates are the wider floor, with room for more bits. Plates keep bits on their surface, not in a volume, so this is only a picture.',
      'Far apart plates hold less, not more. Watch the gauge: it grew when the plates grew.'
    ],
    watchTitle: 'Make the plates bigger',
    note: 'Tap the button. Watch the plates grow, and the gauge with them.',
    act: 'Make them bigger',
    cheer: 'Right! Bigger plates, bigger saver.',
    analogy: 'A wider tank holds more water at the same height.',
    limit: 'Plates hold bits on their surface, not in a volume.',
    bridge: 'Next question: our saver is full. What happens to a light when we open the tap?'
  },
  {
    id: 'release',
    yes: 'Yes! Let us watch the light.',
    q: 'Our capacitor is full. When we open the tap, how do you think the light behaves?',
    choices: [
      'Dim at first, then it gets brighter.',
      'Very bright at once, then it fades.',
      'It stays the same until it stops.'
    ],
    answer: 1,
    why: [
      'Getting brighter would need more saved push as time goes on, but the tank only gets emptier. Watch: the very first moment is the brightest.',
      'Think of a full bath with the plug pulled: the gush is strongest first, then it trickles. The light is the gush. A bath empties by gravity, while the bits are pushed out by each other.',
      'A steady light needs a steady supply, and ours only has what it saved. Watch the light fade as the tank empties.'
    ],
    watchTitle: 'Open the tap',
    note: 'Tap the button and watch the light, from the first moment to the last.',
    act: 'Open the tap',
    cheer: 'Yes! The biggest gush comes first.',
    analogy: 'The bath plug is the tap, the gush is the light.',
    limit: 'A bath empties by gravity. The bits push each other out.',
    bridge: 'Next: the battery saves push too. Which saves best for a flash?'
  },
  {
    id: 'contrast',
    yes: 'Yes! Let us watch both.',
    q: 'Our battery was the hose, but it saves push too, like a giant tank with a tiny tap. A capacitor is a small tank with a big tap. Which is best for a camera flash?',
    choices: [
      'The battery, because it is much bigger.',
      'The capacitor, since it empties fast.',
      'Both work just the same for a flash.'
    ],
    answer: 1,
    why: [
      'Bigger holds more, but it empties slowly. A flash needs its whole gush in one blink. Watch the battery light: it stays steady and mild.',
      'Think of a bucket and a swimming pool: the bucket tips out in a second, the pool drains for hours. The capacitor is the bucket. A battery is built differently inside, and we only compare how fast they empty.',
      'They are not the same. Watch both lights: one is mild and long, the other is bright and short.'
    ],
    watchTitle: 'Switch both lights on',
    note: 'Tap the button. The battery light is the high one, the capacitor light is the low one.',
    act: 'Switch both on',
    cheer: 'Great! Slow and long, or fast and bright.',
    analogy: 'The bucket tips out fast, the pool drains for hours.',
    limit: 'A battery is built differently inside. We only compare how fast they empty.',
    bridge: 'Last: can you use it on your own?'
  },
  {
    id: 'car',
    yes: 'Yes! Let us try it.',
    q: 'A toy car has a tiny, slow battery but needs a quick strong kick to jump a gap. What should we add?',
    choices: [
      'A second tiny battery next to the first.',
      'A capacitor, to save up and then kick.',
      'A heavier car with bigger wheels.'
    ],
    answer: 1,
    why: [
      'Two slow hoses are still slow. The car needs a gush, and saving up is what makes one.',
      'Think of a slingshot: pull back slowly, then let go for one fast kick. The capacitor is the pulled band and the car is the stone. A band stores stretch, though, and a capacitor stores electricity.',
      'A heavier car needs an even bigger kick. The trouble was the slow push, so look at the tank again.'
    ],
    watchTitle: 'Charge it, then let go',
    note: 'Tap the button. First the capacitor saves up slowly, then it kicks the car.',
    act: 'Charge, then let go',
    cheer: 'You did it! Save slowly, kick fast.',
    analogy: 'Band is the capacitor, stone is the car.',
    limit: 'A band stores stretch. A capacitor stores electricity.',
    bridge: 'That saver is a capacitor, its bits are charge. Camera flashes use one. You found it step by step!'
  }
];

export const intro = {
  title: 'How can a tiny, slow battery make a big bright flash?',
  copy: 'Hi, I am your coach! We will find out one small step at a time. Each step starts with a question, and a water tank story helps us see the answer.',
  start: 'Let us go'
};

// Runtime shuffle. why[] moves with its choice. The right chip is never
// the shortest or longest, and its slot never repeats the previous step.
export function arrange(step, prevSlot, rnd = Math.random) {
  const items = step.choices.map((c, i) => ({ c, w: step.why[i], ok: i === step.answer }));
  const lens = items.map((x) => x.c.length);
  const right = items.find((x) => x.ok).c.length;
  const sane = right > Math.min(...lens) && right < Math.max(...lens);
  let out;
  for (let tries = 0; tries < 50; tries++) {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.findIndex((x) => x.ok) !== prevSlot) { out = a; break; }
  }
  return { items: out || items, sane };
}
