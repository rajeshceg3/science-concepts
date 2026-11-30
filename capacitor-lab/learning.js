// Journey content for the Capacitor Lab. Ages 7 to 8. One tap per stop.
export const steps = [
  { id: "need", say: "The capacitor in the middle saves what the battery trickles in. The bar shows how full it is. The lever is a switch.", res: "The capacitor fills slowly. The lamp stays dark because the switch is open.", act: "Fill it up" },
  { id: "slows", say: "The fuller the capacitor gets, the slower it fills.", res: "Watch the bar. Filling slows down as it gets fuller.", act: "Fill and watch" },
  { id: "plates", say: "A capacitor has two metal plates with a small gap. The battery moves tiny bits, the blue dots, onto the bottom plate.", res: "The bits cannot cross the gap, so they wait on the plate.", act: "Fill the plates" },
  { id: "crowd", say: "Bits push each other away. The more bits on the plate, the harder the next one is to add.", res: "A crowded plate pushes back on new bits, so filling slows down.", act: "Add more bits" },
  { id: "size", say: "Bigger plates have more room for bits.", res: "Bigger plates hold more bits before they feel crowded.", act: "Make them bigger" },
  { id: "release", say: "The battery is unplugged. Close the switch, the small lever, and the waiting bits rush out through the lamp.", res: "The biggest rush comes first, then the light fades as the plates empty.", act: "Close the switch" },
  { id: "contrast", say: "Top: a battery lights a lamp gently for long. Bottom: a capacitor lights it brightly, then it fades.", res: "One is slow and long, the other is fast and bright.", act: "Switch both on" },
  { id: "car", say: "A toy car has a small motor. A capacitor filled slowly can spin the motor and send the car off with a kick.", res: "Slow filling, then a fast kick.", act: "Fill, then let go" },
];

export const intro = {
  title: 'How can a tiny, slow battery make a big bright flash?',
  copy: '',
  start: 'Let us go'
};
export function arrange() { return { items: [], sane: true }; }
