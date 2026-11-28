// Journey state for The Curved-Path Lab. A lesson is evidence of what a
// child tried, never a score. Self-paced; the honest limits stay visible.
// Socratic order: the question comes FIRST, the committed guess unlocks the
// toy, then touch and watch. A wrong guess earns a second try. Answer
// positions are shuffled in the data and the right chip is never the longest.
export const questions = {
  flat: {
    title: "Before you roll the ball on flat ground, what do you think its path will do?",
    choices: [
      "It will drift off in a spiral.",
      "It will bend toward the middle of it.",
      "It will roll on in a straight line."
    ],
    answer: 2,
    why: [
      "A spiral needs something steering the ball, and flat ground has nothing to steer it. Look at the roll again: no turn at all.",
      "There is no middle on flat ground, so nothing to curve toward. Roll it again and watch the trail stay ruler straight.",
      "Think of a flashlight beam across a room: straight, because nothing bends the room. The ball is the beam, flat ground is the empty room. Our toy is a picture, and real floors are never perfect."
    ]
  },
  dip: {
    title: "A heavy ball makes a dip in the floor. Two rolls pass it, one close and one far. Which do you think bends more?",
    choices: [
      "The far one, since distance makes curves.",
      "Both bend exactly the same amount.",
      "The close one, as it is nearer the dip."
    ],
    answer: 2,
    why: [
      "Far rolls feel a weaker pull, so they bend less. Roll again and compare: the far trail is almost straight.",
      "They are not equal, though it is a fair guess. Put the two trails side by side and watch: the close one swings much harder.",
      "Picture a marble circling a funnel: the nearer it gets, the harder it turns. The ball is the marble, the dip is the funnel wall. The ground changed shape, though a funnel is only a picture."
    ]
  },
  picture: {
    title: "Here is the honest step. The dip is a picture of something invisible. What do you think it really shows?",
    choices: [
      "Mass bends the space around it.",
      "Space is a real rubber sheet.",
      "Balls are secretly all tiny magnets."
    ],
    answer: 0,
    why: [
      "Think of a stretched trampoline: it shows how a heavy ball makes a dip. The Sun is the heavy ball, the grid is space. Real space curves every way, and a flat sheet only shows one slice.",
      "A rubber sheet is the picture, not the thing. Nothing like it sits under the stars, and the label on screen says so.",
      "No magnets here: the path bends because the ground it rolls on changed shape. Put the Sun in and the lines bend with no pulling at all."
    ]
  },
  expert: {
    title: "Light weighs nothing at all. Before you shine it past the Sun, how do you think the Sun can bend it?",
    choices: [
      "Light gets tired near big stars.",
      "The Sun sucks it in like a giant vacuum cleaner.",
      "Light takes the path, and it bends there."
    ],
    answer: 2,
    why: [
      "Light never tires. Where you measure it, it keeps its speed, and it takes the straightest path. Shine it again and watch both rays: the path is what changed.",
      "A vacuum is a fun picture, but nothing sucks the light in or pulls it off course. Look again: the course itself is curved.",
      "A plane on the shortest route over a round Earth looks bent on a flat map. The ray is the plane, curved space is the globe. A globe is only a picture of it."
    ]
  },
  eclipse: {
    title: "During a total eclipse the Moon hides the Sun's glare and stars appear beside it. Where do you think they sit?",
    choices: [
      "They all shift outward from the Sun.",
      "They stay put and do not move at all, ever.",
      "They all slide in toward the Sun."
    ],
    answer: 0,
    why: [
      "A spoon in a glass looks bent. The star is the spoon, the bent path is the glass. But this is only a picture: the spoon bends because of the glass, starlight because of curved space.",
      "Stars can look still, but these do move. Compare the dotted old spots with the bright new ones: outward, every single one.",
      "Not quite. The bent path makes a star look farther from the Sun than it is. Watch again: every bright spot lands outside its dotted old one."
    ]
  },
  lens: {
    title: "A whole cluster of galaxies bends far light into arcs. How do you think that helps us weigh invisible stuff?",
    choices: [
      "Only visible things can bend light.",
      "The arcs are pretty but tell us nothing.",
      "A bigger bend means more hidden mass."
    ],
    answer: 2,
    why: [
      "It seems only seen things could bend light, but invisible mass bends it too. That is the trick: we find dark matter by its bending.",
      "The arcs are pretty, and they are also a measuring tool. Look at the bend again: its size tells the mass that causes it.",
      "Think of a bathroom scale: the needle moves further for a heavier load. The bend is the needle, the hidden mass is the load. Astronomers call it gravitational lensing. A scale is only a loose match."
    ]
  }
};

export const transfer = {
  title: "Two friends start on the equator, far apart, and both walk straight north. Before you watch, what do you think happens?",
  choices: [
    "They walk off the edge.",
    "They stay the same distance apart.",
    "They end up closer together."
  ],
  answer: 2,
  why: [
    "There is no edge, and nobody falls off. Walk it again and watch the paths lean together as the world curves.",
    "On a flat map they would stay apart, but the world is round. Both paths head to the same pole.",
    "Nobody turned, yet two straight paths meet at the pole. Walkers are light rays, the globe is curved space. A globe is only two dimensional, so it is a loose picture."
  ]
};

/* Runtime shuffle (gate 4): every load deals the choices (and their why lines, which move with them)
   in a fresh order. The right chip is never the shortest or the longest, and the right answer never
   lands in the same slot on two steps in a row, so no position or length pattern gives it away. */
(function dealChoices() {
  const order = ['flat', 'dip', 'picture', 'expert', 'eclipse', 'lens', 'transfer'];
  let prevSlot = -1; const used = [0, 0, 0];
  for (const k of order) {
    const q = k === 'transfer' ? transfer : questions[k];
    const rightText = q.choices[q.answer], rightWhy = q.why[q.answer];
    const len = q.choices.map((c) => c.length);
    const rl = rightText.length;
    const lenOk = rl > Math.min(...len) && rl < Math.max(...len);
    let best = null;
    for (let t = 0; t < 300 && !best; t++) {
      const idx = [0, 1, 2].sort(() => Math.random() - 0.5);
      const slot = idx.indexOf(q.answer);
      if (slot === prevSlot || used[slot] >= 3) continue;
      if (lenOk === false) { /* data has no middle-length right chip: keep position rule only */ }
      best = idx;
    }
    const idx = best || [0, 1, 2];
    const choices = idx.map((i) => q.choices[i]), why = idx.map((i) => q.why[i]);
    q.choices = choices; q.why = why; q.answer = idx.indexOf(q.answer === undefined ? 0 : q.answer);
    prevSlot = q.answer; used[q.answer]++;
    void rightText; void rightWhy;
  }
})();

export const teachback = {
  prompt: "Say it to a friend: light weighs nothing, so how does the Sun bend it?",
  reveal: "One good way: light takes the straightest path. The Sun curves space, so near it that path bends, like two walkers going north who meet."
};

export const STEP_COUNT = 8; // 0 cover ... 7 transfer

export function createJourney() {
  return { step: 0, answers: {}, guesses: {}, wrongs: {}, feedbackFor: null, feedbackChoice: null, transferChoice: null, transferFeedback: false, taughtBack: false, acted: {} };
}

export function reduceJourney(s, a) {
  const n = { ...s, answers: { ...s.answers }, guesses: { ...s.guesses }, wrongs: { ...s.wrongs }, acted: { ...s.acted } };
  switch (a.type) {
    case 'reset': return createJourney();
    case 'acted': if (typeof a.step === 'string') n.acted[a.step] = true; return n;
    case 'start': if (s.step === 0) n.step = 1; return n;
    case 'next': if (s.step < STEP_COUNT - 1) { n.step++; n.feedbackFor = null; n.feedbackChoice = null; } return n;
    case 'back': if (s.step > 0) { n.step--; n.feedbackFor = null; n.feedbackChoice = null; } return n;
    case 'guess': {
      // the prediction: committed BEFORE the toy shows anything.
      const q = a.question === 'transfer' ? transfer : questions[a.question];
      if (q && Number.isInteger(a.choice) && a.choice >= 0 && a.choice < q.choices.length) n.guesses[a.question] = a.choice;
      return n;
    }
    case 'answer': {
      // a post-watch pick. Right settles. A wrong pick earns one more try; the
      // wrong GUESS counts as the first try, so a wrong guess plus a wrong pick
      // settles on the reveal (the right choice is SHOWN).
      const q = questions[a.question];
      if (!q || !Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.choices.length) return s;
      if (a.choice === q.answer) n.answers[a.question] = a.choice;
      else {
        n.wrongs[a.question] = [...(n.wrongs[a.question] || []), a.choice];
        const guessWrong = n.guesses[a.question] !== undefined && n.guesses[a.question] !== q.answer ? 1 : 0;
        if (n.wrongs[a.question].length + guessWrong >= 2) n.answers[a.question] = q.answer;
      }
      n.feedbackFor = a.question; n.feedbackChoice = a.choice;
      return n;
    }
    case 'answerTransfer': {
      if (!Number.isInteger(a.choice) || a.choice < 0 || a.choice >= transfer.choices.length) return s;
      if (a.choice === transfer.answer) n.transferChoice = a.choice;
      else {
        n.wrongs.transfer = [...(n.wrongs.transfer || []), a.choice];
        const guessWrong = n.guesses.transfer !== undefined && n.guesses.transfer !== transfer.answer ? 1 : 0;
        if (n.wrongs.transfer.length + guessWrong >= 2) n.transferChoice = transfer.answer;
      }
      n.transferFeedback = true; n.feedbackChoice = a.choice;
      return n;
    }
    case 'teachback': if (s.taughtBack) n.taughtShown = true; else n.taughtBack = true; return n;
    default: return s;
  }
}
