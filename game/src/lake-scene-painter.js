// Dawnledger Lake — the painter. Layered dawn scenery, the dock and angler, and every fish shape,
// all drawn with canvas paths at render time. No image files anywhere in the game.

export const VIEW = { width: 1280, height: 480, waterY: 202, dockX: 236, dockY: 202 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

// Sky palette keyframes across the fishing day: first light, morning, bright noon, golden dusk.
const SKY_KEYS = [
  { at: 0.0, top: '#2e4a7a', mid: '#e88a5a', low: '#ffd9a0', sun: '#fff3c4', sunY: 168 },
  { at: 0.35, top: '#4a90c4', mid: '#a8d4e8', low: '#fdeecb', sun: '#fff8dc', sunY: 74 },
  { at: 0.7, top: '#3a7fc1', mid: '#9fd0ea', low: '#eaf6fb', sun: '#ffffff', sunY: 52 },
  { at: 1.0, top: '#3a3568', mid: '#d96a4e', low: '#ffb36b', sun: '#ffe0a8', sunY: 176 },
];

export function skyPaletteAt(dayProgress) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (dayProgress >= SKY_KEYS[i].at && dayProgress <= SKY_KEYS[i + 1].at) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = b.at > a.at ? (dayProgress - a.at) / (b.at - a.at) : 0;
  return {
    top: mixColor(a.top, b.top, t), mid: mixColor(a.mid, b.mid, t),
    low: mixColor(a.low, b.low, t), sun: mixColor(a.sun, b.sun, t), sunY: lerp(a.sunY, b.sunY, t),
  };
}

export function paintDawnSkySunAndClouds(ctx, view) {
  const { width, waterY } = VIEW;
  const pal = skyPaletteAt(view.dayProgress);
  const grad = ctx.createLinearGradient(0, 0, 0, waterY);
  grad.addColorStop(0, pal.top); grad.addColorStop(0.55, pal.mid); grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, waterY + 2);

  // The sun and its halo, travelling the day arc over the far shore.
  const sunX = lerp(880, 1060, view.dayProgress);
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 4, sunX, pal.sunY, 150);
  halo.addColorStop(0, 'rgba(255,240,190,0.85)');
  halo.addColorStop(0.35, 'rgba(255,200,120,0.35)');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, pal.sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, pal.sunY, 30, 0, Math.PI * 2); ctx.fill();
  view.sunX = sunX; view.sunY = pal.sunY;

  // Slow drifting dawn clouds, warm underneath.
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 213 + view.time * (3 + i)) % (width + 260)) - 130;
    const cy = 30 + (i % 3) * 34 + Math.sin(view.time * 0.2 + i) * 3;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.fillStyle = 'rgba(255,244,230,0.75)';
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,170,110,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 14 * s, 52 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // A skein of dawn birds crossing now and then.
  ctx.strokeStyle = 'rgba(30,40,60,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((view.time * 22 + i * 46) % (width + 200)) - 100;
    const by = 52 + i * 13 + Math.sin(view.time * 2 + i * 1.7) * 4;
    const flap = Math.sin(view.time * 9 + i * 2.1) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 9, by - flap);
    ctx.stroke();
  }
}

export function paintMountainRidgesAndMist(ctx, view) {
  const { width, waterY } = VIEW;
  const ridges = [
    { base: waterY - 6, amp: 96, color: 'rgba(96,110,160,0.55)', seed: 1.7, snow: true },
    { base: waterY - 2, amp: 64, color: 'rgba(70,96,128,0.75)', seed: 4.2, snow: false },
    { base: waterY + 2, amp: 38, color: 'rgba(44,80,84,0.92)', seed: 8.9, snow: false },
  ];
  for (const ridge of ridges) {
    ctx.fillStyle = ridge.color;
    ctx.beginPath();
    ctx.moveTo(0, waterY + 4);
    for (let x = 0; x <= width; x += 16) {
      const y = ridge.base - ridge.amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + ridge.seed) * Math.cos(x * 0.0016 + ridge.seed * 2)));
      ctx.lineTo(x, y);
      if (ridge.snow && y < ridge.base - ridge.amp * 0.86) {
        ctx.save(); ctx.fillStyle = 'rgba(255,250,240,0.9)';
        ctx.beginPath(); ctx.moveTo(x - 14, y + 16); ctx.lineTo(x, y - 2); ctx.lineTo(x + 14, y + 16);
        ctx.lineTo(x + 5, y + 10); ctx.lineTo(x, y + 15); ctx.lineTo(x - 6, y + 9); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = ridge.color;
      }
    }
    ctx.lineTo(width, waterY + 4); ctx.closePath(); ctx.fill();
  }
  // Mist ribbons sliding over the far shore.
  for (let i = 0; i < 3; i++) {
    const my = waterY - 26 + i * 12;
    const drift = Math.sin(view.time * 0.11 + i * 2.4) * 60;
    const grad = ctx.createLinearGradient(0, my - 12, 0, my + 12);
    grad.addColorStop(0, 'rgba(255,246,235,0)');
    grad.addColorStop(0.5, `rgba(255,246,235,${0.34 - i * 0.07})`);
    grad.addColorStop(1, 'rgba(255,246,235,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(drift - 80, my - 12, width + 160, 24);
  }
}

function paintOnePineTree(ctx, x, baseY, height, shade) {
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(x - 2, baseY - height * 0.16, 4, height * 0.16);
  ctx.fillStyle = shade;
  for (let tier = 0; tier < 3; tier++) {
    const w = height * (0.42 - tier * 0.1);
    const y = baseY - height * (0.14 + tier * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - height * 0.42); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

export function paintPineShoreAndReeds(ctx, view) {
  const { waterY } = VIEW;
  // Far pine shore on the right, near pines framing the left behind the dock.
  for (let i = 0; i < 26; i++) {
    const x = 700 + i * 24 + Math.sin(i * 7.3) * 7;
    paintOnePineTree(ctx, x, waterY + 3, 44 + ((i * 37) % 30), i % 2 ? '#1f4a3e' : '#27594a');
  }
  for (let i = 0; i < 7; i++) {
    paintOnePineTree(ctx, 12 + i * 30, waterY + 4, 86 - i * 7, i % 2 ? '#173d33' : '#1f4a3e');
  }
  paintOnePineTree(ctx, 1252, waterY + 4, 96, '#173d33');
  paintOnePineTree(ctx, 1216, waterY + 4, 72, '#1f4a3e');
  // Swaying reeds at the water's edge.
  ctx.strokeStyle = '#2e6b4f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = 300 + i * 44 + Math.sin(i * 3.1) * 9;
    if (x > 690 && x < 1180) continue;
    const sway = Math.sin(view.time * 1.4 + i * 1.3) * 4;
    const h = 30 + ((i * 29) % 22);
    ctx.beginPath(); ctx.moveTo(x, waterY + 8);
    ctx.quadraticCurveTo(x + sway * 0.4, waterY - h * 0.6, x + sway, waterY - h); ctx.stroke();
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.ellipse(x + sway, waterY - h - 4, 3, 8, sway * 0.02, 0, Math.PI * 2); ctx.fill();
  }
}

export function paintLakeDepthsLightRaysAndFloor(ctx, view) {
  const { width, height, waterY } = VIEW;
  const depth = ctx.createLinearGradient(0, waterY, 0, height);
  depth.addColorStop(0, '#3d9db8');
  depth.addColorStop(0.35, '#22779b');
  depth.addColorStop(0.75, '#14506e');
  depth.addColorStop(1, '#0c3550');
  ctx.fillStyle = depth;
  ctx.fillRect(0, waterY, width, height - waterY);

  // Sun glitter path on the surface, shimmering dashes under the sun.
  if (view.sunX) {
    for (let i = 0; i < 46; i++) {
      const gy = waterY + 4 + (i % 9) * 5;
      const spread = 26 + (i % 9) * 22;
      const gx = view.sunX + Math.sin(i * 12.9898) * spread + Math.sin(view.time * 2.4 + i * 2.7) * 9;
      ctx.fillStyle = `rgba(255,226,160,${0.5 - (i % 9) * 0.045})`;
      ctx.beginPath(); ctx.ellipse(gx, gy, 13 - (i % 5), 1.8, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // God rays slanting into the depths.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const rx = 420 + i * 140 + Math.sin(view.time * 0.3 + i) * 16;
    const grad = ctx.createLinearGradient(rx, waterY, rx + 90, height);
    grad.addColorStop(0, 'rgba(255,240,190,0.13)');
    grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx, waterY); ctx.lineTo(rx + 44, waterY); ctx.lineTo(rx + 150, height); ctx.lineTo(rx + 40, height);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Sandy-silt floor, rocks, weed beds and rising bubbles.
  ctx.fillStyle = '#8a7a52';
  ctx.beginPath(); ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 32) ctx.lineTo(x, height - 16 - Math.sin(x * 0.011) * 7 - Math.cos(x * 0.004) * 5);
  ctx.lineTo(width, height); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(60,70,80,0.85)';
  for (let i = 0; i < 12; i++) {
    const rx = 60 + i * 108 + Math.sin(i * 5.7) * 22;
    const ry = height - 14 - ((i * 23) % 12);
    ctx.beginPath(); ctx.ellipse(rx, ry, 20 + (i % 3) * 9, 10 + (i % 4) * 3, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,140,96,0.8)'; ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 49 + Math.sin(i * 4.3) * 12;
    const sway = Math.sin(view.time * 1.1 + i * 1.9) * 7;
    const h = 34 + ((i * 41) % 46);
    ctx.beginPath(); ctx.moveTo(x, height - 10);
    ctx.bezierCurveTo(x + sway, height - h * 0.4, x - sway, height - h * 0.7, x + sway * 1.4, height - h);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,245,255,0.55)';
  for (let i = 0; i < 26; i++) {
    const bx = (i * 173) % width;
    const by = height - ((view.time * (14 + (i % 5) * 5) + i * 67) % (height - waterY - 20));
    ctx.beginPath(); ctx.arc(bx + Math.sin(view.time * 2 + i) * 3, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  // Depth-zone labels stencilled faintly on the water, so the zones read in screenshots.
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('SUNLIT SHALLOWS', width - 14, waterY + 34);
  ctx.fillText('REED MIDWATER', width - 14, waterY + 118);
  ctx.fillText('THE COLD DEEP', width - 14, waterY + 212);
  ctx.textAlign = 'left';
}

export function paintWaterSurfaceSkin(ctx, view) {
  const { width, waterY } = VIEW;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 8) {
    const y = waterY + Math.sin(x * 0.03 + view.time * 2.2) * 1.8 + Math.sin(x * 0.011 - view.time * 1.3) * 1.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 26) {
      const y = waterY + 10 + row * 11 + Math.sin(x * 0.02 + view.time * 1.7 + row * 2) * 1.6;
      if ((x / 26 + row) % 3 === 0) { ctx.moveTo(x, y); ctx.lineTo(x + 15, y); }
    }
    ctx.stroke();
  }
  // Lily pads with one pink bloom near the reeds.
  for (const [lx, s] of [[372, 1], [424, 0.75], [1150, 0.9], [1196, 0.65]]) {
    const ly = waterY + 6 + Math.sin(view.time * 1.6 + lx) * 1.6;
    ctx.fillStyle = '#2e7d4f';
    ctx.beginPath(); ctx.ellipse(lx, ly, 24 * s, 7 * s, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(lx, ly); ctx.fill();
  }
  ctx.fillStyle = '#f49ac1';
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(372 + Math.cos(a) * 6, waterY - 2 + Math.sin(a) * 3, 6, 4, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.arc(372, waterY - 2, 3.4, 0, Math.PI * 2); ctx.fill();
}

export function drawFishShape(ctx, fish, time, hooked = false) {
  const sp = fish.species;
  const [body, belly, fin, stripe] = sp.colors;
  const len = sp.length * (fish.scale || 1);
  const hgt = len * 0.34;
  const wag = Math.sin(time * (hooked ? 16 : 7) + fish.wagPhase) * (hooked ? 0.5 : 0.32);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.tilt || 0);
  ctx.scale(fish.dir, 1);
  // Forked tail, wagging.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -hgt * 0.62 + wag * hgt * 0.5);
  ctx.lineTo(-len * 0.62, wag * hgt * 0.28);
  ctx.lineTo(-len * 0.72, hgt * 0.62 + wag * hgt * 0.5);
  ctx.closePath(); ctx.fill();
  // Body: pointed snout, deep shoulder, tapered tail stock.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, body); bodyGrad.addColorStop(0.62, body); bodyGrad.addColorStop(1, belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.bezierCurveTo(len * 0.3, -hgt * 0.55, -len * 0.18, -hgt * 0.52, -len * 0.46, -hgt * 0.12);
  ctx.lineTo(-len * 0.46, hgt * 0.12);
  ctx.bezierCurveTo(-len * 0.18, hgt * 0.52, len * 0.3, hgt * 0.55, len * 0.52, 0);
  ctx.fill();
  // Back stripes and scale arcs.
  ctx.strokeStyle = stripe; ctx.lineWidth = Math.max(2, len * 0.045); ctx.globalAlpha = 0.55;
  for (let i = 0; i < 3; i++) {
    const sx = len * (0.16 - i * 0.2);
    ctx.beginPath(); ctx.moveTo(sx, -hgt * 0.42); ctx.quadraticCurveTo(sx - len * 0.07, 0, sx, hgt * 0.4); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Dorsal and pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.95, -len * 0.3, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.3, len * 0.08, -hgt * 0.44);
  ctx.fill();
  ctx.save();
  ctx.rotate(0.5 + wag * 0.4);
  ctx.beginPath(); ctx.ellipse(len * 0.12, hgt * 0.3, len * 0.16, hgt * 0.2, 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Gill curve, eye, mouth — and whiskers for the catfish.
  ctx.strokeStyle = stripe; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, Math.max(2.6, len * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, Math.max(1.5, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stripe; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.06, len * 0.06, 0.4, 2.4); ctx.stroke();
  if (sp.id === 'thunder-catfish') {
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.5, hgt * 0.08);
      ctx.quadraticCurveTo(len * 0.72, hgt * 0.2 * s, len * 0.86, hgt * 0.42 * s); ctx.stroke();
    }
  }
  if (sp.rarityRank >= 3) { // epic and legendary fish carry a soft aura
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    aura.addColorStop(0, sp.rarityRank >= 4 ? 'rgba(255,240,200,0.4)' : 'rgba(200,150,255,0.32)');
    aura.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function paintDockAnglerAndRod(ctx, view) {
  const { waterY } = VIEW;
  const deckY = waterY - 4;
  // Weathered dock planks on posts, a lantern, a creel basket and the ledger on a crate.
  ctx.fillStyle = '#5a4230';
  for (const px of [36, 120, 204, 262]) ctx.fillRect(px, deckY, 12, 74);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6844' : '#7a5a3a';
    ctx.fillRect(8 + i * 31, deckY - 9, 29, 10);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(8, deckY + 1, 278, 4);
  // Lantern post with a warm dawn glow.
  ctx.fillStyle = '#3d2c1e'; ctx.fillRect(272, deckY - 92, 6, 92);
  const glow = ctx.createRadialGradient(275, deckY - 100, 2, 275, deckY - 100, 52);
  glow.addColorStop(0, 'rgba(255,205,110,0.8)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(275, deckY - 100, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2118'; ctx.fillRect(264, deckY - 114, 22, 26);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(268, deckY - 110, 14, 18);
  // Creel basket and crate with the open ledger.
  ctx.fillStyle = '#a87c4a';
  ctx.beginPath(); ctx.moveTo(52, deckY - 9); ctx.lineTo(58, deckY - 38); ctx.lineTo(96, deckY - 38); ctx.lineTo(102, deckY - 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(55 + i * 2, deckY - 16 - i * 8); ctx.lineTo(99 - i * 2, deckY - 16 - i * 8); ctx.stroke(); }
  ctx.fillStyle = '#6b4e30'; ctx.fillRect(112, deckY - 34, 44, 25);
  ctx.fillStyle = '#f6ecd4'; ctx.fillRect(116, deckY - 40, 36, 9);
  ctx.strokeStyle = '#b09a72'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(134, deckY - 40); ctx.lineTo(134, deckY - 31); ctx.stroke();

  // The angler: straw hat, teal coat, orange scarf, leaning into the cast or the fight.
  const ax = 196, ay = deckY - 9;
  const lean = view.anglerLean || 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean * 0.06);
  ctx.strokeStyle = '#33414f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-13, -4); ctx.stroke();          // back leg
  ctx.beginPath(); ctx.moveTo(2, -46); ctx.lineTo(16, -4); ctx.stroke();           // front leg
  ctx.fillStyle = '#22303c';
  ctx.fillRect(-22, -7, 18, 7); ctx.fillRect(9, -7, 19, 7);                        // boots
  ctx.fillStyle = '#1f7a72';                                                        // coat
  ctx.beginPath();
  ctx.moveTo(-13, -96); ctx.quadraticCurveTo(14, -102, 15, -84);
  ctx.lineTo(11, -42); ctx.quadraticCurveTo(0, -36, -11, -42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f28c3c'; ctx.fillRect(-9, -100, 20, 8);                         // scarf
  ctx.fillStyle = '#f2c297';                                                        // head
  ctx.beginPath(); ctx.arc(3, -112, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c46a';                                                        // straw hat
  ctx.beginPath(); ctx.ellipse(3, -121, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3, -126, 13, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c85a1e'; ctx.fillRect(-10, -124, 26, 4);
  ctx.fillStyle = '#22303c';
  ctx.beginPath(); ctx.arc(10, -112, 2, 0, Math.PI * 2); ctx.fill();               // eye
  // Arms reaching to the rod grip; the grip point is returned for the line.
  const gripX = 34 + lean * 6, gripY = -78 - (view.rodLift || 0) * 10;
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8, -90); ctx.quadraticCurveTo(24, -82, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -84); ctx.quadraticCurveTo(18, -72, gripX - 9, gripY + 7); ctx.stroke();
  ctx.fillStyle = '#f2c297';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 9, gripY + 7, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod: a tapered curve that bends harder as tension climbs; tip point feeds the line.
  const grip = { x: ax + 34 + lean * 6, y: ay - 78 - (view.rodLift || 0) * 10 };
  const angle = view.rodAngle ?? -0.72;
  const rodLen = 168;
  const bend = (view.rodBend || 0) * 46;
  const tip = {
    x: grip.x + Math.cos(angle) * rodLen - bend * 0.55,
    y: grip.y + Math.sin(angle) * rodLen + bend * 0.75,
  };
  const mid = {
    x: grip.x + Math.cos(angle) * rodLen * 0.55 - bend * 0.18,
    y: grip.y + Math.sin(angle) * rodLen * 0.55 + bend * 0.2,
  };
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - Math.cos(angle) * 26, grip.y - Math.sin(angle) * 26);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.quadraticCurveTo((mid.x + tip.x) / 2, (mid.y + tip.y) / 2, tip.x, tip.y); ctx.stroke();
  // Reel drum under the grip.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d14';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 4, 0, Math.PI * 2); ctx.fill();
  return { grip, tip };
}

export function paintFishingLine(ctx, tip, lure, sag, strain) {
  ctx.strokeStyle = strain > 0.75 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = strain > 0.75 ? 2.4 : 1.8;
  const midX = (tip.x + lure.x) / 2;
  const midY = (tip.y + lure.y) / 2 + sag;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, lure.x, lure.y);
  ctx.stroke();
}

export function paintBobberAndLure(ctx, lure, time, biteFlash) {
  const bob = Math.sin(time * 3.2) * 2;
  ctx.save();
  ctx.translate(lure.x, lure.y + (lure.inWater ? bob : 0));
  if (lure.inWater) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    const r = 12 + Math.sin(time * 2.6) * 4 + (biteFlash ? 10 : 0);
    ctx.beginPath(); ctx.ellipse(0, 3, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 3, r * 1.7, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e8452c';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#8a2c1c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.arc(0, -10, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (biteFlash) {
    ctx.save();
    ctx.translate(lure.x + 20, lure.y - 34 + Math.sin(time * 10) * 3);
    ctx.fillStyle = '#ffd24a';
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a3c00';
    ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  }
}

export function paintSplashParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = `rgba(235,250,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

export function paintRainStreaks(ctx, view) {
  ctx.strokeStyle = 'rgba(210,230,250,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = (i * 149 + view.time * 260) % (VIEW.width + 60) - 30;
    const y = (i * 83 + view.time * 520) % VIEW.waterY;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
}
