/* All topic content lives here: swap this file (and scene.js) to retell another subject.
   Scene space: 2600 x 1500. Car faces right. Road at y=1180.
   Rear wheel+ motor RW = (800, 1050). Front wheel FW = (2000, 1050). Battery slab y 950-1080, x 950-1850. */
window.TOUR = {
  title: "Braking that pays you back",
  sentence: "An electric motor is also a generator: braking spins it, it pushes current back into the battery, and that pushing is what slows the car.",
  scene: { w: 2600, h: 1500, home: [1300, 800] },
  /* region: c = centre, e = extent (scene units) that must fit the clear part of the screen */
  stops: [
    { id: "heat", ok: 1, touch: "pedal", marker: [2060, 1210],
      region: { c: [2000, 1050], e: [720, 720] }, regionPhone: { c: [2000, 1040], e: [640, 720] }, spot: true,
      q: "When you brake, where does the car's motion energy go?",
      opts: [{"t": "It vanishes", "r": "Energy never vanishes, it only changes form. Here the pads squeeze the disc and the motion turns into heat, hot enough to burn you after a long hill. All of it is thrown away."}, {"t": "Into heat", "r": "Yes. Pads squeeze the disc and the car's motion turns into heat, hot enough to burn you after a long hill. Every bit of it is thrown away, and that is the waste we want to catch."}, {"t": "Into the road", "r": "The road gets a sliver. Nearly all of it goes into the brake disc as heat, hot enough to burn you after a long hill. It is thrown away, and that is the waste we want to catch."}],
      hint: "Press and hold the brake pedal.",
      alt: "The front wheel of the car with its brake disc and caliper. Holding the pedal makes the disc glow warm.",
      labels: [
        { id: "disc", text: "brake disc", at: [2000, 1050], off: [-230, -120], offPhone: [-420, -330] },
        { id: "cal", text: "caliper (the clamp)", textSmall: "caliper", at: [2120, 990], off: [90, -110], offPhone: [60, -400] },
        { id: "temp", text: "disc", at: [2000, 1240], off: [-190, 60], live: "disc-temp" }
      ] },
    { id: "dynamo", keep: [{ c: [800, 1050], r: 195 }], ok: 1, touch: "spin", marker: [800, 1270],
      region: { c: [800, 1050], e: [640, 640] }, regionPhone: { c: [800, 1040], e: [580, 660] }, regionLand: { c: [1120, 1010], e: [1650, 950] }, spot: true,
      setup: "The rear wheel hides an electric motor.", q: "Spin an electric motor by hand. What do you think comes out?",
      opts: [{"t": "Nothing", "r": "Try a bicycle dynamo: spin it and the lamp lights. A motor and a generator are the same machine, so spinning a motor pushes current out of it."}, {"t": "Electricity", "r": "Yes. A motor and a generator are the same machine. Push current in and it spins, spin it and current comes out, like a bicycle dynamo. The wheel can do the spinning for us."}, {"t": "Only heat", "r": "Some, but mostly current. A motor and a generator are the same machine, like a bicycle dynamo lighting its lamp. Spin it and current comes out. The wheel can do the spinning."}],
      hint: "Drag the wheel round by hand.",
      alt: "The rear wheel with the drive motor shown inside it. Spinning the wheel by hand sends current out of the motor.",
      labels: [
        { id: "motor", text: "drive motor", at: [800, 1050], off: [-60, -330] },
        { id: "wind", text: "wire coils", at: [800, 1050], off: [130, 150] },
        { id: "out", text: "current out (amps: how much)", at: [960, 900], off: [80, -60], live: "amps-out" }
      ] },
    { id: "drag", keep: [{ c: [800, 1050], r: 195 }], ok: 1, touch: "regen", marker: [620, 880],
      region: { c: [800, 1050], e: [700, 700] }, regionPhone: { c: [800, 1040], e: [620, 700] }, regionLand: { c: [760, 1040], e: [1150, 760] }, spot: true,
      q: "Is that electricity free? What should the wheel feel?",
      opts: [{"t": "Nothing, it is free", "r": "Energy cannot appear from nowhere. The current's energy comes out of the wheel's motion, so the magnets push back against the spin. That push-back is the brake."}, {"t": "It gets harder to spin", "r": "Yes. The current's energy has to come from the wheel's motion, so the magnets push back against the spin. That push-back is the braking force. More current, harder push."}, {"t": "It spins faster", "r": "Think of a dynamo light: pedalling gets harder. The current's energy comes out of the motion, so the magnets push back and slow the wheel. That push-back is the braking force."}],
      hint: "Slide to draw more current. kW is how fast energy flows.",
      alt: "The motor with magnetic drag shown as it slows the wheel. A slider sets how much current is drawn.",
      labels: [
        { id: "kw", text: "drawing", at: [800, 880], off: [-230, -90], live: "regen-kw" },
        { id: "mag", text: "magnetic drag", at: [800, 1050], off: [140, -160], offLand: [90, 220] }
      ] },
    { id: "invert", ok: 1, touch: "pedal", marker: [1100, 660],
      region: { c: [1150, 800], e: [700, 560] }, regionPhone: { c: [1150, 800], e: [640, 600] }, spot: true,
      q: "Why can't the battery take the motor's current directly, and what fixes it?",
      opts: [{"t": "A fuse", "r": "A fuse only protects. The inverter, a box of fast switches, converts the current and pushes it back along the same cable that fed the motor."}, {"t": "An inverter", "r": "Yes. The inverter, a box of fast switches, turns the motor's back-and-forth current into the battery's one steady direction (watch the squiggle flatten into a straight line) and pushes it back along the cable that fed the motor."}, {"t": "Nothing needed", "r": "The battery would refuse it. The inverter, a box of fast switches, converts the current and pushes it back along the same cable that fed the motor."}],
      hint: "Press and hold the brake pedal. Watch the inverter box.",
      alt: "The inverter box between motor and battery, with the energy flow reversing direction along the cable.",
      labels: [
        { id: "inv", text: "inverter", at: [1100, 760], off: [-60, -190], offPhone: [-400, -90], live: "inv-flow" },
        { id: "flow", text: "flow", at: [1350, 1015], off: [60, -80], offPhone: [200, -120], live: "flow-dir" },
        { id: "batt", text: "battery", at: [1500, 1015], off: [150, 110], noSmall: true }
      ] },
    { id: "limits", ok: 1, touch: "stop", marker: [1760, 940],
      region: { c: [1300, 980], e: [1300, 760] }, regionPhone: { c: [1150, 990], e: [1000, 800] }, spot: true,
      q: "Slow wheel, full battery. Can the motor still do all the braking?",
      opts: [{"t": "Yes, always", "r": "Two limits. A slow motor makes almost no voltage, so near a stop it has nothing to push with. And a full or cold battery refuses charge. So the discs finish the job."}, {"t": "No, it fades", "r": "Right. A slowing motor makes less voltage, so near a stop it has almost nothing to push with. A full or cold battery also refuses charge. So the motor goes first and the discs finish."}, {"t": "Only when cold", "r": "Cold actually hurts: a cold battery refuses charge. And a slow motor makes almost no voltage near a stop. So the motor goes first and the discs finish the job."}],
      hint: "Brake all the way to a stop.",
      alt: "The car braking to a stop. A bar shows the handover from motor braking to disc braking as speed falls.",
      labels: [
        { id: "blend", text: "blend", at: [1520, 620], off: [-20, -150], atPhone: [1520, 620], offPhone: [-20, -150], atLand: [1350, 1080], offLand: [0, 130], live: "blend-bar" },
        { id: "fade", text: "drag fades", at: [800, 1050], off: [-150, -250], noSmall: true }
      ] },
    { id: "payoff", ok: 2, touch: "hill", marker: [2360, 1240],
      region: { c: [1300, 800], e: [2300, 1150] }, regionPhone: { c: [1383, 780], e: [1980, 1100] }, spot: false,
      q: "Of the battery's energy, how much does a typical electric car turn into motion?",
      opts: [{"t": "About 30 percent", "r": "That is petrol's figure. The US Department of Energy puts a typical electric car at 87 to 91 percent efficient with regenerative braking counted."}, {"t": "About 60 percent", "r": "Higher. The US Department of Energy puts a typical electric car at 87 to 91 percent efficient with regenerative braking counted, against about 30 percent for petrol."}, {"t": "87 to 91 percent", "r": "Yes. The US Department of Energy counts regenerative braking in that figure, against about 30 percent for petrol. The motor, inverter and battery each keep a small toll."}],
      hint: "Hold the pedal and roll down on the motor's drag.",
      alt: "The whole car on a gentle hill. Coasting down, the battery charge visibly grows.",
      labels: [
        { id: "gain", text: "battery", at: [1500, 1015], off: [160, 120], live: "batt-pct" }
      ] },
    { id: "say", ok: 1, touch: "none", marker: [340, 1240],
      region: { c: [1300, 800], e: [2400, 1300] }, regionPhone: { c: [1383, 780], e: [1980, 1100] }, spot: false, whole: true,
      q: "In one breath, how does braking pay you back?", closing: "Now think: what happens on a long downhill with a full battery?",
      opts: [{"t": "Pads make heat for the battery", "r": "Heat is the waste we avoided. Braking spins the motor, the motor pushes current to the battery, and that push is the brake."}, {"t": "Motor pushes current back", "r": "Yes. Braking spins the motor, the motor pushes current back to the battery, and that push is the brake. The stop you just made partly pays for the next start."}, {"t": "The battery pushes the wheel", "r": "That is driving. Braking runs it in reverse: the wheel spins the motor, the motor pushes current into the battery, and that push is the brake."}],
      hint: "Last question to carry away: what happens on a long downhill with a full battery?",
      alt: "The whole car with the energy's journey drawn as a cable through every stop.",
      labels: [] }
  ]
};
