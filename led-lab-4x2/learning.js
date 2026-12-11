// Journey content for the LED Lab. Ages 7 to 8.
export const steps = [
  {
    id: 'glow',
    say: "A battery, wire and LED make a loop with tiny bits in the wire. Why does the LED glow?",
    res: "The battery moves bits round the loop, and the LED glows as they pass.",
    seen: 'Light comes on',
    watchTitle: 'Switch it on',
    act: 'Switch on',
    limit: "Blue dots are bits. Too small to see, so we draw them."
  },
  {
    id: 'door',
    say: "Why does the LED go dark when the battery is turned round?",
    res: "An LED is made so bits pass one way only. Turned round, no bits pass, so no glow.",
    seen: 'One way only',
    watchTitle: 'Turn the battery round',
    act: 'Turn it round',
    limit: ""
  },
  {
    id: 'legs',
    say: "The LED only works one way round. Why must the long leg join the plus end?",
    res: "The long leg is where bits go in. Joined the other way round, no bits pass.",
    seen: 'Long leg in',
    watchTitle: 'Join the legs',
    act: 'Join the legs',
    limit: ""
  },
  {
    id: 'gate',
    say: "The battery moves lots of bits at once. Why add a part called a resistor?",
    res: "The tan part with bands is the resistor. It lets only some bits through, so the LED glows gently.",
    seen: 'Small rush',
    watchTitle: 'Add the small gate',
    act: 'Add the resistor',
    limit: ""
  },
  {
    id: 'dim',
    say: "Why does squeezing the resistor make the glow dimmer?",
    res: "Squeezed, fewer bits get through each second, so it is dimmer. Let go and more get through.",
    seen: 'Dimmer glow',
    watchTitle: 'Make the gate narrower',
    act: 'Squeeze it',
    limit: ""
  },
  {
    id: 'colour',
    say: "A red LED and a blue LED use the same battery and the same bits. Why are the colours different?",
    res: "The LED itself decides the colour. Same bits, a different LED, a different colour.",
    seen: 'Red and blue',
    watchTitle: 'Light a red and a blue LED',
    act: 'Light both',
    limit: ""
  },
  {
    id: 'torch',
    say: "A torch needs a battery, an LED and a resistor. Why do we need all three?",
    res: "Battery moves bits. LED glows one way. Resistor lets some through.",
    seen: 'Torch lights',
    watchTitle: 'Build the torch',
    act: 'Build it',
    limit: ""
  }
];

export const intro = {
  title: 'How can a tiny LED glow, but only one way round?',
  copy: '',
  start: 'Let us go'
};
