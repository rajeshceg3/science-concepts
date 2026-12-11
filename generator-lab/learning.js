// Journey content for the Generator Lab. Ages 7 to 8. Each step is one
// question the last answer raised. The learner guesses first, then watches.
// why[] lines up with choices[]: every wrong why repairs that exact idea.
export const steps = [
  {
    id: 'still',
    say: "A magnet sits still beside a coil of wire joined to a little light. Why is the light dark?",
    res: "Tiny bits (the blue dots) sit inside the wire. Nothing moves them, so the light stays dark.",
    seen: 'No glow',
    watchTitle: 'Watch the still magnet',
    act: 'Watch it sit',
    limit: ""
  },
  {
    id: 'move',
    say: "Why does sliding the magnet make the light glow, when it never touches the wire?",
    res: "A moving magnet moves the bits in the wire, even without touching. Moving bits make the light glow.",
    seen: 'Magnet makes push',
    watchTitle: 'Slide the magnet',
    act: 'Slide the magnet',
    limit: ""
  },
  {
    id: 'fast',
    say: "Slow gave a dim light. Why does sliding faster make it brighter?",
    res: "Faster movement moves more bits each second, so the light is brighter. Slow down and it dims.",
    seen: 'Faster, brighter',
    watchTitle: 'Go slow, then go fast',
    act: 'Slow, then fast',
    limit: ""
  },
  {
    id: 'loops',
    say: "Each loop of the coil moves a few bits. Why do more loops make a brighter light?",
    res: "At the same speed, more loops move more bits in total.",
    seen: 'More loops, more',
    watchTitle: 'Add more loops',
    act: 'Add loops',
    limit: ""
  },
  {
    id: 'stop',
    say: "Why does the light go out when the magnet stops?",
    res: "Bits only move while the magnet moves. Moving bits are called electricity, so the coil makes it only then.",
    seen: 'Light stops',
    watchTitle: 'Stop the magnet',
    act: 'Move, then stop',
    limit: ""
  },
  {
    id: 'spin',
    say: "Sliding in and out runs out of room. Why does a magnet turned by a handle keep the light glowing?",
    res: "Turning never runs out of room, so the magnet keeps moving past the coil. Keep turning and it keeps glowing.",
    seen: 'Keeps going',
    watchTitle: 'Turn the handle',
    act: 'Turn the handle',
    limit: ""
  },
  {
    id: 'energy',
    say: "There is no battery here. Why does the handle feel harder to turn when the light glows?",
    res: "Your arm is what moves the bits, so you feel it. Turn harder and the light is brighter.",
    seen: 'Your arm lights it',
    watchTitle: 'Feel the push',
    act: 'Turn and glow',
    limit: ""
  },
  {
    id: 'contrast',
    say: "A battery runs out. Why does a turning magnet and coil never go flat?",
    res: "A battery holds a fixed amount. A magnet keeps moving bits as long as you keep turning.",
    seen: 'Turning keeps going',
    watchTitle: 'Compare the two',
    act: 'Compare both',
    limit: ""
  },
  {
    id: 'bike',
    say: "A bike light has no battery. Why does it glow when you ride?",
    res: "A magnet and coil spin with the wheel, so bits keep moving. Stop and it goes dark.",
    seen: 'Lamp glows',
    watchTitle: 'Ride the bike',
    act: 'Pedal and glow',
    limit: ""
  }
];

export const intro = {
  title: 'How can a bike light glow with no battery inside?',
  copy: '',
  start: 'Let us go'
};
