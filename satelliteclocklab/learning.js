// Journey state for The Satellite-Clock Lab. A lesson is evidence of what
// a child tried, never a score. Self-paced; honest limits stay visible.
// r10 (Gate 4, Nov 26): Socratic order - the question comes FIRST ("What do
// you think?"), the toy unlocks on the guess, then he touches and watches;
// the toy confirms or contradicts the guess. Wrong picks earn a second try.
// Answer positions are shuffled in the DATA (was: correct = index 0 on all 8,
// so a top-tapper scored 8/8).
// r15 (coach-voice pilot, Nov 27): all learner copy in the approved cheerful
// coach voice: warm second person, kind wrong-answer repair that names the
// plausible intuition and points back to the same scene, reveals that name
// what the learner found, no dash asides in learner copy. The cover, the
// ledger question with its cancel-out and correct replies, and the send-off
// use the owner's approved sample wording verbatim. Mechanics, scenes,
// numbers and facts unchanged.
export const questions = {
  pings: {
    title: 'Your phone listens to ticking satellites. How do their ticks find you?',
    choices: [
      'The satellites take a photo of you from above.',
      'It times the shouts and finds where the rings cross.',
      'The phone guesses your spot from the nearest phone tower.',
    ],
    answer: 1,
    why: [
      'A photo would make sense, since satellites do take pictures of Earth. But these only shout the time. Watch the scene: your phone times each shout and draws the rings.',
      'That\'s it: your phone times each shout, draws a ring that far from every satellite, and finds you where the rings cross. The ticks must be timed to billionths of a second. Remember that.',
      'Phone towers do give a rough fix, so that guess makes sense. But watch the scene: your phone times every satellite\'s shout and finds you exactly, not roughly.',
    ],
  },
  fast: {
    title: 'The satellite races around Earth at 14,000 km an hour. What do you think all that speed does to its clock?',
    choices: [
      'Speed winds the clock up faster and faster each day.',
      'Speed does nothing to a clock at all.',
      'Moving clocks fall behind: 7 millionths a day.',
    ],
    answer: 2,
    why: [
      'Fast feels like it should wind things up. But watch the two clocks in the scene: the racer ticks slower, and every moving-clock test ever run agrees.',
      'That would be simpler, and clocks do look ordinary. But watch the racer\'s ticks fall behind in the scene. Every fast clock ever tested did the same.',
      'Racing clocks really do tick slower. This is the moving-clock rule, real this time. The gap is tiny, 7 millionths of a second a day, but scientists measure it again and again.',
    ],
  },
  high: {
    title: 'High above Earth, gravity gets weaker. What do you think that does to the clock up there?',
    choices: [
      'It runs slower, just like the racing effect does.',
      'It runs faster: 45 millionths ahead each day.',
      'Height does nothing to any clock.',
    ],
    answer: 1,
    why: [
      'Good thinking, since speed did slow the clock. But that was the speed effect. Watch the scene: height pushes the other way, faster, not slower.',
      'You found Einstein\'s other rule: weaker gravity, faster clock. Up in orbit that is 45 millionths of a second ahead each day, measured, not guessed. Even one foot of height changes a good clock\'s tick.',
      'It looks like height should not matter to a clock. But clocks on mountains really do out-tick clocks in valleys, measured in real labs. Watch the lifted clock in the scene.',
    ],
  },
  both: {
    title: 'You have two clock changes pulling opposite ways: 45 ahead and 7 behind each day, in millionths of a second. Which one wins?',
    choices: [
      'The two effects cancel each other out to exactly zero.',
      'It ends up 52 ahead: the two effects add up.',
      'It ends up 38 ahead each day: the bigger push wins.',
    ],
    answer: 2,
    why: [
      'You spotted that they pull opposite ways. Now look at their sizes: 45 is bigger than 7. Take 7 away from 45, then watch which side wins.',
      'Adding feels natural when two things pile up. But these two push opposite ways, so the bigger one wins by what is left: 45 minus 7 leaves 38, not 52. Watch which side wins in the scene.',
      'That\'s it: 45 minus 7 leaves 38 millionths of a second ahead each day. You found the bigger effect. Now let\'s see why such a tiny clock change matters to your map.',
    ],
  },
  drift: {
    title: 'Now imagine nobody fixed the clocks. What do you think happens to the blue dot on your map?',
    choices: [
      'It drifts about 10 km wrong every day.',
      'It stays perfect: a map does not care about clocks.',
      'It is wrong once, then it fixes itself.',
    ],
    answer: 0,
    why: [
      'The dot really does wander. Each day of clock error adds about 10 km of map error, because the ticks travel at light speed. After two minutes the map is already wrong. After days, the dot is off the road. Real arithmetic from your 38.',
      'A map feels like it should just know. But the error piles up every single day. Watch the dot in the scene wander off the road.',
      'That would be nice. But the error only grows until somebody corrects it. Watch the scene: the dot keeps wandering, day after day.',
    ],
  },
  fix: {
    title: 'How do engineers keep your map right anyway?',
    choices: [
      'They fly up and wind the clocks every week.',
      'They set the clocks slow on purpose before launch.',
      'They ignore Einstein and just hope for the very best.',
    ],
    answer: 1,
    why: [
      'A winding trip would be fun, but nobody visits the satellites. Watch the scene: the fix goes in before launch, on the ground.',
      'Just like the fast-watch trick, but flipped the other way: your watch runs fast so you leave early, while the satellite clock is set a hair slow, by exactly your 38 millionths a day, so once it is racing and high it ticks right on time. GPS is Einstein\'s longest-running test, and it passes every day.',
      'Hope is not a plan here. Ignoring Einstein would break the map in minutes. The whole system trusts the physics you just walked through.',
    ],
  },
};

// r10 fix 6: the transfer test uses NEW numbers (was 45/7/38 - the same as the
// clock story, so a child could answer by number matching, not transfer).
export const transfer = {
  title: 'Here is a new puzzle with the same shape. A boat leaks in 40 buckets of water a day, and a bailer scoops out 12. What happens to the boat?',
  choices: [
    'It empties: the bailer wins the fight.',
    'It stays level: the two pushes cancel each other out.',
    'It fills: 28 buckets a day, the bigger push wins.',
  ],
  answer: 2,
  why: [
    'The bailer is working hard, so that feels right. But it scoops only 12 of the 40. The leak is bigger: 40 minus 12 leaves 28 a day, filling.',
    'Two pushes cancel only when they match, like a tie. But 40 and 12 do not match: the difference is 28 a day, and the bigger push wins.',
    'Exactly right: 40 in, 12 out, 28 a day filling. Same shape as the satellite clock: two pushes, and the bigger one wins by the difference.',
  ],
};

export const teachback = {
  prompt: 'Engineers set these clocks a little slow before launch. Why would they do that on purpose?',
  reveal: 'One good way to say it: racing slows the satellite clocks by 7 millionths of a second a day, and weak gravity up high speeds them by 45. Together they land 38 ahead, about 10 km of map error a day, so the clocks are set slow before launch and your blue dot works. What would happen to the map if we skipped that fix?',
  revealShort: 'The full story, short: racing slows the clocks by 7, weak gravity speeds them by 45, together 38 ahead, about 10 km of map error a day. The clocks are set slow before launch, and your blue dot works. What if we skipped that fix?',
};

export const STEP_COUNT = 8; // 0 cover ... 7 transfer

export function createJourney() {
  return { step: 0, answers: {}, guesses: {}, wrongs: {}, feedbackFor: null, feedbackChoice: null, transferChoice: null, transferFeedback: false, taughtBack: false, finaleBeat: 0, acted: {} };
}

export function reduceJourney(s, a) {
  const n = { ...s, answers: { ...s.answers }, guesses: { ...s.guesses }, wrongs: { ...s.wrongs }, acted: { ...s.acted } };
  switch (a.type) {
    case 'start': n.step = 1; return n;
    case 'next': if (a.ready === true && s.step < STEP_COUNT - 1) { n.step++; n.feedbackFor = null; n.feedbackChoice = null; } return n; // belt and suspenders: the reducer refuses an unready advance
    case 'back': if (s.step > 0) { n.step--; n.feedbackFor = null; n.feedbackChoice = null; } return n;
    case 'reset': return createJourney();
    case 'guess':
        // the prediction: committed BEFORE the toy shows anything (Gate B).
        n.guesses[a.question] = a.choice;
        return n;
    case 'answer': {
        // a post-watch pick. Right settles. Wrong earns one more try; the
        // wrong GUESS counts as the first try (Gate 4 fix 7: 'second try
        // after a wrong pick') - a wrong guess plus a wrong pick settles on
        // the reveal (the right choice is SHOWN, Gate A).
        const q = questions[a.question];
        const right = q.answer ?? 0;
        if (a.choice === right) n.answers[a.question] = a.choice;
        else {
          n.wrongs[a.question] = [...(n.wrongs[a.question] || []), a.choice];
          const guessWrong = n.guesses[a.question] !== undefined && n.guesses[a.question] !== right ? 1 : 0;
          if (n.wrongs[a.question].length + guessWrong >= 2) n.answers[a.question] = right;
        }
        n.feedbackFor = a.question; n.feedbackChoice = a.choice;
        return n;
    }
    case 'answerTransfer': {
        if (a.choice === transfer.answer) n.transferChoice = a.choice;
        else {
          n.wrongs.transfer = [...(n.wrongs.transfer || []), a.choice];
          const guessWrong = n.guesses.transfer !== undefined && n.guesses.transfer !== transfer.answer ? 1 : 0;
          if (n.wrongs.transfer.length + guessWrong >= 2) n.transferChoice = transfer.answer;
        }
        n.transferFeedback = true; n.feedbackChoice = a.choice;
        return n;
    }
    case 'teachback': n.taughtBack = true; n.finaleBeat = 1; return n;
    case 'finaleNext': if (s.taughtBack && s.finaleBeat === 1) n.finaleBeat = 2; return n; /* v2.5 (Gate 4B HOLD 8.6): the teach-back finale splits into two single-focus beats - 1 boat part (Next), 2 the full story (Begin again) - wording unchanged */
    case 'acted': n.acted[a.step] = true; return n;
    default: return n;
  }
}
