// Emberfall Duels shell: input, animation, Dealer pacing and screen flow.
import {
  createDuel, startDuel, playCard, attack, endTurn, dealerStep,
  legalAttackTargets, canPlay, rankFor,
} from './world.js';
import { drawDuel, drawTitle, drawOver, layout, W, H } from './render.js';
import { instantiate } from './cards.js';
import { SoundBank } from './audio.js';
import { seedFromText } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = params.get('seed') ? seedFromText(params.get('seed')) : (Date.now() % 2147483647);

let duel = createDuel(seed);
const ui = {
  hoverUid: null, hoverButton: null, selectedUid: null, targeting: null,
  legalTargets: [], hint: null, banner: null, bannerT: 0,
  floaters: [], particles: [], shake: 0, busy: false,
};
let dealerTimer = 0;
let lastTime = performance.now();

function reset(newSeed) {
  seed = newSeed;
  duel = createDuel(seed);
  ui.selectedUid = null;
  ui.targeting = null;
  ui.legalTargets = [];
  ui.hint = null;
  ui.banner = null;
  ui.floaters = [];
  ui.particles = [];
  ui.busy = false;
}

function burst(x, y, color, n = 18, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    ui.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.9, size: 2 + Math.random() * 3.5, color,
    });
  }
}

function floater(text, x, y, color, size = 36) {
  ui.floaters.push({ text, x, y, color, size, life: 1.25 });
}

function cardCenter(who, uid) {
  const L = layout(duel);
  const rows = who === 'player' ? [...L.playerBoard, ...L.hand] : L.dealerBoard;
  const r = rows.find((row) => row.uid === uid);
  if (r) return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const p = who === 'player' ? L.playerPortrait : L.dealerPortrait;
  return { x: p.x, y: p.y };
}

function drainEvents() {
  for (const ev of duel.events.splice(0)) {
    if (ev.type === 'banner') { ui.banner = ev.text; ui.bannerT = 1.15; sound.turn(); }
    else if (ev.type === 'play') { sound.play(); }
    else if (ev.type === 'spell') { sound.spell(); burst(W / 2, 318, '#ffb84d', 26, 260); }
    else if (ev.type === 'attack') {
      sound.attack();
      const from = cardCenter(ev.who, ev.uid);
      burst(from.x, from.y, '#ffd76a', 10, 150);
    } else if (ev.type === 'heroDamage') {
      const p = ev.who === 'player' ? layout(duel).playerPortrait : layout(duel).dealerPortrait;
      floater(`-${ev.amount}`, p.x, p.y - 70, '#ff6b5e', 44);
      burst(p.x, p.y, '#ff8a3c', 22, 230);
      ui.shake = Math.min(14, 4 + ev.amount * 1.4);
      sound.hurt();
    } else if (ev.type === 'creatureDamage') {
      const c = cardCenter(ev.who, ev.uid);
      floater(`-${ev.amount}`, c.x, c.y - 70, '#ff6b5e', 34);
      burst(c.x, c.y, '#ffb84d', 12, 170);
    } else if (ev.type === 'heal') {
      const p = ev.who === 'player' ? layout(duel).playerPortrait : layout(duel).dealerPortrait;
      floater(`+${ev.amount}`, p.x, p.y - 70, '#7dff8a', 38);
      sound.heal();
    } else if (ev.type === 'death') {
      sound.death();
      floater('ASH!', W / 2, 318, '#e8d9b8', 30);
    } else if (ev.type === 'draw') { sound.flip(); }
    else if (ev.type === 'over') {
      if (ev.winner === 'player') sound.victory(); else sound.defeat();
    }
  }
}

function clearSelection() {
  ui.selectedUid = null;
  ui.targeting = null;
  ui.legalTargets = [];
  ui.hint = null;
}

function tryPlayHand(uid) {
  const card = duel.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (!canPlay(duel, 'player', card)) {
    sound.error();
    ui.hint = card.cost > duel.player.energy
      ? `Need ${card.cost} energy — you have ${duel.player.energy}.`
      : 'Your board is full (4 creatures).';
    return;
  }
  if (card.targeted) {
    ui.selectedUid = uid;
    ui.targeting = 'spell';
    ui.hint = `${card.name}: click any creature or hero to deal ${card.amount} damage.`;
    return;
  }
  const result = playCard(duel, 'player', uid);
  if (result.ok) { clearSelection(); drainEvents(); }
}

function tryAttackTarget(target) {
  if (ui.targeting === 'spell' && ui.selectedUid != null) {
    const result = playCard(duel, 'player', ui.selectedUid, target);
    if (result.ok) { clearSelection(); drainEvents(); }
    return;
  }
  if (ui.selectedUid == null) return;
  const result = attack(duel, 'player', ui.selectedUid, target);
  if (result.ok) { clearSelection(); drainEvents(); }
  else {
    sound.error();
    ui.hint = 'A Guard creature blocks the way — attack it first.';
  }
}

function playerEndTurn() {
  if (duel.phase !== 'play' || duel.active !== 'player' || ui.busy) return;
  clearSelection();
  endTurn(duel);
  drainEvents();
  ui.busy = true;
  dealerTimer = 0.85;
}

function update(dt) {
  ui.bannerT = Math.max(0, ui.bannerT - dt);
  ui.shake = Math.max(0, ui.shake - dt * 42);
  for (const f of ui.floaters) { f.y -= dt * 52; f.life -= dt * 0.85; }
  ui.floaters = ui.floaters.filter((f) => f.life > 0);
  for (const p of ui.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.15;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0);
  if (ui.busy && duel.phase === 'play' && duel.active === 'dealer') {
    dealerTimer -= dt;
    if (dealerTimer <= 0) {
      const action = dealerStep(duel);
      drainEvents();
      if (action === null || duel.phase !== 'play') {
        if (duel.phase === 'play') { endTurn(duel); drainEvents(); }
        ui.busy = false;
      } else {
        dealerTimer = 0.8;
      }
    }
  } else if (ui.busy && duel.phase !== 'play') {
    ui.busy = false;
  }
}

function draw(now) {
  const time = now / 1000;
  ctx.clearRect(0, 0, W, H);
  if (duel.phase === 'title') drawTitle(ctx, duel, ui, time);
  else if (duel.phase === 'over') drawOver(ctx, duel, ui, time, rankFor(duel));
  else drawDuel(ctx, duel, ui, time);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw(now);
  requestAnimationFrame(frame);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function hit(rect, p) {
  return p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

function hitCircle(c, p) {
  return Math.hypot(p.x - c.x, p.y - c.y) <= c.r + 14;
}

function beginPlay() {
  sound.ensure();
  if (duel.phase === 'title') { startDuel(duel); drainEvents(); }
  else if (duel.phase === 'over') { reset((Date.now() % 2147483647) + 7); startDuel(duel); drainEvents(); }
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPos(event);
  const L = layout(duel);
  ui.hoverUid = null;
  ui.hoverButton = null;
  if (duel.phase === 'title' && hit({ ...L.playButton, y: 622 }, p)) ui.hoverButton = 'play';
  if (duel.phase === 'over' && hit({ ...L.againButton, y: 540 }, p)) ui.hoverButton = 'again';
  if (duel.phase === 'play') {
    if (hit(L.endTurn, p)) ui.hoverButton = 'end';
    for (const row of [...L.hand].reverse()) if (hit(row, p)) { ui.hoverUid = row.uid; break; }
    if (ui.hoverUid == null) {
      for (const row of [...L.playerBoard, ...L.dealerBoard]) {
        if (hit(row, p)) { ui.hoverUid = row.uid; break; }
      }
    }
  }
});

canvas.addEventListener('pointerdown', (event) => {
  sound.ensure();
  if (sound.ctx && sound.ctx.state === 'suspended') sound.ctx.resume();
  const p = canvasPos(event);
  const L = layout(duel);
  if (duel.phase === 'title') {
    if (hit({ ...L.playButton, y: 622 }, p)) beginPlay();
    return;
  }
  if (duel.phase === 'over') {
    if (hit({ ...L.againButton, y: 540 }, p)) beginPlay();
    return;
  }
  if (duel.active !== 'player' || ui.busy) return;
  if (hit(L.endTurn, p)) { playerEndTurn(); return; }
  // Targets first when a spell or attacker is selected.
  if (ui.selectedUid != null) {
    for (const row of L.dealerBoard) {
      if (hit(row, p)) { tryAttackTarget({ kind: 'creature', who: 'dealer', uid: row.uid }); return; }
    }
    if (hitCircle(L.dealerPortrait, p)) { tryAttackTarget({ kind: 'hero', who: 'dealer' }); return; }
    if (ui.targeting === 'spell') {
      for (const row of L.playerBoard) {
        if (hit(row, p)) { tryAttackTarget({ kind: 'creature', who: 'player', uid: row.uid }); return; }
      }
      if (hitCircle(L.playerPortrait, p)) { tryAttackTarget({ kind: 'hero', who: 'player' }); return; }
    }
  }
  for (const row of [...L.hand].reverse()) {
    if (hit(row, p)) { tryPlayHand(row.uid); return; }
  }
  for (const row of L.playerBoard) {
    if (hit(row, p)) {
      const creature = duel.player.board.find((c) => c.uid === row.uid);
      if (creature && creature.ready) {
        ui.selectedUid = row.uid;
        ui.targeting = 'attack';
        ui.legalTargets = legalAttackTargets(duel, 'player');
        ui.hint = `${creature.name} ready — click an enemy creature or the Dealer.`;
        sound.flip();
      } else if (creature) {
        ui.hint = `${creature.name} is resting — it can attack next turn.`;
        sound.error();
      }
      return;
    }
  }
  clearSelection();
});

window.addEventListener('keydown', (event) => {
  sound.ensure();
  const key = event.key.toLowerCase();
  if (key === 'm') { sound.toggleMute(); return; }
  if (duel.phase === 'title' && (key === 'enter' || key === ' ')) { beginPlay(); return; }
  if (duel.phase === 'over' && (key === 'r' || key === 'enter')) { beginPlay(); return; }
  if (duel.phase !== 'play' || duel.active !== 'player' || ui.busy) return;
  if (key === ' ') { event.preventDefault(); playerEndTurn(); return; }
  if (key === 'escape') { clearSelection(); return; }
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= duel.player.hand.length) tryPlayHand(duel.player.hand[n - 1].uid);
});

// Staged screenshot states: real game states, arranged for the camera.
function stageShot(name) {
  reset(seedFromText('emberfall-shot'));
  if (name === 'title') {
    duel.player.hand = ['magma-titan', 'storm-drake', 'ember-knight', 'phoenix-adept', 'ember-blast']
      .map((id) => instantiate(id));
    return;
  }
  startDuel(duel);
  duel.events.length = 0;
  duel.turn = 6;
  duel.player.life = 23;
  duel.dealer.life = 17;
  duel.player.energy = 5;
  duel.player.maxEnergy = 7;
  duel.dealer.energy = 2;
  duel.dealer.maxEnergy = 7;
  duel.player.board = ['ember-knight', 'flame-archer', 'phoenix-adept'].map((id) => instantiate(id));
  duel.dealer.board = ['coal-golem', 'ash-wolf', 'dusk-fox'].map((id) => instantiate(id));
  duel.player.board[0].hp = 3;
  duel.dealer.board[0].hp = 4;
  for (const c of duel.player.board) c.ready = true;
  duel.player.hand = ['storm-drake', 'ember-blast', 'cinder-sprite', 'war-banner', 'obsidian-bear']
    .map((id) => instantiate(id));
  duel.dealer.hand = duel.dealer.hand.slice(0, 4);
  duel.stats.playerDamage = 13;
  duel.stats.creaturesSlain = 3;
  duel.log = ['Flame Archer strikes The Ashen Dealer for 4.'];
  if (name === 'win') {
    duel.dealer.life = 0;
    duel.player.life = 19;
    duel.turn = 9;
    duel.stats.playerDamage = 31;
    duel.stats.creaturesSlain = 6;
    duel.phase = 'over';
    duel.winner = 'player';
  } else if (name === 'lose') {
    duel.player.life = 0;
    duel.dealer.life = 11;
    duel.turn = 11;
    duel.stats.playerDamage = 19;
    duel.stats.creaturesSlain = 4;
    duel.phase = 'over';
    duel.winner = 'dealer';
  }
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);

// Hooks for automated play-testing in a real browser.
window.__emberfall = {
  get duel() { return duel; },
  ui,
  layout: () => layout(duel),
  beginPlay,
  reset,
  tryPlayHand,
  tryAttackTarget,
  playerEndTurn,
  selectAttacker(uid) {
    ui.selectedUid = uid;
    ui.targeting = 'attack';
    ui.legalTargets = legalAttackTargets(duel, 'player');
  },
};
