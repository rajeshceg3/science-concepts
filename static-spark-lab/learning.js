// Journey content for the Static Spark Lab. Ages 7 to 8.
export const steps = [
  {
    id: 'rub',
    say: "Why would rubbing move tiny bits from the hair to the balloon?",
    res: "The balloon holds bits harder than hair, so rubbing pulls some across. Blue − is extra, red + is missing.",
    seen: 'Bits hop over',
    watchTitle: 'Rub the balloon',
    act: 'Rub it',
    limit: "Too small to see, so we draw them."
  },
  {
    id: 'more',
    say: "Each rub moves a few bits. Why does lots of rubbing build a big pile?",
    res: "Each rub touches new hair and moves a few more bits, so the pile keeps growing.",
    seen: 'Bigger pile',
    watchTitle: 'Rub again and again',
    act: 'Rub a lot',
    limit: "One rub moves only a few bits."
  },
  {
    id: 'hair',
    say: "The balloon has extra bits and the hair has missing bits. Why does the hair lift?",
    res: "Extra bits and missing bits pull toward each other. The pull is gentle, so only light things like hair lift.",
    seen: 'Hair lifts up',
    watchTitle: 'Hold it near the hair',
    act: 'Bring it close',
    limit: "We draw the bits big so you can see them."
  },
  {
    id: 'push',
    say: "Two balloons both hold extra bits. Why will they swing apart?",
    res: "Hair and balloon were different kinds, so they pulled. Two balloons are the same kind, so they push apart.",
    seen: 'They push apart',
    watchTitle: 'Hang two balloons',
    act: 'Let them hang',
    limit: ""
  },
  {
    id: 'wall',
    say: "The wall has bits in + and − pairs. Why does the balloon stick to it?",
    res: "The balloon pushes − bits away. The + bits stay near and pull the balloon.",
    seen: 'Wall bits slide',
    watchTitle: 'Stick it to the wall',
    act: 'Press and let go',
    limit: "The bits only shift a little."
  },
  {
    id: 'stay',
    say: "The balloon is rubber. Why do its extra bits stay on it for so long?",
    res: "Rubber does not let bits run through it, so they have nowhere to go. Metal would let them run away.",
    seen: 'Bits stay put',
    watchTitle: 'Watch the bits stay',
    act: 'Wait and watch',
    limit: ""
  },
  {
    id: 'spark',
    say: "The door knob is metal. Why do the bits jump across the gap when it comes close?",
    res: "Metal lets bits move through, so the extra bits jump the gap in one flash. That is a door zap.",
    seen: 'Flash and zap',
    watchTitle: 'Bring the knob close',
    act: 'Bring it close',
    limit: "Too quick to follow, so we slow it down."
  },
  {
    id: 'lightning',
    say: "A door zap is small. Why is lightning so much bigger?",
    res: "A storm cloud piles up far more bits, so the jump is far bigger. Stay indoors in a storm.",
    seen: 'A giant spark',
    watchTitle: 'Watch the storm',
    act: 'Start the storm',
    limit: "We draw only some bits. A cloud holds far more."
  },
  {
    id: 'hat',
    say: "A wool hat rubs bits onto your hair. Why do you hear tiny crackles when you pull it off?",
    res: "Extra bits on your hair jump to what is near. Each tiny spark is static electricity.",
    seen: 'Tiny sparks',
    watchTitle: 'Pull off the hat',
    act: 'Pull it off',
    limit: ""
  }
];

export const intro = {
  title: 'Why does a rubbed balloon stick to a wall, and why do you sometimes get a zap?',
  copy: '',
  start: 'Let us go'
};
