// Journey content for the Solar Cell Lab. Ages 7 to 8.
export const steps = [
  {
    id: 'light',
    say: "Why does light make tiny bits move inside the panel?",
    res: "Light kicks the bits loose. A dark panel does nothing.",
    seen: 'Light kicks bits',
    watchTitle: 'Shine light on the panel',
    act: 'Shine the light',
  },
  {
    id: 'slope',
    say: "The kicked bits could go anywhere. Why do they all move the same way?",
    res: "The panel is made to push loose bits one way, so they all end up at the same end.",
    seen: 'Bits roll down',
    watchTitle: 'Watch the bits roll',
    act: 'Kick the bits',
  },
  {
    id: 'loop',
    say: "Two wires join the panel to a fan. Why does the fan spin?",
    res: "Bits pass through the fan on their way round, so it spins. This flow is called electricity.",
    seen: 'Bits go round',
    watchTitle: 'Join the fan',
    act: 'Join the wires',
  },
  {
    id: 'bright',
    say: "More light kicks more bits loose. Why does a brighter light spin the fan faster?",
    res: "More bits flow round the loop, so the fan spins faster. A dimmer light would be slower.",
    seen: 'Faster fan',
    watchTitle: 'Make the light brighter',
    act: 'Turn it up',
  },
  {
    id: 'night',
    say: "Why does the fan stop when the sun goes down?",
    res: "No light, so no bits get kicked loose and nothing flows. A panel makes electricity only while light hits it.",
    seen: 'Fan stops',
    watchTitle: 'Turn the sun off',
    act: 'Turn off the sun',
  },
  {
    id: 'size',
    say: "More light means more bits. Why would a bigger panel spin the fan faster too?",
    res: "A bigger panel catches more light at once, so more bits get kicked loose.",
    seen: 'Bigger, more',
    watchTitle: 'Make the panel bigger',
    act: 'Grow the panel',
  },
  {
    id: 'tilt',
    say: "Why does turning the panel toward the sun help?",
    res: "Facing the sun it catches more light, so more bits flow. Turned away, the same panel makes less.",
    seen: 'Face the sun',
    watchTitle: 'Turn the panel',
    act: 'Face the sun',
  },
  {
    id: 'roof',
    say: "Panels on a roof catch sunlight. Why does the light inside glow by day but not at night?",
    res: "By day the panels catch light and bits flow. At night there is no light, so nothing flows.",
    seen: 'Lamp glows',
    watchTitle: 'Light the house',
    act: 'Sunny day',
  }
];

export const intro = {
  title: 'How can sunlight make a fan spin with no battery?',
  copy: '',
  start: 'Let us go'
};
