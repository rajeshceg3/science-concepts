/* All topic content lives here: swap this file (and scene.js) to retell another subject.
   Scene space: 2500 x 1700. Movement centre C = (1100, 850). */
window.TOUR = {
  title: "Inside a clock",
  sentence: "A spring pushes, gears count, and a pendulum lets one tooth through per swing, so the hands keep time.",
  scene: { w: 2500, h: 1700, home: [1230, 880] },
  /* region: c = centre, e = extent (scene units) that must fit the clear part of the screen */
  stops: [
    { id: "beat", touch: "bob", marker: [1228, 1392],
      region: { c: [1360, 1560], e: [560, 760] }, regionPhone: { c: [1360, 1520], e: [520, 800] }, spot: true,
      q: "What makes a clock tick?",
      short: "Hang a weight on a rod and let it swing. Only the rod's length sets the beat: longer is slower. Rule holds for small swings.",
      a: "Hang a weight on a rod and let it swing. Wide or narrow, each trip takes about the same time. Only the rod's length sets the beat: longer is slower. Rule holds for small swings.",
      next: "But a swing fades out. What keeps it going?",
      hint: "Drag the weight up and down the rod.",
      alt: "A pendulum rod with a brass weight hangs below the clock. Dragging the weight changes how fast the clock ticks.",
      labels: [
        { id: "pend", text: "pendulum", at: [1360, 1190], off: [-150, -40] },
        { id: "bob", text: "bob", at: [1360, 1500], off: [-150, 30] },
        { id: "per", text: "one swing", at: [1360, 1760], off: [-185, 70], live: "period" }
      ] },
    { id: "escape", touch: "hold", marker: [1232, 522],
      region: { c: [1368, 640], e: [380, 400] }, spot: true,
      q: "What gives the swing its push?",
      short: "A toothed wheel wants to spin, but a rocking hook blocks it. Each swing lets one tooth slip past and pushes the pendulum. Simplified: the hook sits on the pendulum's pivot.",
      a: "A toothed wheel wants to spin, but a rocking hook blocks it. Each swing lets one tooth slip past and nudges the hook, which pushes the pendulum. Push and count in one move. Simplified: the hook sits on the pendulum's pivot.",
      next: "A wheel that wants to spin. What is pushing it?",
      hint: "Press and hold the pendulum still.",
      alt: "A rocking anchor with two red pallets sits over a toothed wheel. Holding the pendulum stops the wheel.",
      labels: [
        { id: "anchor", text: "anchor", at: [1360, 540], off: [-170, -70] },
        { id: "pallet", text: "pallets", at: [1411, 628], off: [90, -90] },
        { id: "escw", text: "escape wheel", at: [1445, 735], off: [90, 52] }
      ] },
    { id: "power", touch: "key", marker: [708, 905],
      dock: "r", region: { c: [934, 956], e: [470, 470] }, spot: true,
      q: "Where does the push come from?",
      short: "A coiled steel strip wants to uncoil. Turning the key tightens it and stores your effort. A stronger wind gives a bigger swing. The spring is drawn as a plain spiral.",
      a: "From a coiled steel strip that wants to uncoil. Turning the key tightens the coil and stores your effort. The coil pushes a big toothed drum, and a stronger wind gives a bigger swing. The spring is drawn as a plain spiral.",
      next: "The drum turns very slowly. How do we count with it?",
      hint: "Turn the key clockwise.",
      alt: "A winding key sits on a spring drum. Turning it tightens the spiral spring inside.",
      labels: [
        { id: "spring", text: "mainspring", live: "wound", at: [934, 956], off: [-95, -245] },
        { id: "barrel", text: "barrel", at: [776, 1060], off: [-180, 70] },
        { id: "key", text: "key", at: [934, 1008], off: [90, 150] }
      ] },
    { id: "train", touch: "wheel", marker: [1236, 982],
      region: { c: [1190, 800], e: [700, 560] }, spot: true,
      q: "How do teeth become minutes?",
      short: "A wheel of 60 teeth driving a pinion of 10 spins it six times faster. Chain two such pairs and one slow turn becomes sixty quick ones. Teeth are drawn straight, not curved.",
      a: "Counting teeth is the whole trick. A wheel of 60 teeth driving a pinion of 10 spins it six times faster. Chain two such pairs and one slow turn of the middle wheel becomes sixty quick turns. Teeth are drawn straight, not curved.",
      next: "The middle wheel turns once an hour. How do we show it?",
      hint: "Turn the middle wheel.",
      alt: "Three wheels of different sizes mesh in a chain. Turning the middle wheel spins the small escape wheel sixty times faster.",
      labels: [
        { id: "mid", text: "60t wheel", at: [1100, 852], off: [-250, 142], live: "turns-mid" },
        { id: "third", text: "80t wheel", at: [1190, 753], off: [-80, -250], live: "turns-third" },
        { id: "escw", text: "escape wheel", at: [1445, 735], off: [95, 120], live: "turns-esc" }
      ] },
    { id: "hands", touch: "minute", marker: [1096, 408],
      region: { c: [1100, 850], e: [1180, 1180] }, spot: true,
      q: "How do turns become the time?",
      short: "A long hand on the once-an-hour wheel shows minutes. Hidden gears turn a short hand twelve times slower, for hours. The 12 to 1 gears behind the dial are not drawn.",
      a: "Put a long hand on the wheel that turns once an hour: that is the minutes. A hidden pair of gears turns a short hand twelve times slower: that is the hours. Sweep the minute hand round once. The 12 to 1 gears behind the dial are not drawn.",
      next: "That is the whole clock. What does it look like taken apart?",
      hint: "Drag the long hand round once.",
      alt: "A skeleton dial with Roman numerals and two blue hands. Dragging the minute hand around moves the hour hand a twelfth as far.",
      labels: [
        { id: "min", text: "minute hand", at: [1100, 470], off: [90, -45] },
        { id: "hr", text: "hour hand", at: [1100, 700], off: [-190, -30] },
        { id: "sec", text: "seconds hand", at: [1360, 700], off: [110, -120], noPhone: true }
      ] },
    { id: "apart", touch: "explode", marker: [1502, 1329],
      region: { c: [1395, 645], e: [1700, 1500] }, regionPhone: { c: [1400, 780], e: [1250, 1040] }, spot: false,
      q: "What is really inside?",
      a: "Nothing else. Pulled apart along its axis: frame, spring drum, wheels, escapement, dial and hands. Each part is an answer you already met. Real ones have more screws.",
      next: "Can you say it back from start to finish?",
      hint: "Slide to pull it apart.",
      alt: "The clock pulls apart into layers along its axis: frame, spring drum, wheels, escapement, bridge, dial and hands.",
      labels: [
        { id: "front", text: "dial and hands", at: [1500, 560], off: [-10, -60] },
        { id: "wheels", text: "wheels", at: [1262, 770], off: [50, 90] },
        { id: "plate", text: "frame", at: [760, 1230], off: [-140, 40] }
      ] },
    { id: "say", touch: "none", marker: [698, 1329],
      region: { c: [1300, 930], e: [1760, 1800] }, regionPhone: { c: [1180, 900], e: [1400, 1420] }, spot: false, whole: true,
      q: "Can you say it back?",
      short: "The spring pushes. Gears count. The escapement lets one tooth through per swing. The pendulum sets the beat.",
      a: "The spring pushes. Gears count and speed it up. The escapement lets one tooth through per swing. The pendulum sets the beat, so the hands tell time.",
      next: "Try it: if the pendulum were shorter, would the hands run fast or slow?",
      hint: "",
      alt: "The whole clock, assembled, with the path you followed drawn as a chain through every stop.",
      labels: [] }
  ]
};
