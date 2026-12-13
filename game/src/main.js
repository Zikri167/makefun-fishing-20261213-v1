// Dawnledger Lake — the shell: canvas fitting, keyboard and mouse, the frame loop,
// sound-cue dispatch, and screenshot staging that arranges real game state for the camera.

import { DawnledgerFishingDay } from './fishing-simulation.js';
import { LakeSoundboard } from './synth-soundboard.js';
import {
  VIEW, paintDawnSkySunAndClouds, paintMountainRidgesAndMist, paintPineShoreAndReeds,
  paintLakeDepthsLightRaysAndFloor, paintWaterSurfaceSkin, paintDockAnglerAndRod,
  paintFishingLine, paintBobberAndLure, paintSplashParticles, paintRainStreaks, drawFishShape,
} from './lake-scene-painter.js';
import {
  paintTopQuotaBar, paintBottomControlStrip, paintAimGuideAndPowerMeter,
  paintTensionMeterAndFightCard, paintCatchResultCard, paintMessageToast,
  paintSidePanels, paintTitleScreen, paintDayEndSummary, paintPausedVeil,
} from './hud-panels-and-ledger.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shotScene = params.get('shot');

const game = new DawnledgerFishingDay(seed);
const soundboard = new LakeSoundboard();
const input = { holding: false, raise: 0, sink: 0 };
let shopClickRects = null;
let lastStatusText = '';

// Screenshot staging: arrange genuine simulation state (a hooked sturgeon, a filled
// ledger, a finished day) and hold it still so the render is a true frame of the game.
if (shotScene === 'fight') game.stageFightScene();
else if (shotScene === 'ledger') game.stageLedgerAndShopScene();
else if (shotScene === 'summary') game.stageSummaryScene();
else game.stageTitleScene();
if (shotScene) game.time = 7.3;

function fitCanvasToWindow() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

function viewTransform() {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  return {
    scale,
    offsetX: (canvas.width - VIEW.width * scale) / 2,
    offsetY: (canvas.height - VIEW.height * scale) / 2,
  };
}

function pointerToLake(event) {
  const rect = canvas.getBoundingClientRect();
  const { scale, offsetX, offsetY } = viewTransform();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

function dispatchSoundEvents() {
  for (const event of game.events.splice(0)) {
    if (event === 'whoosh') soundboard.playCastWhoosh();
    else if (event === 'splash') soundboard.playLureSplash(false);
    else if (event === 'splashBig') soundboard.playLureSplash(true);
    else if (event === 'bite') soundboard.playBitePlip();
    else if (event === 'hook') soundboard.playHookSet();
    else if (event === 'reel') soundboard.playReelClicks(game.hooked ? game.hooked.tension / 112 : 0.3);
    else if (event === 'creak') soundboard.playLineStrainCreak();
    else if (event === 'snap') soundboard.playLineSnap();
    else if (event.startsWith('chime:')) soundboard.playCatchChime(Number(event.slice(6)) || 0);
    else if (event === 'coins') soundboard.playCoinClink();
    else if (event === 'shopBell') soundboard.playShopBell();
    else if (event === 'hornWin') soundboard.playDayEndHorn(true);
    else if (event === 'hornLose') soundboard.playDayEndHorn(false);
    else if (event === 'birdsong') soundboard.playDawnBirdsong();
  }
}

function rodPoseForPhase() {
  switch (game.phase) {
    case 'charging': return { rodAngle: game.aimAngle - game.chargePower * 0.55, rodBend: game.chargePower * 0.5, anglerLean: -game.chargePower, rodLift: 0 };
    case 'casting': return { rodAngle: -0.45, rodBend: 0.12, anglerLean: 0.7, rodLift: 0.4 };
    case 'waiting': case 'bite': return { rodAngle: -0.62, rodBend: game.phase === 'bite' ? 0.42 : 0.14, anglerLean: 0.25, rodLift: 0.15 };
    case 'fight': {
      const tension = game.hooked ? game.hooked.tension / 112 : 0;
      return { rodAngle: -0.85 + tension * 0.3, rodBend: 0.25 + tension * 0.95, anglerLean: -0.4 - tension * 0.5, rodLift: input.holding ? 1 : 0.3 };
    }
    case 'caught': return { rodAngle: -1.05, rodBend: 0.2, anglerLean: 0.4, rodLift: 1 };
    default: return { rodAngle: game.aimAngle, rodBend: 0.08, anglerLean: 0.1, rodLift: 0 };
  }
}

function paintWholeLakeFrame() {
  const { scale, offsetX, offsetY } = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  const view = {
    time: game.time,
    dayProgress: game.phase === 'title' ? 0.02 : game.dayProgress,
    ...rodPoseForPhase(),
  };
  paintDawnSkySunAndClouds(ctx, view);
  paintMountainRidgesAndMist(ctx, view);
  paintLakeDepthsLightRaysAndFloor(ctx, view);
  for (const fish of game.ambientFish) drawFishShape(ctx, fish, game.time, !!fish.hooked);
  paintWaterSurfaceSkin(ctx, view);
  paintPineShoreAndReeds(ctx, view);

  // A fish leaping clear of the surface, arc and all, on the title and summary scenes.
  const jumper = game.jumpingFish;
  if ((game.phase === 'title' || game.phase === 'summary') && jumper.t < 1) {
    const arcY = VIEW.waterY - Math.sin(jumper.t * Math.PI) * 92;
    drawFishShape(ctx, {
      species: jumper.species, x: jumper.x, y: arcY, dir: 1, scale: 1.35,
      wagPhase: 0.6, tilt: Math.cos(jumper.t * Math.PI) * -0.65,
    }, game.time, false);
  }

  const { tip } = paintDockAnglerAndRod(ctx, view);
  const lineOut = ['casting', 'waiting', 'bite', 'fight'].includes(game.phase);
  if (lineOut) {
    const strain = game.hooked ? game.hooked.tension / 112 : 0.12;
    const sag = game.phase === 'fight' ? 4 : 34;
    paintFishingLine(ctx, tip, game.lure, sag, strain);
    if (game.phase !== 'fight') paintBobberAndLure(ctx, game.lure, game.time, game.phase === 'bite');
  } else if (game.phase === 'aim' || game.phase === 'charging') {
    const dangling = { x: tip.x + 6, y: tip.y + 52 + Math.sin(game.time * 2.2) * 4, inWater: false };
    paintFishingLine(ctx, tip, dangling, 2, 0);
    paintBobberAndLure(ctx, dangling, game.time, false);
  }
  paintSplashParticles(ctx, game.particles || []);
  if (game.weather.name === 'Silver Drizzle' && game.phase !== 'title') paintRainStreaks(ctx, view);
  if (game.weather.tint) { ctx.fillStyle = game.weather.tint; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }

  paintAimGuideAndPowerMeter(ctx, game);
  if (game.phase !== 'title') paintTopQuotaBar(ctx, game);
  paintTensionMeterAndFightCard(ctx, game);
  paintCatchResultCard(ctx, game);
  paintMessageToast(ctx, game);
  shopClickRects = paintSidePanels(ctx, game);
  if (game.phase === 'title') paintTitleScreen(ctx, game);
  if (game.phase === 'summary') paintDayEndSummary(ctx, game);
  paintBottomControlStrip(ctx, game, soundboard.muted);
  if (game.paused) paintPausedVeil(ctx);

  const statusText = `${game.phase}. ${game.catchLedger.length} fish caught, ${game.coinsEarnedToday} of 160 quota coins. ${game.message}`;
  if (statusText !== lastStatusText) { lastStatusText = statusText; statusLine.textContent = statusText; }
}

let previousStamp = performance.now();
function frameLoop(stamp) {
  const dt = Math.min(0.05, (stamp - previousStamp) / 1000);
  previousStamp = stamp;
  if (!shotScene) game.update(dt, input);
  else { game.time += dt * 0.25; game.updateParticles(dt); }
  dispatchSoundEvents();
  paintWholeLakeFrame();
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);

// ---- keyboard and mouse ---------------------------------------------------

function togglePanel(name) {
  game.panel = game.panel === name ? null : name;
  if (game.panel === 'shop') soundboard.playShopBell();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  soundboard.wakeAudioOnFirstGesture();
  if (key === ' ' || key === 'enter') { input.holding = true; game.pressAction(); }
  else if (key === 'arrowleft' || key === 'a') game.nudgeAimWithKeys(-0.045, 0);
  else if (key === 'arrowright' || key === 'd') game.nudgeAimWithKeys(0.045, 0);
  else if (key === 'arrowup' || key === 'w') input.raise = 1;
  else if (key === 'arrowdown' || key === 's') input.sink = 1;
  else if (key === 'l' || key === 'tab') { event.preventDefault(); togglePanel('ledger'); }
  else if (key === 'b') togglePanel('shop');
  else if (key === 'p' || key === 'escape') game.paused = !game.paused;
  else if (key === 'm') soundboard.toggleMute();
  else if (['1', '2', '3'].includes(key) && game.panel === 'shop') {
    game.buyUpgrade(['rod', 'lure', 'line'][Number(key) - 1]);
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { input.holding = false; game.releaseAction(); }
  else if (key === 'arrowup' || key === 'w') input.raise = 0;
  else if (key === 'arrowdown' || key === 's') input.sink = 0;
});

canvas.addEventListener('pointermove', (event) => {
  const point = pointerToLake(event);
  game.setAimFromPointer(point.x, point.y);
});

canvas.addEventListener('pointerdown', (event) => {
  soundboard.wakeAudioOnFirstGesture();
  const point = pointerToLake(event);
  if (game.panel === 'shop' && shopClickRects) {
    const hit = shopClickRects.find((r) => point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h);
    if (hit) { game.buyUpgrade(hit.id); return; }
  }
  input.holding = true;
  game.setAimFromPointer(point.x, point.y);
  game.pressAction();
});

window.addEventListener('pointerup', () => {
  if (input.holding) { input.holding = false; game.releaseAction(); }
});
