// Lesson content for Conductors and Insulators. Ages 7 to 10.
export const steps = [
  {
    id: 'key',
    q: {"title": "The bulb lit. What did the key do?", "choices": ["It let electricity pass.", "It made new electricity.", "It heated the wire."], "why": ["Yes. A conductor lets electricity pass.", "The battery pushes. The key gives it a path.", "Heat is not it. The key let electricity pass."]},
    say: "A battery, a bulb and wire make a loop, but the loop has a gap. Why will a metal key light the bulb?",
    res: "Metal lets bits pass through it, so the key mends the loop and the bulb lights.",
    act: 'Drop the key in',
  },
  {
    id: 'wood',
    q: {"title": "Dark bulb. What does wood do?", "choices": ["Wood blocks electricity.", "Wood is lighter than metal.", "The battery got weaker."], "why": ["Yes. Wood blocks it, so wood is an insulator.", "Weight is not it.", "The battery is the same."]},
    say: "The loop still has its gap. Why does a wooden spoon leave the bulb dark?",
    res: "Wood does not let bits pass. They stop at the gap, so the bulb stays dark.",
    act: 'Try the spoon',
  },
  {
    id: 'sort',
    q: {"title": "Which two things lit the bulb?", "choices": ["Coin and paperclip, both metal.", "Eraser and comb, both soft.", "Coin and eraser, both flat."], "why": ["Yes. Metal is a conductor, so those two lit it.", "No. The eraser and the plastic comb blocked it.", "Shape is not it. Metal lit the bulb."]},
    say: "A coin, an eraser, a paperclip and a comb each take a turn in the gap. Which ones will light the bulb?",
    res: "The coin and the paperclip are metal, so bits pass through them. The eraser and the comb are not, so they stop the bits.",
    act: 'Try all four',
  },
  {
    id: 'switch',
    q: {"title": "What does the switch strip do?", "choices": ["It closes the gap.", "It makes new electricity.", "It heats the bulb."], "why": ["Yes. The strip is a conductor across the gap.", "The battery makes the push, not the strip.", "The strip fills the gap. It does not heat."]},
    say: "A light switch is a small gap with a metal strip. Why does flipping it turn the bulb on?",
    res: "The strip swings across and touches both sides, so the loop is whole again.",
    act: 'Flip the switch',
  },
  {
    id: 'coat',
    q: {"title": "Why is a cable coated in plastic?", "choices": ["Plastic is an insulator.", "Plastic carries it faster.", "Plastic stops bending."], "why": ["Yes. The plastic coat is an insulator.", "Plastic does not carry electricity at all.", "Bending is not it. Plastic is an insulator."]},
    say: "A cable has metal strands inside and a plastic coat outside. Why does it need both?",
    res: "Bits travel along the metal. The plastic coat keeps them inside the cable.",
    act: 'Send the bits',
  },
  {
    id: 'water',
    q: {"title": "Why keep hands dry near a socket?", "choices": ["Salty water on skin conducts.", "Wet plugs slip out.", "Wet hands heat the socket."], "why": ["Yes. Salty water is a conductor.", "Slippery is not the danger. Salty water is.", "Sockets stay cool. Salty water conducts."]},
    say: "A cup goes in the gap empty, then with plain water, then with salty water. When does the bulb light?",
    res: "Plain water barely lets bits pass. Salty water does, so it lights the bulb.",
    act: 'Fill the cup',
  },
  {
    id: 'lantern',
    q: {"title": "The lantern stays dark. Why?", "choices": ["Cardboard blocks the loop.", "The battery is too strong.", "The bulb is too bright."], "why": ["Yes. Cardboard is an insulator, so it blocks the loop.", "A strong battery is not it.", "Brightness is not it."]},
    say: "A toy lantern will not light. What is stopping the bits?",
    res: "Cardboard in the gap blocks the bits, so the lantern stays dark.",
    act: 'Open the lantern',
  },
];

export const intro = {
  title: 'Which things let electricity through, and which stop it?',
  copy: '',
  start: 'Let us go'
};

export const reveal = 'Conductors let electricity pass: key, coin, paperclip. Insulators block it: spoon, eraser, comb.';
