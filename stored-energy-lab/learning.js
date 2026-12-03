// Journey state for The Stored-Energy Lab. A lesson is evidence of
// what a child tried, never a score. Self-paced; honest limits visible.
export const questions = {
  store: {
    title: 'The fan spun while nothing was plugged in. Where did the go come from?',
    choices: [
      'It was kept in the store from before - filling the store earlier is what spun the fan now.',
      'The fan makes its own go out of nothing.',
      'The air pushed the fan around.',
    ],
    answer: 0,
    why: [
      'Right - the go was put in earlier and kept in the store until the path opened. A battery works the same way: energy kept in a store, let out later. Scientists call a battery\'s store chemical energy.',
      'Nothing makes go from nothing - the fan spent what the store was keeping. Filling the store earlier is what paid for the spin.',
      'The air is still - watch, nothing else moves. The go came out of the store that was filled earlier.',
    ],
  },
  path: {
    title: 'The store is full, but the fan stays still - until the loop closes. What changed?',
    choices: [
      'A full path appeared from one end of the store to the other - and the go could travel.',
      'The battery got stronger when the wire moved.',
      'The wire heated up and that spun the fan.',
    ],
    answer: 0,
    why: [
      'Exactly - the store pushes only when there is a full path from one end back to the other. Close the path and the go travels; open it and everything stops. The full path is called a circuit.',
      'The battery did not change at all - only the path did. No full path, no travel.',
      'Warm wire or not, the fan spins only when the path is complete. The loop is what changed.',
    ],
  },
  drift: {
    title: 'The lamp lit at once, but each tiny charge creeps slower than a snail. How can both be true?',
    choices: [
      'The wire is already full of charge everywhere - when the store pushes, every bit moves at once, so the news arrives long before any one bit does.',
      'One super-fast charge sprints the whole wire to the lamp.',
      'The light was already on and we just could not see it.',
    ],
    answer: 0,
    why: [
      'That is the real picture. The wire is always full of charge; the store\'s push passes along the whole line almost at once - the news races near light speed while each charge itself creeps. The drifting river of charge is called electric current.',
      'No single charge makes the trip - it would take an hour at snail-pace. The push travels through a wire already full of charge, all moving together.',
      'The lamp really was dark before. What arrived fast was the push, not any one charge.',
    ],
  },
  ends: {
    title: 'Flipping the battery made the fan spin the other way. What does that tell you about its two ends?',
    choices: [
      'The ends are different - the go leaves by one end and returns to the other.',
      'The ends are the same - the fan just got confused.',
      'The battery broke when it was flipped.',
    ],
    answer: 0,
    why: [
      'Right - the two ends are different: one pushes the charge out, the other takes it back in. Flip the battery and the river runs backwards. The ends are called terminals: plus and minus.',
      'The fan is honest - it spins the way the charge flows. Flipping the store flips the flow, so the ends must be different.',
      'Nothing broke - the same store, turned around, pushes the other way. That is how you know the ends are different.',
    ],
  },
  empty: {
    title: 'The fan slowed, then stopped, with the loop still closed. Why?',
    choices: [
      'The store ran empty - the go was all spent, so the push faded away.',
      'The wire used up the go on purpose.',
      'The fan fell asleep and needs a rest.',
    ],
    answer: 0,
    why: [
      'Yes - a battery is a store, not a fountain. Every spin spends a little of the store, the push weakens as it empties, and it stops when nothing is left. A flat battery is just an empty store.',
      'The wire only carries the go - it does not eat it. The store itself ran out, which is why real batteries die.',
      'Fans do not sleep - the go simply ran out. The store was spent, spin by spin.',
    ],
  },
};

export const transfer = {
  title: 'Three things on the shelf: a candle, a battery, an apple. Which one can make the toy car go?',
  choices: [
    'The battery - its store lets go travel as moving charge through a wire, and that is what a motor eats.',
    'The candle - it is full of stored energy too.',
    'The apple - food is energy, and the car needs energy.',
    ],
  answer: 0,
  why: [
    'Right. The candle and the apple really do store energy - but the car\'s motor can only eat go that travels as moving charge through a wire. Only the battery hands its store over that way.',
    'True, the candle stores energy - but its go leaves as light and heat, not as charge through a wire. The motor cannot catch it.',
    'Food is energy for YOU, not for the motor - it cannot flow through a wire. The battery\'s store is the kind that travels.',
  ],
};

export const teachback = {
  prompt: 'Tell a friend in your own words: a battery has no moving parts, so how does it make a toy go - and why does the toy finally stop?',
  reveal: 'One good way to say it: a battery is a store of energy with two different ends. Close a full path - a circuit - and the store pushes charge around the loop; every bit of charge creeps slower than a snail, but the push travels almost at light speed, so the toy starts at once. Spin by spin the store empties, the push fades, and the toy slows and stops: a flat battery is just an empty store.',
};

export const STEP_COUNT = 7; // 0 cover ... 6 transfer

export function createJourney() {
  return { step: 0, answers: {}, feedbackFor: null, transferChoice: null, transferFeedback: false, taughtBack: false, acted: {} };
}

export function reduceJourney(s, a) {
  const n = { ...s, answers: { ...s.answers }, acted: { ...s.acted } };
  switch (a.type) {
    case 'start': n.step = 1; return n;
    case 'next': if (s.step < STEP_COUNT - 1) { n.step++; n.feedbackFor = null; } return n;
    case 'back': if (s.step > 0) { n.step--; n.feedbackFor = null; } return n;
    case 'reset': return createJourney();
    case 'answer':
        n.answers[a.question] = a.choice; n.feedbackFor = a.question;
        return n;
    case 'answerTransfer': n.transferChoice = a.choice; n.transferFeedback = true; return n;
    case 'teachback': n.taughtBack = true; return n;
    case 'acted': n.acted[a.step] = true; return n;
    default: return n;
  }
}
