// Journey state for The Moving-Clock Lab. A lesson is evidence of what a
// child tried, never a score. Self-paced; the honest limits stay visible.
// Socratic retrofit (r-socratic, Nov 27): the question comes FIRST ("What do
// you think?"), the committed guess unlocks the toy, then he touches and
// watches; the toy confirms or contradicts the guess. A wrong guess earns a
// second try. Answer positions are shuffled in the DATA (was: correct = index
// 0 on every question).
export const questions = {
  still: {
    title: "You ran the light clock: flash up, flash down, 6 ticks. What makes it a clock at all?",
    choices: [
      "It glows, and glowing tells time.",
      "It repeats one trip, so we count trips.",
      "It is fast, and fast things are always clocks."
    ],
    answer: 1,
    why: [
      "Glowing is a fun guess, but a lamp glows all night and tells you nothing. Look at the flash instead: it makes the same trip over and over.",
      "Think of a dripping tap: each drip is a tick, and counting drips counts time. Our flash is the drip, though a real tap drips unevenly and the flash never does.",
      "Fast feels clock-like, but speed alone counts nothing. A racing car is fast and tells no time. What matters is the same trip repeating, so you can count it."
    ]
  },
  rule: {
    title: "Three watchers measure the same flash: a kid standing still, a fast cart, a super rocket. What does each one measure?",
    choices: [
      "The rocket sees faster light, since speeds add up.",
      "The standing kid sees the fastest flash.",
      "The exact same light speed for every watcher."
    ],
    answer: 2,
    why: [
      "Balls do gain speed from a moving train, but light is the odd one out. The flash passes the rocket and the kid equally fast.",
      "The standing kid gets no special treatment, and neither does anyone else. Every watcher measures the same flash at the same speed, even when that feels wrong.",
      "Throw a ball from a moving train and the train's speed adds on. Light refuses that deal: everyone measures the same 186,000 miles each second. The train is just a picture, and light is the exception."
    ]
  },
  expert: {
    title: "Here is the big one. Both clocks are perfect, yet after the ride the cart clock shows FEWER ticks. How can two good clocks disagree?",
    choices: [
      "A longer zigzag path, and light will not hurry.",
      "The ride rattled the cart clock and broke it.",
      "Moving clocks just always lie about the time of day."
    ],
    answer: 0,
    why: [
      "Picture a moving walkway: you step straight, a watcher sees you slant. The flash is the walker, the mirrors are the walkway, so its path is longer. Walkers can hurry, light never does, so each tick stretches.",
      "Nothing broke, and that is what makes it a puzzle. Both clocks are perfect. Look at the scene again: on the cart, the flash takes a slanted path.",
      "Clocks do not lie. Each one reports the time that truly passes where it is. The cart clock is honest, and so is the home clock."
    ]
  },
  compare: {
    title: "Same start, same stop. Home clock: 10 ticks. Cart clock: only 6. What did the race prove?",
    choices: [
      "The home clock secretly ran extra ticks unseen.",
      "Time runs slower for the one who moves.",
      "Light gets tired on very long trips."
    ],
    answer: 1,
    why: [
      "Nobody cheated, because you watched every tick of both. The cart's ticks are longer, so fewer of them fit in the same stretch of time.",
      "Remember the walkway walker? A longer slanted path means a longer tick, so fewer fit: 10 ticks at home, 6 on the cart. Scientists call it time dilation. The walkway is just a picture. Nothing broke.",
      "Light never tires and never hurries. That steadiness is exactly why the longer zigzag has to slow the moving clock."
    ]
  },
  dial: {
    title: "You want the cart clock to fall behind LESS. One dial can change. Which one do you turn?",
    choices: [
      "Slide the mirrors closer together.",
      "Make the cart lighter to carry.",
      "Slow the cart down a little bit."
    ],
    answer: 2,
    why: [
      "A fair guess: closer mirrors make every tick shorter. But they shorten the home tick too, so both clocks speed up together. Watch the gap: it stays the same.",
      "Lighter feels quicker, but the flash never feels the weight. Mass is not in the clock at all, so both clocks tick the same as before. The gap did not move.",
      "A moving walkway: the slower it runs, the less the walker's path slants. The cart is the walkway, the flash is the walker. A slower cart means less drift. A walkway is only a picture."
    ]
  },
  real: {
    title: "Scientists really flew super accurate clocks around the world on jets (Hafele and Keating, 1971). On the eastbound trip, what did they find when the jets landed?",
    choices: [
      "Always came back slightly ahead.",
      "All matched exactly.",
      "Off a bit, ahead or behind."
    ],
    answer: 2,
    why: [
      "Not always. Height speeds clocks up and motion slows them down, so the result depends on the flight. On this eastbound trip the slowing won.",
      "They did not match, and that mismatch is the whole point. It agreed with the prediction, which is how a strange rule becomes a trusted one.",
      "Think of a watch that loses a hair each day. The flown clocks came back slightly off, by billionths of a second, as predicted. A watch is only a picture: these clocks are far more exact."
    ]
  }
};

// Transfer: new numbers, same shape.
export const transfer = {
  title: "Two friends walk side by side, drumming the same beat at the same walking speed. One walks straight ahead and the other zigzags left and right. At the eighth beat, who is behind?",
  choices: [
    "Straight one: it goes direct.",
    "Zigzag one: it loses some ground.",
    "Neither: same beats, same spot, same time."
  ],
  answer: 1,
  why: [
    "Straight lines are the short way, not the slow way. It is the zigzagger who spends part of each step going sideways.",
    "Same beat and speed, but the zigzagger spends part of each step going sideways, so he falls behind. Like the moving clock: light walks at one speed, so the zigzag tick runs late. Walkers can speed up, light cannot.",
    "Same beats do not mean the same place, because the zigzag path is longer. Watch the footprints: the zigzagger's path really is longer between beats."
  ]
};

/* Runtime shuffle (gate 4): every load deals the choices (and their why lines, which move with them)
   in a fresh order. The right chip is never the shortest or the longest, and the right answer never
   lands in the same slot on two steps in a row, so no position or length pattern gives it away. */
(function dealChoices() {
  const order = ['still', 'rule', 'expert', 'compare', 'dial', 'real', 'transfer'];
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
  prompt: "Tell a friend in your own words: two good clocks, one takes a fast ride. Why do they disagree?",
  reveal: "One good way: a moving flash zigzags farther, and light never hurries. Same speed, longer path, more time, so the riding clock falls behind. Jets and GPS really show it."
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
