// Journey state for The Sky Clock Detective. A lesson is evidence of what a
// child tried, never a score. Self-paced: Next and Back are always available.
export const questions = {
  beep: {
    title: 'The beep takes a moment to arrive because…',
    choices: ['the signal travels, and travelling takes time.', 'the satellite is slow at beeping.', 'air holds the beep back.'],
    answer: 0,
    why: [
      'Yes. Signals move very fast, but not instantly. Farther away means a longer wait.',
      'The satellite beeps right on time. The waiting happens on the way down.',
      'Radio signals barely care about air. The wait is the travelling itself.',
    ],
  },
  range: {
    title: 'The beep took 4 seconds. The signal covers 20 map-kilometres each second. How far away is the satellite?',
    choices: ['80 map-kilometres.', '24 map-kilometres.', '5 map-kilometres.'],
    answer: 0,
    why: [
      'Right. 4 seconds times 20 each second is 80. Time times speed gives the distance.',
      'Adding 20 and 4 mixes up the units. Each of the 4 seconds carries the signal 20 map-kilometres.',
      'Dividing turns it upside down. More seconds of travel means more distance, not less.',
    ],
  },
  ring: {
    title: 'You only know "80 map-kilometres from this satellite". Where is the turtle?',
    choices: ['Somewhere on a ring around the satellite.', 'At one exact spot.', 'Anywhere on the map at all.'],
    answer: 0,
    why: [
      'Yes. The turtle could be anywhere on the ring, because every point on it is 80 away. One distance cannot tell which point.',
      'One distance is not enough for one spot. Lots of points are exactly 80 away.',
      'Not anywhere. Only points 80 away work. That is the ring.',
    ],
  },
  clues: {
    title: 'Three satellites, three rings. Where is the turtle?',
    choices: ['Where all three rings meet.', 'On any one of the rings.', 'In the middle of the map.'],
    answer: 0,
    why: [
      'Yes. Three rings meet at one place. Each ring comes from one beep, and only one spot fits all three distances at once.',
      'One ring alone leaves many possible spots. It takes all the rings together.',
      'The middle of the map has nothing to do with it. The distances decide.',
    ],
  },
  clock: {
    title: 'Your watch was wrong, and the rings missed each other. Why did fixing the watch bring them together?',
    choices: ['The same wrong watch timed every beep, so every range was off together.', 'The satellites saw the watch and moved.', 'Rings like round numbers.'],
    answer: 0,
    why: [
      'Exactly. One wrong clock shifts all the ranges by the same amount. Nudging the clock shifts them all back.',
      'The satellites knew nothing about your watch. Only your side of the timing was wrong.',
      'Numbers do not care about roundness. The measured times were simply all off together.',
    ],
  },
  fourth: {
    title: 'With a wrong clock, why does one more satellite help?',
    choices: ['The extra beep is spent fixing the clock itself.', 'Four is a lucky number.', 'The fourth satellite has a better clock.'],
    answer: 0,
    why: [
      'Yes. One more beep gives it away: the beeps must agree on a place AND on how wrong the clock is. Real GPS uses four or more satellites.',
      'Not luck. It is arithmetic. Three beeps plus one to spare can pin down place and clock together.',
      'All the satellite clocks are kept right by the whole system. It is the receiver clock that needs the extra beep.',
    ],
  },
};

export const transfer = {
  title: 'A new park, a new turtle. These three rings refuse to meet in one spot, no matter how you look. What is most likely wrong?',
  choices: [
    'The receiver clock is off, so every range is shifted together.',
    'The satellites forgot where they were.',
    'Three rings never meet, so give up.',
  ],
  answer: 0,
  why: [
    'Exactly. Rings that almost meet but miss are the fingerprint of a clock error. Nudge the clock and they kiss at one spot.',
    'The satellites know their positions. The whole system tracks them. The receiver clock is the one in error.',
    'Three honest rings from one place always meet there. When they refuse to meet, one distance is wrong, usually the watch.',
  ],
};

export const teachback = {
  prompt: 'How do satellite beeps find the turtle? Say it in your own words.',
  reveal: 'Every beep is a tiny clock. Its travel time times the signal speed is a distance, and that distance draws a ring. A few rings meet at one spot. And if the receiver clock is wrong, all the rings slide together, so one extra beep fixes the clock.',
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
