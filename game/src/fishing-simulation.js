// Dawnledger Lake — the simulation: one fishing day against a coin quota, cast by cast.
// Phases run title -> aim -> charge -> cast -> wait -> bite -> fight -> caught, with the ledger,
// the tackle shop and the day-end summary layered over the same living lake.

import { makeSeededRandom, SPECIES_BOOK, DEPTH_ZONES, WEATHER_MOODS, TACKLE_SHELF, rollCatchWeight, coinValueForCatch } from './rng-and-species.js';
import { VIEW } from './lake-scene-painter.js';

export const DAY_LENGTH_SECONDS = 180;
export const DAY_QUOTA_COINS = 160;

export class DawnledgerFishingDay {
  constructor(seed = 20261213) {
    this.seed = seed;
    this.rng = makeSeededRandom(seed);
    this.phase = 'title';
    this.panel = null;               // null | 'ledger' | 'shop'
    this.paused = false;
    this.time = 0;
    this.events = [];                // sound cues drained by the shell each frame
    this.resetDayLedger();
    this.stockTheLakeWithFish();
    this.resetCastToDock();
    this.jumpingFish = { species: SPECIES_BOOK[4], t: 0.35, x: 820 };
    this.message = '';
    this.messageTimer = 0;
  }

  resetDayLedger() {
    this.daySecondsLeft = DAY_LENGTH_SECONDS;
    this.coinsInPurse = 0;
    this.coinsEarnedToday = 0;
    this.catchLedger = [];           // {species, weightKg, coins, zoneName, clockLabel}
    this.speciesCollection = new Set();
    this.upgradeTiers = { rod: 0, lure: 0, line: 0 };
    this.weatherIndex = 0;
    this.weatherTimer = 42;
    this.bestCatch = null;
    this.castsMade = 0;
    this.fishLost = 0;
  }

  get dayProgress() { return 1 - this.daySecondsLeft / DAY_LENGTH_SECONDS; }
  get weather() { return WEATHER_MOODS[this.weatherIndex % WEATHER_MOODS.length]; }
  get quotaMet() { return this.coinsEarnedToday >= DAY_QUOTA_COINS; }

  clockLabelForNow() {
    const minutes = 5 * 60 + 40 + this.dayProgress * (13 * 60 + 20); // 05:40 first light to 19:00 dusk
    const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  stockTheLakeWithFish() {
    this.ambientFish = [];
    const weights = [16, 14, 8, 7, 4, 10, 3, 1.4, 0.5];
    for (let i = 0; i < 15; i++) {
      let roll = this.rng.next() * weights.reduce((a, b) => a + b, 0);
      let species = SPECIES_BOOK[0];
      for (let s = 0; s < SPECIES_BOOK.length; s++) { roll -= weights[s]; if (roll <= 0) { species = SPECIES_BOOK[s]; break; } }
      this.ambientFish.push(this.makeAmbientFish(species));
    }
  }

  makeAmbientFish(species) {
    const zone = DEPTH_ZONES[species.zone];
    const depthFrac = this.rng.range(zone.top + 0.04, zone.bottom - 0.03);
    return {
      species,
      x: this.rng.range(330, 1210),
      y: VIEW.waterY + depthFrac * (VIEW.height - VIEW.waterY - 26),
      homeY: VIEW.waterY + depthFrac * (VIEW.height - VIEW.waterY - 26),
      dir: this.rng.chance(0.5) ? 1 : -1,
      speed: species.speed * this.rng.range(0.6, 1.05),
      wagPhase: this.rng.range(0, Math.PI * 2),
      scale: this.rng.range(0.8, 1.25),
      tilt: 0,
      interest: 0,
    };
  }

  resetCastToDock() {
    this.aimAngle = -0.78;
    this.aimDistance = 0.62;         // 0..1 across the lake, set by the mouse
    this.chargePower = 0;
    this.lure = { x: 300, y: 96, vx: 0, vy: 0, inWater: false };
    this.biteCountdown = 0;
    this.biteWindowLeft = 0;
    this.interestedFish = null;
    this.hooked = null;
    this.lastCatchCard = null;
    this.castTimer = 0;
  }

  startTheDay() {
    this.rng = makeSeededRandom(this.seed);
    this.resetDayLedger();
    this.stockTheLakeWithFish();
    this.resetCastToDock();
    this.phase = 'aim';
    this.panel = null;
    this.say('First light. Fill the ledger: earn 160 coins before dusk.');
    this.events.push('birdsong');
  }

  say(text, seconds = 3.2) { this.message = text; this.messageTimer = seconds; }

  // ---- player verbs -------------------------------------------------------

  setAimFromPointer(pointerX, pointerY) {
    if (this.phase !== 'aim' && this.phase !== 'charging') return;
    this.aimDistance = Math.min(1, Math.max(0.12, (pointerX - 300) / 900));
    this.aimAngle = Math.min(-0.35, Math.max(-1.15, -0.35 - (VIEW.waterY - pointerY) / 260));
  }

  nudgeAimWithKeys(dx, dy) {
    this.aimDistance = Math.min(1, Math.max(0.12, this.aimDistance + dx));
    this.aimAngle = Math.min(-0.35, Math.max(-1.15, this.aimAngle + dy));
  }

  pressAction() {
    if (this.paused) return;
    if (this.phase === 'title') { this.startTheDay(); return; }
    if (this.phase === 'summary') { this.startTheDay(); return; }
    if (this.phase === 'aim') { this.phase = 'charging'; this.chargePower = 0; this.chargeDir = 1; return; }
    if (this.phase === 'bite') { this.setTheHook(); return; }
    if (this.phase === 'caught') { this.finishCatchCard(); return; }
  }

  releaseAction() {
    if (this.phase === 'charging') this.launchTheCast();
  }

  launchTheCast() {
    const power = 0.35 + this.chargePower * 0.65;
    const reach = 330 + this.aimDistance * 820 * power;
    this.lure = {
      x: 318, y: 92,
      vx: (reach - 318) / 1.05,
      vy: -215 - this.chargePower * 150,
      inWater: false,
    };
    this.castTargetX = reach;
    this.castsMade++;
    this.phase = 'casting';
    this.castTimer = 0;
    this.events.push('whoosh');
  }

  setTheHook() {
    const fish = this.interestedFish || this.nearestFishToLure();
    if (!fish) { this.phase = 'waiting'; this.scheduleNextBite(); return; }
    const weightKg = rollCatchWeight(this.rng, fish.species);
    this.hooked = {
      fish, species: fish.species, weightKg,
      distance: Math.min(1, Math.max(0.3, (fish.x - 280) / 920)),
      tension: 46, stamina: 1, surgeTimer: this.rng.range(1.6, 3.2),
      surging: 0, dangerSeconds: 0, slackSeconds: 0,
    };
    fish.hooked = true;
    this.phase = 'fight';
    this.events.push('hook');
    this.say(`Hooked! A ${fish.species.name} — hold to reel, ease off when the line screams.`, 2.6);
    this.burstSplash(fish.x, VIEW.waterY, 16, 1);
  }

  nearestFishToLure() {
    let best = null, bestDist = 1e9;
    for (const fish of this.ambientFish) {
      const d = Math.hypot(fish.x - this.lure.x, fish.y - this.lure.y);
      if (d < bestDist) { bestDist = d; best = fish; }
    }
    return best;
  }

  scheduleNextBite() {
    const lureTier = this.upgradeTiers.lure;
    const base = this.rng.range(2.1, 4.4);
    this.biteCountdown = base / (this.weather.biteRate * (1 + lureTier * 0.28));
    // A fish from the lure's depth zone takes an interest and drifts over to inspect.
    const zone = this.lureDepthZone();
    const candidates = this.ambientFish.filter((f) => !f.hooked);
    const inZone = candidates.filter((f) => f.species.zone === zone);
    const pool = inZone.length && this.rng.chance(0.82) ? inZone : candidates;
    pool.sort((a, b) => Math.abs(a.x - this.lure.x) - Math.abs(b.x - this.lure.x));
    this.interestedFish = pool[0] || null;
    if (this.interestedFish && this.weather.hotZone === this.interestedFish.species.zone) {
      this.biteCountdown *= 0.75;
    }
  }

  lureDepthZone() {
    const frac = (this.lure.y - VIEW.waterY) / (VIEW.height - VIEW.waterY - 26);
    if (frac < DEPTH_ZONES[0].bottom) return 0;
    if (frac < DEPTH_ZONES[1].bottom) return 1;
    return 2;
  }

  landTheFish() {
    const { species, weightKg, fish } = this.hooked;
    const coins = coinValueForCatch(species, weightKg);
    const entry = {
      species, weightKg, coins,
      zoneName: DEPTH_ZONES[species.zone].name,
      clockLabel: this.clockLabelForNow(),
    };
    this.catchLedger.push(entry);
    this.speciesCollection.add(species.id);
    this.coinsInPurse += coins;
    this.coinsEarnedToday += coins;
    if (!this.bestCatch || coins > this.bestCatch.coins) this.bestCatch = entry;
    this.lastCatchCard = { ...entry, isNewSpecies: this.catchLedger.filter((c) => c.species.id === species.id).length === 1, timer: 3.4 };
    this.ambientFish = this.ambientFish.filter((f) => f !== fish);
    this.ambientFish.push(this.makeAmbientFish(this.rng.pick(SPECIES_BOOK.slice(0, 6))));
    this.hooked = null;
    this.phase = 'caught';
    this.events.push(`chime:${species.rarityRank}`, 'coins', 'splashBig');
    this.burstSplash(300, VIEW.waterY, 26, 1.5);
    if (this.quotaMet && !this.quotaAnnounced) {
      this.quotaAnnounced = true;
      this.say('Quota met! The ledger keeper will be pleased. Keep fishing for glory.', 4);
    }
  }

  loseTheFish(reason) {
    if (this.hooked) { this.hooked.fish.hooked = false; this.hooked = null; }
    this.fishLost++;
    this.phase = 'aim';
    this.resetCastToDock();
    this.say(reason, 3);
  }

  finishCatchCard() {
    this.lastCatchCard = null;
    this.phase = 'aim';
    this.resetCastToDock();
  }

  buyUpgrade(shelfId) {
    const shelf = TACKLE_SHELF.find((s) => s.id === shelfId);
    const tier = this.upgradeTiers[shelfId];
    if (!shelf || tier >= shelf.tiers.length - 1) return false;
    const cost = shelf.tiers[tier + 1].cost;
    if (this.coinsInPurse < cost) { this.say(`Not enough coins for the ${shelf.tiers[tier + 1].label}.`); return false; }
    this.coinsInPurse -= cost;
    this.upgradeTiers[shelfId]++;
    this.events.push('shopBell', 'coins');
    this.say(`${shelf.tiers[tier + 1].label} bought. ${shelf.blurb}.`);
    return true;
  }

  safeTensionBand() {
    const lineTier = this.upgradeTiers.line;
    return { low: 34 - lineTier * 5, high: 74 + lineTier * 5 };
  }

  burstSplash(x, y, count, power) {
    this.particles = this.particles || [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + this.rng.range(-14, 14), y,
        vx: this.rng.range(-70, 70) * power, vy: this.rng.range(-190, -60) * power,
        r: this.rng.range(1.6, 4.2), life: 1,
      });
    }
  }

  // ---- the tick ------------------------------------------------------------

  update(dt, input) {
    if (this.paused) return;
    this.time += dt;
    if (this.messageTimer > 0) this.messageTimer -= dt;
    this.updateParticles(dt);
    this.updateAmbientFish(dt);
    this.jumpingFish.t += dt * 0.42;
    if (this.jumpingFish.t > 1.6) {
      this.jumpingFish = { species: this.rng.pick(SPECIES_BOOK), t: 0, x: this.rng.range(560, 1120) };
      this.burstSplash(this.jumpingFish.x, VIEW.waterY, 10, 0.9);
    }

    if (this.phase === 'title' || this.phase === 'summary') return;

    // The day clock, the weather rolling through, and dusk ending it all.
    this.daySecondsLeft -= dt;
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 42;
      this.weatherIndex++;
      this.say(`Weather turns: ${this.weather.name}. ${DEPTH_ZONES[this.weather.hotZone].name} is waking up.`, 3.4);
      if (this.weather.name === 'Silver Drizzle') this.events.push('birdsong');
    }
    if (this.daySecondsLeft <= 0) {
      this.daySecondsLeft = 0;
      this.phase = 'summary';
      this.panel = null;
      this.events.push(this.quotaMet ? 'hornWin' : 'hornLose');
      return;
    }

    switch (this.phase) {
      case 'charging': {
        this.chargePower += this.chargeDir * dt * 0.85;
        if (this.chargePower >= 1) { this.chargePower = 1; this.chargeDir = -1; }
        if (this.chargePower <= 0) { this.chargePower = 0; this.chargeDir = 1; }
        break;
      }
      case 'casting': {
        this.castTimer += dt;
        this.lure.vy += 430 * dt;
        this.lure.vx += this.weather.wind * dt;
        this.lure.x += this.lure.vx * dt;
        this.lure.y += this.lure.vy * dt;
        if (this.lure.y >= VIEW.waterY && this.lure.vy > 0) {
          this.lure.y = VIEW.waterY + 4;
          this.lure.inWater = true;
          this.phase = 'waiting';
          this.events.push('splash');
          this.burstSplash(this.lure.x, VIEW.waterY, 18, 1.1);
          this.scheduleNextBite();
          this.say('Lure down. W/S or ↑/↓ to fish a deeper zone.', 2.4);
        }
        break;
      }
      case 'waiting': {
        // The lure sinks gently; the angler can raise or drop it through the zones.
        const sink = input.sink - input.raise;
        this.lure.y = Math.min(VIEW.height - 34, Math.max(VIEW.waterY + 12, this.lure.y + (7 + sink * 62) * dt));
        this.lure.x += Math.sin(this.time * 0.9) * 4 * dt;
        if (this.interestedFish) {
          const f = this.interestedFish;
          const dx = this.lure.x - f.x, dy = this.lure.y - f.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 34) { f.x += (dx / d) * f.speed * 1.15 * dt; f.y += (dy / d) * f.speed * 0.8 * dt; f.dir = dx >= 0 ? 1 : -1; }
          else { f.x += Math.sin(this.time * 2.4) * 9 * dt; f.y += Math.cos(this.time * 3.1) * 7 * dt; }
        }
        this.biteCountdown -= dt;
        if (this.biteCountdown <= 0) {
          this.phase = 'bite';
          this.biteWindowLeft = 0.95 + this.upgradeTiers.lure * 0.12;
          this.events.push('bite');
          this.burstSplash(this.lure.x, VIEW.waterY, 8, 0.7);
        }
        break;
      }
      case 'bite': {
        this.biteWindowLeft -= dt;
        this.lure.y += Math.sin(this.time * 26) * 26 * dt;
        if (this.biteWindowLeft <= 0) {
          this.say('It spat the lure. Watch for the ! and strike fast.');
          this.phase = 'waiting';
          this.scheduleNextBite();
        }
        break;
      }
      case 'fight': this.updateReelFight(dt, input); break;
      case 'caught': {
        if (this.lastCatchCard) {
          this.lastCatchCard.timer -= dt;
          if (this.lastCatchCard.timer <= 0) this.finishCatchCard();
        }
        break;
      }
      default: break;
    }
  }

  updateReelFight(dt, input) {
    const h = this.hooked;
    if (!h) return;
    const rodTier = this.upgradeTiers.rod;
    const band = this.safeTensionBand();
    h.surgeTimer -= dt;
    if (h.surgeTimer <= 0) {
      h.surging = this.rng.range(0.7, 1.3);
      h.surgeTimer = this.rng.range(1.8, 3.6) / h.species.strength;
      this.events.push('splash');
      this.burstSplash(h.fish.x, VIEW.waterY, 12, 1);
      this.say(`${h.species.name} surges! Ease off the reel!`, 1.4);
    }
    if (h.surging > 0) h.surging -= dt;
    const surgePull = h.surging > 0 ? 0.085 * h.species.strength : 0;

    if (input.holding) {
      h.tension += (30 + h.species.strength * 13 + (h.surging > 0 ? 26 : 0) - rodTier * 3) * dt;
      const inBand = h.tension >= band.low && h.tension <= band.high;
      h.distance -= (0.118 + rodTier * 0.026) * (inBand ? 1.25 : 0.55) * dt;
      h.stamina -= dt * (0.045 + rodTier * 0.014) * (inBand ? 1.5 : 0.7);
      this.events.push('reel');
      if (h.tension > band.high + 8) this.events.push('creak');
    } else {
      h.tension -= 42 * dt;
      h.distance += (0.028 * h.species.strength * Math.max(0.25, h.stamina) + surgePull) * dt;
      h.stamina = Math.min(1, h.stamina + dt * 0.012);
    }
    h.tension = Math.max(0, Math.min(112, h.tension));
    h.stamina = Math.max(0, h.stamina);

    if (h.tension >= 104) h.dangerSeconds += dt; else h.dangerSeconds = Math.max(0, h.dangerSeconds - dt * 1.6);
    if (h.tension <= 4 && h.distance > 0.25) h.slackSeconds += dt; else h.slackSeconds = 0;
    if (h.dangerSeconds > 0.85) {
      this.events.push('snap');
      this.loseTheFish('SNAP! The line gave way. A stronger line widens the safe band.');
      return;
    }
    if (h.slackSeconds > 1.6) { this.loseTheFish('Too much slack — it shook the hook free.'); return; }
    if (h.distance > 1.06) { this.loseTheFish('It ran for the reeds and was gone.'); return; }
    if (h.distance <= 0.045 || h.stamina <= 0 && h.distance < 0.3) { this.landTheFish(); return; }

    // The hooked fish thrashes at the end of the line, dragged toward the dock.
    const f = h.fish;
    f.x = 300 + h.distance * 880 + Math.sin(this.time * 5.2) * 16;
    f.y = VIEW.waterY + 44 + Math.sin(this.time * 3.4) * 30 + h.distance * 60;
    f.dir = -1;
    f.tilt = Math.sin(this.time * 6.1) * 0.35;
    this.lure.x = f.x - f.species.length * 0.5;
    this.lure.y = f.y;
    if (this.rng.chance(dt * 6)) this.burstSplash(f.x, VIEW.waterY, 5, 0.8);
  }

  updateAmbientFish(dt) {
    for (const fish of this.ambientFish) {
      if (fish.hooked) continue;
      if (fish === this.interestedFish && (this.phase === 'waiting' || this.phase === 'bite')) continue;
      fish.x += fish.dir * fish.speed * dt;
      fish.y += Math.sin(this.time * 1.3 + fish.wagPhase) * 9 * dt + (fish.homeY - fish.y) * 0.12 * dt;
      fish.tilt = Math.sin(this.time * 1.3 + fish.wagPhase) * 0.08;
      if (fish.x > 1245) fish.dir = -1;
      if (fish.x < 322) fish.dir = 1;
    }
  }

  updateParticles(dt) {
    if (!this.particles) this.particles = [];
    for (const p of this.particles) {
      p.vy += 520 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt * 1.5;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < VIEW.waterY + 26);
  }

  // ---- screenshot staging: real game state, arranged for the camera --------

  stageTitleScene() {
    this.phase = 'title';
    this.daySecondsLeft = DAY_LENGTH_SECONDS;
    this.jumpingFish = { species: SPECIES_BOOK[4], t: 0.42, x: 848 };
    this.burstSplash(848, VIEW.waterY, 14, 1);
  }

  seedLedgerWithCatches(count) {
    const picks = [0, 2, 3, 5, 4, 1, 6, 3, 4];
    this.catchLedger = [];
    this.speciesCollection = new Set();
    this.coinsEarnedToday = 0;
    for (let i = 0; i < count; i++) {
      const species = SPECIES_BOOK[picks[i % picks.length]];
      const weightKg = Math.round((species.weightKg[0] + (species.weightKg[1] - species.weightKg[0]) * (0.35 + (i % 4) * 0.16)) * 10) / 10;
      const coins = coinValueForCatch(species, weightKg);
      const ledgerHour = String(6 + i).padStart(2, '0');
      const ledgerMinute = i % 2 ? '35' : '10';
      this.catchLedger.push({ species, weightKg, coins, zoneName: DEPTH_ZONES[species.zone].name, clockLabel: `${ledgerHour}:${ledgerMinute}` });
      this.speciesCollection.add(species.id);
      this.coinsEarnedToday += coins;
      if (!this.bestCatch || coins > this.bestCatch.coins) this.bestCatch = this.catchLedger[this.catchLedger.length - 1];
    }
    this.coinsInPurse = Math.max(0, this.coinsEarnedToday - 70);
    this.upgradeTiers = { rod: 1, lure: 1, line: 0 };
    this.castsMade = count + 4;
  }

  stageFightScene() {
    this.seedLedgerWithCatches(7);
    this.daySecondsLeft = DAY_LENGTH_SECONDS * 0.58;
    this.weatherIndex = 4; // Golden Hour
    const species = SPECIES_BOOK[7]; // Gilded Sturgeon, mid-fight
    const fish = this.ambientFish[0];
    fish.species = species; fish.scale = 1.3; fish.hooked = true;
    fish.x = 800; fish.y = VIEW.waterY + 74; fish.dir = -1; fish.tilt = -0.28;
    this.hooked = {
      fish, species, weightKg: 11.4, distance: 0.57, tension: 63,
      stamina: 0.44, surgeTimer: 2.2, surging: 0.6, dangerSeconds: 0, slackSeconds: 0,
    };
    this.lure = { x: fish.x - 62, y: fish.y, vx: 0, vy: 0, inWater: true };
    this.phase = 'fight';
    this.burstSplash(800, VIEW.waterY, 30, 1.5);
    this.burstSplash(742, VIEW.waterY, 14, 1);
    this.say('Hooked! A Gilded Sturgeon — hold to reel, ease off when the line screams.', 9);
  }

  stageLedgerAndShopScene() {
    this.seedLedgerWithCatches(8);
    this.daySecondsLeft = DAY_LENGTH_SECONDS * 0.34;
    this.weatherIndex = 1;
    this.phase = 'aim';
    this.panel = 'ledger-shop';
    this.lure = { x: 300, y: 96, vx: 0, vy: 0, inWater: false };
    this.say('The day so far, in ink: every catch counted toward the quota.', 9);
  }

  stageSummaryScene() {
    this.seedLedgerWithCatches(9);
    this.coinsEarnedToday = Math.max(this.coinsEarnedToday, 214);
    this.daySecondsLeft = 0;
    this.weatherIndex = 4;
    this.phase = 'summary';
    this.jumpingFish = { species: SPECIES_BOOK[8], t: 0.45, x: 930 };
    this.burstSplash(930, VIEW.waterY, 16, 1.1);
  }
}
