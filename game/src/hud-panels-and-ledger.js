// Dawnledger Lake — heads-up display: the quota bar, tension meter, catch cards,
// the ink-and-paper catch ledger, the tackle shop shelf and the day-end summary.

import { VIEW, drawFishShape } from './lake-scene-painter.js';
import { SPECIES_BOOK, TACKLE_SHELF, RARITY_COLORS } from './rng-and-species.js';
import { DAY_QUOTA_COINS } from './fishing-simulation.js';

const INK = '#1d2b38';
const PAPER = 'rgba(250,243,224,0.96)';
const PAPER_EDGE = '#b09a72';

export function roundedPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function coinDisc(ctx, x, y, r) {
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a6508';
  ctx.font = `900 ${r * 1.25}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

export function paintTopQuotaBar(ctx, game) {
  const { width } = VIEW;
  roundedPanel(ctx, 10, 8, width - 20, 46, 12, 'rgba(13,30,44,0.82)', 'rgba(255,217,138,0.55)');
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText('DAWNLEDGER LAKE', 24, 32);
  // Day clock and weather mood.
  const mins = Math.floor(game.daySecondsLeft / 60), secs = Math.floor(game.daySecondsLeft % 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`☀ ${game.clockLabelForNow()}  ·  ${mins}:${String(secs).padStart(2, '0')} to dusk`, 268, 32);
  ctx.fillStyle = '#bfe3f2';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(game.weather.name, 560, 32);
  // Quota progress: coins earned today against the 160-coin day quota.
  const qx = 716, qw = 300;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundedPanel(ctx, qx, 20, qw, 22, 11, 'rgba(255,255,255,0.16)', null);
  const frac = Math.min(1, game.coinsEarnedToday / DAY_QUOTA_COINS);
  if (frac > 0) roundedPanel(ctx, qx, 20, Math.max(22, qw * frac), 22, 11, game.quotaMet ? '#7fd08a' : '#ffd24a', null);
  ctx.fillStyle = INK;
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`QUOTA ${game.coinsEarnedToday} / ${DAY_QUOTA_COINS} coins${game.quotaMet ? '  ✓ MET' : ''}`, qx + qw / 2, 32);
  ctx.textAlign = 'left';
  coinDisc(ctx, 1046, 31, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`${game.coinsInPurse}`, 1064, 32);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`🐟 × ${game.catchLedger.length}`, 1136, 32);
  ctx.textBaseline = 'alphabetic';
}

export function paintBottomControlStrip(ctx, game, muted) {
  const { width, height } = VIEW;
  roundedPanel(ctx, 10, height - 38, width - 20, 30, 10, 'rgba(13,30,44,0.78)', 'rgba(255,255,255,0.22)');
  ctx.fillStyle = '#eaf4fa';
  ctx.font = '700 15.5px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const hints = {
    title: 'Click or press SPACE to start the day',
    aim: 'Mouse aims · HOLD mouse / SPACE to charge the cast, release to throw · ←/→ fine aim',
    charging: 'Release to cast! Further casts reach deeper, rarer water',
    casting: 'Away it goes…',
    waiting: 'W/S or ↑/↓ raise / sink the lure through depth zones · wait for the !',
    bite: 'STRIKE! Click or press SPACE NOW!',
    fight: 'HOLD mouse / SPACE to reel · RELEASE when tension enters the red · keep the needle in the green',
    caught: 'Click / SPACE to cast again',
    summary: 'Click or press SPACE to fish a new day',
  };
  ctx.fillText(hints[game.phase] || '', 22, height - 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bfe3f2';
  ctx.fillText(`L ledger · B shop · P pause · M ${muted ? 'unmute' : 'mute'}`, width - 22, height - 22);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function paintAimGuideAndPowerMeter(ctx, game) {
  if (game.phase !== 'aim' && game.phase !== 'charging') return;
  const targetX = 330 + game.aimDistance * 820 * (game.phase === 'charging' ? 0.35 + game.chargePower * 0.65 : 1);
  ctx.save();
  ctx.setLineDash([7, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(318, 92);
  ctx.quadraticCurveTo((318 + targetX) / 2, 92 - 150 - game.aimDistance * 60, targetX, VIEW.waterY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(targetX, VIEW.waterY + 4, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const zoneWord = game.aimDistance < 0.38 ? 'shallows' : game.aimDistance < 0.72 ? 'midwater' : 'deep water';
  ctx.fillText(zoneWord, targetX, VIEW.waterY - 16);
  ctx.restore();
  if (game.phase === 'charging') {
    const x = 330, y = 118, w = 300, h = 24;
    roundedPanel(ctx, x, y, w, h, 12, 'rgba(13,30,44,0.85)', '#ffd98a');
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffd24a'); grad.addColorStop(1, '#e8452c');
    roundedPanel(ctx, x + 3, y + 3, Math.max(18, (w - 6) * game.chargePower), h - 6, 9, grad, null);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('CAST POWER', x + w / 2, y + h / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}

export function paintTensionMeterAndFightCard(ctx, game) {
  if (game.phase !== 'fight' || !game.hooked) return;
  const h = game.hooked;
  const band = game.safeTensionBand();
  const x = 386, y = 66, w = 560, hh = 86;
  roundedPanel(ctx, x, y, w, hh, 14, 'rgba(13,30,44,0.88)', RARITY_COLORS[h.species.rarityRank]);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 23px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(`⚔ ${h.species.name} · ${h.species.rarity} · ~${h.weightKg.toFixed(1)}kg`, x + 18, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = h.surging > 0 ? '#ff9a7a' : '#ffd98a';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(h.surging > 0 ? '⚠ SURGING!' : `stamina ${Math.round(h.stamina * 100)}%`, x + w - 16, y + 24);
  ctx.textAlign = 'left';
  // The tension track: slack blue, safe green band, snap red.
  const tx = x + 18, ty = y + 46, tw = w - 36, th = 22;
  roundedPanel(ctx, tx, ty, tw, th, 11, '#31506b', null);
  const bx = tx + tw * (band.low / 112), bw = tw * ((band.high - band.low) / 112);
  ctx.fillStyle = '#43b581';
  ctx.fillRect(bx, ty, bw, th);
  const rx = tx + tw * (96 / 112);
  ctx.fillStyle = '#e8452c';
  ctx.fillRect(rx, ty, tx + tw - rx, th);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillText('SLACK', tx + 8, ty + th / 2 + 1);
  ctx.textAlign = 'center';
  ctx.fillText('SAFE TENSION — REEL HERE', bx + bw / 2, ty + th / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP!', tx + tw - 8, ty + th / 2 + 1);
  ctx.textAlign = 'left';
  const needleX = tx + tw * Math.min(1, h.tension / 112);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(needleX, ty - 3); ctx.lineTo(needleX - 7, ty - 12); ctx.lineTo(needleX + 7, ty - 12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(needleX - 2, ty - 4, 4, th + 8);
  ctx.textBaseline = 'alphabetic';
}

export function paintCatchResultCard(ctx, game) {
  if (game.phase !== 'caught' || !game.lastCatchCard) return;
  const card = game.lastCatchCard;
  const x = 400, y = 86, w = 520, h = 196;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  roundedPanel(ctx, x, y, w, h, 18, PAPER, RARITY_COLORS[card.species.rarityRank]);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText(card.isNewSpecies ? '★ NEW SPECIES FOR THE LEDGER!' : 'CAUGHT AND COUNTED', x + 24, y + 34);
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(card.species.name, x + 24, y + 72);
  drawFishShape(ctx, { species: card.species, x: x + 128, y: y + 122, dir: 1, scale: 1.55, wagPhase: 1, tilt: 0 }, game.time, false);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLORS[card.species.rarityRank] === '#b8c4cc' ? '#5a6b76' : RARITY_COLORS[card.species.rarityRank];
  ctx.fillText(card.species.rarity.toUpperCase(), x + 268, y + 108);
  ctx.fillStyle = INK;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`${card.weightKg.toFixed(1)} kg · ${card.zoneName}`, x + 268, y + 138);
  coinDisc(ctx, x + 282, y + 164, 13);
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText(`+${card.coins} coins`, x + 304, y + 172);
  ctx.font = 'italic 600 15.5px Georgia, serif';
  ctx.fillStyle = '#5a4a30';
  ctx.fillText(`“${card.species.note}”`, x + 24, y + h - 14);
}

export function paintMessageToast(ctx, game) {
  if (!game.message || game.messageTimer <= 0) return;
  if (game.panel || game.phase === 'title' || game.phase === 'summary') return;
  ctx.font = '800 18px system-ui, sans-serif';
  const w = Math.min(980, ctx.measureText(game.message).width + 44);
  const x = (VIEW.width - w) / 2, y = game.phase === 'fight' ? 162 : 64;
  roundedPanel(ctx, x, y, w, 36, 18, 'rgba(13,30,44,0.85)', 'rgba(255,217,138,0.6)');
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(game.message, VIEW.width / 2, y + 19);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

export function paintCatchLedgerPanel(ctx, game, x, y, w, h) {
  roundedPanel(ctx, x, y, w, h, 14, PAPER, PAPER_EDGE);
  ctx.fillStyle = INK;
  ctx.font = '900 22px Georgia, serif';
  ctx.fillText('📖 Catch Ledger', x + 18, y + 32);
  ctx.textAlign = 'right';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`${game.catchLedger.length} caught · ${game.coinsEarnedToday}¢ earned`, x + w - 16, y + 32);
  ctx.textAlign = 'left';
  ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 16, y + 44); ctx.lineTo(x + w - 16, y + 44); ctx.stroke();
  const rows = game.catchLedger.slice(-8);
  if (!rows.length) {
    ctx.font = 'italic 600 16px Georgia, serif';
    ctx.fillStyle = '#6b5a40';
    ctx.fillText('No catches yet — the first page waits.', x + 18, y + 76);
  }
  rows.forEach((entry, i) => {
    const ry = y + 72 + i * 27;
    ctx.fillStyle = i % 2 ? 'rgba(176,154,114,0.14)' : 'transparent';
    ctx.fillRect(x + 10, ry - 19, w - 20, 25);
    const ledgerIconScale = 40 / entry.species.length;
    drawFishShape(ctx, { species: entry.species, x: x + 42, y: ry - 6, dir: 1, scale: ledgerIconScale, wagPhase: i, tilt: 0 }, 0, false);
    ctx.fillStyle = INK;
    ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillText(entry.species.name, x + 88, ry);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#6b5a40';
    ctx.fillText(`${entry.weightKg.toFixed(1)}kg · ${entry.clockLabel}`, x + w - 168, ry);
    coinDisc(ctx, x + w - 72, ry - 5, 9);
    ctx.fillStyle = INK;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.coins}`, x + w - 16, ry);
    ctx.textAlign = 'left';
  });
  // Species collection stamps along the foot of the ledger page.
  const cy = y + h - 52;
  ctx.strokeStyle = PAPER_EDGE;
  ctx.beginPath(); ctx.moveTo(x + 16, cy - 14); ctx.lineTo(x + w - 16, cy - 14); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(`Collection ${game.speciesCollection.size}/${SPECIES_BOOK.length}`, x + 18, cy + 8);
  SPECIES_BOOK.forEach((species, i) => {
    const sx = x + 148 + i * ((w - 168) / SPECIES_BOOK.length);
    const owned = game.speciesCollection.has(species.id);
    ctx.save();
    if (!owned) ctx.globalAlpha = 0.22;
    drawFishShape(ctx, { species, x: sx, y: cy + 2, dir: 1, scale: 30 / species.length, wagPhase: i * 2, tilt: 0 }, 0, false);
    ctx.restore();
  });
}

export function shopRowRects(game, x, y, w) {
  return TACKLE_SHELF.map((shelf, i) => ({ id: shelf.id, x: x + 14, y: y + 66 + i * 92, w: w - 28, h: 82 }));
}

export function paintTackleShopPanel(ctx, game, x, y, w, h) {
  roundedPanel(ctx, x, y, w, h, 14, 'rgba(24,42,58,0.96)', '#ffd98a');
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 22px Georgia, serif';
  ctx.fillText('🎣 Tackle Shop', x + 18, y + 32);
  coinDisc(ctx, x + w - 92, y + 25, 11);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${game.coinsInPurse}`, x + w - 16, y + 32);
  ctx.textAlign = 'left';
  const rects = shopRowRects(game, x, y, w);
  TACKLE_SHELF.forEach((shelf, i) => {
    const r = rects[i];
    const tier = game.upgradeTiers[shelf.id];
    const maxed = tier >= shelf.tiers.length - 1;
    const next = maxed ? null : shelf.tiers[tier + 1];
    const afford = next && game.coinsInPurse >= next.cost;
    roundedPanel(ctx, r.x, r.y, r.w, r.h, 12, 'rgba(255,255,255,0.08)', afford ? '#7fd08a' : 'rgba(255,255,255,0.25)');
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(`${shelf.name}: ${shelf.tiers[tier].label}`, r.x + 14, r.y + 26);
    ctx.fillStyle = '#bfe3f2';
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText(shelf.blurb, r.x + 14, r.y + 48);
    // Tier pips.
    for (let p = 0; p < shelf.tiers.length; p++) {
      ctx.fillStyle = p <= tier ? '#ffd24a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(r.x + 20 + p * 20, r.y + 66, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'right';
    if (maxed) {
      ctx.fillStyle = '#ffd24a';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.fillText('BEST IN SHOP ★', r.x + r.w - 14, r.y + 40);
    } else {
      ctx.fillStyle = afford ? '#7fd08a' : '#e88a7a';
      ctx.font = '900 16.5px system-ui, sans-serif';
      ctx.fillText(`▲ ${next.label}`, r.x + r.w - 14, r.y + 30);
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText(`${next.cost}¢ · click or key ${i + 1}`, r.x + r.w - 14, r.y + 54);
    }
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#bfe3f2';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('Spending never un-earns the quota.', x + 18, y + h - 16);
}

export function paintSidePanels(ctx, game) {
  if (!game.panel) return null;
  const y = 62, h = 368;
  if (game.panel === 'ledger') { paintCatchLedgerPanel(ctx, game, 636, y, 630, h); return null; }
  if (game.panel === 'shop') {
    paintTackleShopPanel(ctx, game, 742, y, 524, h);
    return shopRowRects(game, 742, y, 524);
  }
  // Combined ledger + shop: the "what the day was worth" spread.
  paintCatchLedgerPanel(ctx, game, 408, y, 446, h);
  paintTackleShopPanel(ctx, game, 866, y, 400, h);
  return shopRowRects(game, 866, y, 400);
}

export function paintTitleScreen(ctx, game) {
  const x = 322, y = 34;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('DAWNLEDGER', x, y + 58);
  ctx.fillStyle = '#ffd24a';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('LAKE', x, y + 122);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillText('One day. One quota. Every catch in the book.', x + 4, y + 154);
  const bx = 322, by = 238, bw = 500, bh = 142;
  roundedPanel(ctx, bx, by, bw, bh, 16, 'rgba(13,30,44,0.88)', '#ffd98a');
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`🎯 Earn ${DAY_QUOTA_COINS} coins before dusk (3 minutes)`, bx + 20, by + 34);
  ctx.fillStyle = '#eaf4fa';
  ctx.font = '600 16.5px system-ui, sans-serif';
  const lines = [
    'Aim with the mouse, hold to charge, release to cast.',
    'Sink the lure to the zone where rare fish swim.',
    'Strike on the ! — then reel inside the green tension band.',
    'Log every catch, buy better tackle, chase the Ghost Koi.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, bx + 20, by + 64 + i * 24));
  const pulse = 0.75 + Math.sin(game.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,210,74,${pulse})`;
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('▶  CLICK OR PRESS SPACE TO FISH', bx + 20, by + bh + 30);
}

export function paintDayEndSummary(ctx, game) {
  const won = game.quotaMet;
  const x = 300, y = 62, w = 680, h = 356;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  roundedPanel(ctx, x, y, w, h, 20, PAPER, won ? '#43b581' : '#c85a4a');
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#1f7a4d' : '#a03c2c';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(won ? '🏆 QUOTA MET — FINE DAY!' : '🌆 DUSK FALLS SHORT', x + w / 2, y + 54);
  ctx.fillStyle = INK;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(won ? 'The ledger keeper stamps the page in gold.' : 'The lake keeps its secrets one more night.', x + w / 2, y + 84);
  ctx.textAlign = 'left';
  const stats = [
    ['Coins earned', `${game.coinsEarnedToday} / ${DAY_QUOTA_COINS}`],
    ['Fish caught & counted', `${game.catchLedger.length}`],
    ['Casts made', `${game.castsMade}`],
    ['Fish lost', `${game.fishLost}`],
    ['Species in collection', `${game.speciesCollection.size} / ${SPECIES_BOOK.length}`],
    ['Coins left in purse', `${game.coinsInPurse}`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 56 + (i % 2) * 330, sy = y + 116 + Math.floor(i / 2) * 47;
    ctx.fillStyle = '#6b5a40';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), sx, sy);
    ctx.fillStyle = INK;
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText(value, sx, sy + 30);
  });
  if (game.bestCatch) {
    const b = game.bestCatch;
    const by = y + 276;
    ctx.strokeStyle = PAPER_EDGE;
    ctx.beginPath(); ctx.moveTo(x + 40, by - 18); ctx.lineTo(x + w - 40, by - 18); ctx.stroke();
    drawFishShape(ctx, { species: b.species, x: x + 110, y: by + 22, dir: 1, scale: 1.25, wagPhase: 2, tilt: 0 }, game.time, false);
    ctx.fillStyle = INK;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText('BEST CATCH OF THE DAY', x + 196, by + 8);
    ctx.font = '900 25px Georgia, serif';
    ctx.fillText(`${b.species.name} · ${b.weightKg.toFixed(1)} kg · ${b.coins} coins`, x + 196, by + 40);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1f7a72';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('▶ Click or press SPACE to fish a new day', x + w / 2, y + h - 18);
  ctx.textAlign = 'left';
}

export function paintPausedVeil(ctx) {
  ctx.fillStyle = 'rgba(8,18,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏸ PAUSED', VIEW.width / 2, VIEW.height / 2 - 8);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Press P to keep fishing', VIEW.width / 2, VIEW.height / 2 + 32);
  ctx.textAlign = 'left';
}
