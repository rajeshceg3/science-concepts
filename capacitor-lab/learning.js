// Journey content for the Capacitor Lab. Ages 7 to 8. One tap per stop.
export const steps = [
  { id: "need", say: "The capacitor saves what the battery trickles in. The bar shows how full it is. Why does the lamp stay dark?", res: "The lever is a switch, and it is open, so nothing reaches the lamp. The capacitor fills slowly.", act: "Fill it up", limit: "" },
  { id: "plates", say: "Two plates with a small gap. The battery moves tiny bits, the blue dots, onto the bottom one. Why do they stay?", res: "The bits cannot cross the gap, so they wait on the plate.", act: "Fill the plates", limit: "Too small to see, so we draw them." },
  { id: "slows", say: "The bar rises slower and slower. Why does a fuller capacitor fill slower?", res: "Watch the bar. Filling slows as it gets fuller.", act: "Fill and watch", limit: "" },
  { id: "crowd", say: "Bits push each other away. Why does that make the next bit harder to add?", res: "A crowded plate pushes back on new bits, so filling slows down.", act: "Add more bits", limit: "" },
  { id: "size", say: "A crowded plate pushes back. Why would bigger plates hold more bits?", res: "Bigger plates have more room, so they hold more bits before they feel crowded.", act: "Make them bigger", limit: "" },
  { id: "release", say: "The battery is unplugged. Why does the lamp light when we close the switch?", res: "The waiting bits rush out through the lamp. The rush is biggest first, so the light fades as the plates empty.", act: "Close the switch", limit: "" },
  { id: "contrast", say: "A battery lights a lamp gently for long. A capacitor lights it brightly, then it fades. Why?", res: "The battery trickles bits out for long. The capacitor lets its waiting bits rush out at once.", act: "Switch both on", limit: "" },
  { id: "car", say: "A toy car has a small motor. Why does a slowly filled capacitor send it off with a kick?", res: "The waiting bits rush out at once through the motor, so it kicks off fast.", act: "Fill, then let go", limit: "" },
];

export const intro = {
  title: 'How can a tiny, slow battery make a big bright flash?',
  copy: '',
  start: 'Let us go'
};
