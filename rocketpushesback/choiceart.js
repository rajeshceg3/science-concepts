// Picture cards for the answer choices: each choice is a small ink drawing,
// so a child reads the scene, not a list. Canvas is 150 x 100 CSS px.
export function drawChoiceArt(canvas, key, pal) {
  const ctx = canvas.getContext('2d');
  const W = 150, H = 100;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(75, 50); ctx.scale(1.2, 1.2); ctx.translate(-75, -50);
  const C = pal;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (x0, y0, x1, y1, color, w, dash) => { ctx.save(); ctx.strokeStyle = color || C.ink; ctx.lineWidth = w || 2; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };
  const arrow = (x0, y0, x1, y1, color, w, dash) => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    line(x0, y0, x1, y1, color, w || 2.6, dash);
    line(x1, y1, x1 - 9 * Math.cos(a - 0.5), y1 - 9 * Math.sin(a - 0.5), color, w || 2.6);
    line(x1, y1, x1 - 9 * Math.cos(a + 0.5), y1 - 9 * Math.sin(a + 0.5), color, w || 2.6);
  };
  const puff = (x, y, r, fill) => { ctx.save(); ctx.fillStyle = fill || C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); };
  const gas = (x, y, dir, n, spread) => { for (let i = 0; i < n; i++) puff(x + dir * (i * (spread || 9)), y + (i % 2 ? 3 : -3), 3 + i * 0.7, i === 0 ? C.coral : C.paper); };
  // rocket facing right when dir = 1; (x, y) is the middle of the body
  const rocket = (x, y, dir, s) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * (s || 1), s || 1);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.moveTo(-14, -7); ctx.lineTo(8, -7); ctx.quadraticCurveTo(20, 0, 8, 7); ctx.lineTo(-14, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coral; ctx.beginPath(); ctx.moveTo(-14, -7); ctx.lineTo(-20, -14); ctx.lineTo(-6, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 7); ctx.lineTo(-20, 14); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.sky; ctx.beginPath(); ctx.arc(3, 0, 3.2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  const balloon = (x, y, dir) => {
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.fillStyle = C.coral;
    ctx.beginPath(); ctx.ellipse(x, y, 17, 13, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dir * 16, y - 4); ctx.lineTo(x + dir * 24, y - 1); ctx.lineTo(x + dir * 24, y + 3); ctx.lineTo(x + dir * 16, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  const stopBar = (x, y) => { line(x, y - 18, x, y + 18, C.ink, 5); };
  const cross = (x, y, r) => { line(x - r, y - r, x + r, y + r, C.coral, 3); line(x - r, y + r, x + r, y - r, C.coral, 3); };
  const person = (x, y, dir) => {
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.fillStyle = C.clay;
    ctx.beginPath(); ctx.arc(x, y - 22, 6, 0, 7); ctx.fill(); ctx.stroke();
    line(x, y - 16, x, y + 2, C.ink, 2.6); line(x, y - 10, x + dir * 12, y - 12, C.ink, 2.4); line(x, y + 2, x - 6, y + 14, C.ink, 2.6); line(x, y + 2, x + 6, y + 14, C.ink, 2.6);
    ctx.restore();
  };
  const ice = (y) => { line(8, y, 142, y, C.sky, 3); };
  const ball = (x, y) => puff(x, y, 6, C.coral);
  const stars = (pts) => pts.forEach(([x, y]) => { ctx.save(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); ctx.restore(); });
  switch (key) {
    case 'balloonOpp': balloon(80, 48, 1); gas(112, 49, 1, 3, 10); arrow(62, 82, 24, 82, C.sky); break;
    case 'balloonSame': balloon(80, 48, 1); gas(112, 49, 1, 3, 10); arrow(70, 82, 122, 82, C.sky); break;
    case 'balloonUp': balloon(75, 62, 1); gas(107, 63, 1, 2, 10); arrow(75, 40, 75, 8, C.sky); break;
    case 'rocketGas': rocket(95, 50, 1, 1.3); gas(70, 50, -1, 4, 11); break;
    case 'rocketLight': rocket(75, 62, 1, 1.1); arrow(40, 40, 40, 12, C.sky, 2); arrow(112, 40, 112, 12, C.sky, 2); line(55, 78, 20, 90, C.coral, 3); break;
    case 'rocketRopes': rocket(75, 70, 1, 1); ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(60, 56); ctx.bezierCurveTo(40, 40, 70, 28, 52, 8); ctx.moveTo(90, 56); ctx.bezierCurveTo(110, 40, 80, 28, 100, 8); ctx.stroke(); ctx.restore(); break;
    case 'pushExhaust': rocket(104, 50, 1, 1.15); gas(62, 50, -1, 3, 11); arrow(70, 78, 112, 78, C.sky); break;
    case 'pushAir': rocket(98, 40, 1, 1); for (let i = 0; i < 9; i++) puff(18 + (i % 3) * 18, 62 + Math.floor(i / 3) * 12, 2.4, C.paper); arrow(24, 52, 64, 52, C.sky, 2); break;
    case 'rocketStops': rocket(50, 50, 1, 1.1); stopBar(118, 50); cross(118, 50, 8); break;
    case 'pairFwd': rocket(100, 42, 1, 1.1); gas(60, 42, -1, 3, 11); arrow(62, 78, 22, 78, C.ink); arrow(88, 78, 128, 78, C.sky); break;
    case 'pairNone': rocket(100, 42, 1, 1.1); gas(60, 42, -1, 3, 11); cross(100, 78, 7); break;
    case 'pairSlow': rocket(100, 42, 1, 1.1); gas(60, 42, -1, 3, 11); arrow(130, 78, 96, 78, C.ink); break;
    case 'coastOn': rocket(40, 46, 1, 1); arrow(66, 46, 140, 46, C.sky, 2.6, [2, 6]); stars([[20, 14], [70, 80], [120, 20], [100, 84], [40, 82]]); break;
    case 'coastStop': rocket(40, 50, 1, 1); arrow(66, 50, 100, 50, C.sky, 2.6); stopBar(118, 50); break;
    case 'coastBack': rocket(110, 40, 1, 0.9); ctx.save(); ctx.strokeStyle = C.sky; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(130, 56); ctx.quadraticCurveTo(75, 96, 22, 60); ctx.stroke(); ctx.restore(); arrow(30, 66, 18, 56, C.sky, 2.6); puff(18, 44, 5, C.paper); break;
    case 'bothFaster': rocket(86, 28, 1, 0.9); gas(56, 28, -1, 4, 9); arrow(112, 28, 142, 28, C.sky); rocket(86, 74, 1, 0.9); gas(56, 74, -1, 2, 9); arrow(112, 74, 142, 74, C.sky); break;
    case 'onlyOne': rocket(86, 28, 1, 0.9); gas(56, 28, -1, 4, 9); arrow(112, 28, 142, 28, C.sky); rocket(86, 74, 1, 0.9); gas(56, 74, -1, 2, 9); cross(130, 74, 6); break;
    case 'neitherMoves': rocket(86, 28, 1, 0.9); gas(56, 28, -1, 4, 9); cross(130, 28, 6); rocket(86, 74, 1, 0.9); gas(56, 74, -1, 2, 9); cross(130, 74, 6); break;
    case 'skateBack': ice(86); person(78, 72, 1); ball(106, 52); arrow(116, 52, 142, 52, C.ink); arrow(60, 30, 24, 30, C.sky); break;
    case 'skateStill': ice(86); person(78, 72, 1); ball(106, 52); arrow(116, 52, 142, 52, C.ink); cross(40, 40, 7); break;
    case 'skateFwd': ice(86); person(60, 72, 1); ball(88, 52); arrow(98, 52, 126, 52, C.ink); arrow(66, 30, 104, 30, C.sky); break;
    default: break;
  }
}
