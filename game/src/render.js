// All drawing: tavern table, heroes, cards, boards, banners and end screens.
import { RARITY_COLORS } from './cards.js';
import { BOARD_MAX } from './world.js';

export const W = 1280;
export const H = 720;
const HAND_W = 138;
const HAND_H = 192;
const BOARD_W = 124;
const BOARD_H = 172;

// Realistic painted art (local files only, no network). Each image falls
// back to the code-drawn emblem/gradient until it has loaded.
const ART_IDS = [
  'cinder-sprite', 'ash-wolf', 'ember-knight', 'coal-golem', 'dusk-fox',
  'flame-archer', 'obsidian-bear', 'phoenix-adept', 'storm-drake', 'magma-titan',
  'ember-blast', 'rekindle', 'war-banner', 'ashfall',
  'dealer', 'player', 'cardback', 'parchment', 'table', 'title',
];
const IMAGES = {};
for (const id of ART_IDS) {
  const img = new Image();
  img.src = `assets/${id}.jpg`;
  IMAGES[id] = img;
}
function artReady(id) {
  const img = IMAGES[id];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}
// Draw an image covering the rect (centre crop), like CSS background-size: cover.
function drawCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = (img.naturalHeight - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadowText(ctx, str, x, y, size, color, align = 'center') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, color, align);
  ctx.restore();
}

// Geometry shared by drawing and mouse input.
export function layout(duel) {
  const hand = duel.player.hand.map((card, i) => {
    const n = duel.player.hand.length;
    const spread = Math.min(112, 680 / Math.max(1, n));
    const x = W / 2 + (i - (n - 1) / 2) * spread - HAND_W / 2;
    const lift = Math.abs(i - (n - 1) / 2) * 5;
    return { uid: card.uid, x, y: H - HAND_H + 4 + lift, w: HAND_W, h: HAND_H };
  });
  const boardRow = (side, cy) => side.board.map((card, i) => {
    const n = side.board.length;
    const x = W / 2 + (i - (n - 1) / 2) * (BOARD_W + 26) - BOARD_W / 2;
    return { uid: card.uid, x, y: cy - BOARD_H / 2, w: BOARD_W, h: BOARD_H };
  });
  return {
    hand,
    playerBoard: boardRow(duel.player, 408),
    dealerBoard: boardRow(duel.dealer, 228),
    dealerPortrait: { x: W / 2, y: 74, r: 52 },
    playerPortrait: { x: 100, y: 588, r: 52 },
    endTurn: { x: 1086, y: 578, w: 168, h: 64 },
    playButton: { x: W / 2 - 150, y: 548, w: 300, h: 72 },
    againButton: { x: W / 2 - 150, y: 560, w: 300, h: 68 },
  };
}

function drawBackdrop(ctx, time) {
  const bg = artReady('table');
  if (bg) {
    drawCover(ctx, bg, 0, 0, W, H);
    // Darken edges so cards and HUD stay readable over the photo.
    const vig = ctx.createRadialGradient(W / 2, 360, 240, W / 2, 380, 780);
    vig.addColorStop(0, 'rgba(8,4,10,0.05)');
    vig.addColorStop(0.72, 'rgba(8,4,10,0.34)');
    vig.addColorStop(1, 'rgba(5,2,8,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    const top = ctx.createLinearGradient(0, 0, 0, 190);
    top.addColorStop(0, 'rgba(5,2,8,0.55)');
    top.addColorStop(1, 'rgba(5,2,8,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 190);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1d0f24');
    sky.addColorStop(0.45, '#33162b');
    sky.addColorStop(1, '#170d16');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const table = ctx.createRadialGradient(W / 2, 360, 80, W / 2, 380, 640);
    table.addColorStop(0, '#5d3a1e');
    table.addColorStop(0.72, '#41260f');
    table.addColorStop(1, '#241305');
    ctx.fillStyle = table;
    ctx.beginPath(); ctx.ellipse(W / 2, 392, 620, 330, 0, 0, Math.PI * 2); ctx.fill();
    const felt = ctx.createRadialGradient(W / 2, 350, 60, W / 2, 380, 520);
    felt.addColorStop(0, '#274d3d');
    felt.addColorStop(1, '#12291f');
    ctx.fillStyle = felt;
    ctx.beginPath(); ctx.ellipse(W / 2, 386, 548, 282, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Ember rune circle at table centre.
  ctx.save();
  ctx.translate(W / 2, 318);
  ctx.rotate(time * 0.05);
  ctx.strokeStyle = 'rgba(255,170,80,0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
    ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
    ctx.stroke();
  }
  ctx.restore();
  // Rising embers.
  for (let i = 0; i < 46; i++) {
    const px = ((i * 173 + Math.sin(time * 0.7 + i) * 26) % W + W) % W;
    const py = H - ((time * (14 + (i % 5) * 6) + i * 97) % (H + 40));
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 26},50,${0.25 + (i % 3) * 0.2})`;
    ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}

// A code-drawn emblem per creature/spell kind, inside the card art window.
function drawEmblem(ctx, art, cx, cy, s, hue) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 60, s / 60);
  const main = `hsl(${hue} 85% 62%)`;
  const dark = `hsl(${hue} 70% 30%)`;
  const light = `hsl(${hue} 95% 82%)`;
  ctx.lineJoin = 'round';
  const poly = (pts, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fill();
  };
  if (art === 'sprite' || art === 'blast' || art === 'rekindle') {
    poly([[0, -46], [16, -12], [34, 8], [22, 38], [0, 48], [-22, 38], [-34, 8], [-16, -12]], main);
    poly([[0, -20], [12, 4], [8, 30], [0, 38], [-8, 30], [-12, 4]], light);
    ctx.fillStyle = '#2a1408';
    ctx.beginPath(); ctx.arc(-8, 6, 3.4, 0, Math.PI * 2); ctx.arc(8, 6, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'wolf' || art === 'fox' || art === 'bear') {
    poly([[-34, -34], [-14, -16], [14, -16], [34, -34], [38, 6], [16, 40], [0, 50], [-16, 40], [-38, 6]], main);
    poly([[-16, 14], [16, 14], [0, 50]], light);
    ctx.fillStyle = '#160d12';
    ctx.beginPath(); ctx.arc(-15, -2, 4, 0, Math.PI * 2); ctx.arc(15, -2, 4, 0, Math.PI * 2); ctx.fill();
    poly([[-6, 30], [6, 30], [0, 40]], '#160d12');
  } else if (art === 'knight') {
    poly([[0, -48], [34, -34], [34, 12], [0, 50], [-34, 12], [-34, -34]], dark);
    poly([[0, -40], [26, -28], [26, 10], [0, 42], [-26, 10], [-26, -28]], main);
    ctx.fillStyle = light;
    ctx.fillRect(-4, -34, 8, 58);
    ctx.fillRect(-18, -12, 36, 8);
  } else if (art === 'golem' || art === 'titan') {
    poly([[-30, -28], [30, -28], [42, 20], [24, 48], [-24, 48], [-42, 20]], dark);
    poly([[-22, -36], [22, -36], [30, -6], [-30, -6]], main);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(-13, -20, 5, 0, Math.PI * 2); ctx.arc(13, -20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-18, 34); ctx.lineTo(-4, 14); ctx.lineTo(8, 30); ctx.lineTo(20, 10); ctx.stroke();
  } else if (art === 'archer') {
    ctx.strokeStyle = main; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(-6, 0, 42, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = light; ctx.lineWidth = 3;
    const x1 = -6 + Math.cos(-1.25) * 42, y1 = Math.sin(-1.25) * 42;
    const x2 = -6 + Math.cos(1.25) * 42, y2 = Math.sin(1.25) * 42;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(40, 0); ctx.stroke();
    poly([[40, 0], [24, -8], [24, 8]], '#ffe9b0');
  } else if (art === 'phoenix' || art === 'drake') {
    poly([[0, -8], [-52, -42], [-38, 2], [-54, -2], [-30, 30], [-8, 16]], main);
    poly([[0, -8], [52, -42], [38, 2], [54, -2], [30, 30], [8, 16]], main);
    poly([[0, -40], [13, -6], [8, 34], [0, 50], [-8, 34], [-13, -6]], light);
    ctx.fillStyle = '#2a1408';
    ctx.beginPath(); ctx.arc(0, -24, 4, 0, Math.PI * 2); ctx.fill();
  } else if (art === 'banner') {
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-4, -50, 8, 100);
    poly([[4, -48], [46, -36], [4, -14]], main);
    poly([[4, -14], [34, -6], [4, 10]], dark);
  } else if (art === 'ashfall') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-22, -18, 24, 0, Math.PI * 2);
    ctx.arc(8, -30, 30, 0, Math.PI * 2);
    ctx.arc(32, -14, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = main; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const x of [-30, -8, 14, 34]) {
      ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x - 8, 36); ctx.stroke();
    }
  } else {
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight) {
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
}

// One readable card face. opts: {dim, glow, selected, ready, faceDown}
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  const frame = RARITY_COLORS[card.rarity] || '#b8a888';
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#f7ecd2');
  grad.addColorStop(1, '#e3cfa3');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const parchment = artReady('parchment');
  if (parchment) {
    ctx.save();
    rr(ctx, x, y, w, h, 12); ctx.clip();
    ctx.globalAlpha = 0.9;
    drawCover(ctx, parchment, x, y, w, h);
    ctx.globalAlpha = 1;
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255,246,220,0.20)');
    sheen.addColorStop(0.5, 'rgba(255,246,220,0)');
    sheen.addColorStop(1, 'rgba(60,35,10,0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
  // Dark forged-metal edge, then rarity trim inside it.
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 5;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 12); ctx.stroke();
  ctx.strokeStyle = opts.glow ? '#ffd76a' : frame;
  ctx.lineWidth = opts.glow ? 4 : 3;
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 10); ctx.stroke();
  if (opts.selected) {
    ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 5;
    rr(ctx, x - 4, y - 4, w + 8, h + 8, 14); ctx.stroke();
  }
  // Art window.
  const ax = x + 9, ay = y + 30, aw = w - 18, ah = h * 0.44;
  const artGrad = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  artGrad.addColorStop(0, `hsl(${card.hue} 65% 26%)`);
  artGrad.addColorStop(1, `hsl(${(card.hue + 40) % 360} 75% 46%)`);
  ctx.fillStyle = artGrad;
  rr(ctx, ax, ay, aw, ah, 8); ctx.fill();
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 8); ctx.clip();
  const portrait = artReady(card.id);
  if (portrait) {
    drawCover(ctx, portrait, ax, ay, aw, ah);
    const shade = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    shade.addColorStop(0, 'rgba(0,0,0,0.12)');
    shade.addColorStop(0.75, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.30)');
    ctx.fillStyle = shade;
    ctx.fillRect(ax, ay, aw, ah);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(ax + aw * 0.78, ay + ah * 0.24, aw * 0.16, 0, Math.PI * 2); ctx.fill();
    drawEmblem(ctx, card.art, ax + aw / 2, ay + ah / 2 + 2, Math.min(aw, ah) * 0.92, card.hue);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,60,25,0.7)'; ctx.lineWidth = 2;
  rr(ctx, ax, ay, aw, ah, 8); ctx.stroke();
  // Name, shifted right so the cost gem never covers it, shrunk to fit.
  let nameSize = Math.min(17, w * 0.135);
  ctx.font = `bold ${nameSize}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w - 52 && nameSize > 11) {
    nameSize -= 1;
    ctx.font = `bold ${nameSize}px Georgia, serif`;
  }
  text(ctx, card.name, x + w / 2 + 15, y + 17, nameSize, '#33200e');
  // Rules text.
  ctx.fillStyle = '#4a3418';
  ctx.font = `bold ${Math.max(12, w * 0.105)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  wrapText(ctx, card.text || '—', x + w / 2, ay + ah + 20, w - 22, Math.max(14, w * 0.12));
  // Cost gem.
  const gemX = x + 4, gemY = y + 4;
  ctx.fillStyle = '#1d6fd1';
  ctx.beginPath(); ctx.arc(gemX + 15, gemY + 15, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#bfe2ff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(gemX + 15, gemY + 15, 16, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(card.cost), gemX + 15, gemY + 16, 21, '#ffffff');
  if (card.kind === 'creature') {
    // Attack badge (sword) bottom-left, health badge (heart) bottom-right.
    badge(ctx, x + 20, y + h - 20, '#c0392b', String(card.atk), '⚔');
    const hurt = card.hp < card.maxHp;
    badge(ctx, x + w - 20, y + h - 20, hurt ? '#8e1f1f' : '#1e8449', String(card.hp), '♥');
    if (opts.ready) {
      ctx.strokeStyle = 'rgba(125,255,138,0.9)'; ctx.lineWidth = 3;
      rr(ctx, x - 2, y - 2, w + 4, h + 4, 13); ctx.stroke();
    }
    if (opts.sleeping) text(ctx, '💤', x + w - 22, y + 20, 19, '#ffffff');
  } else {
    text(ctx, 'SPELL', x + w / 2, y + h - 18, 13, '#7a4d16');
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(20,12,20,0.45)';
    rr(ctx, x, y, w, h, 12); ctx.fill();
  }
  ctx.restore();
}

function badge(ctx, cx, cy, color, value, glyph) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f7ecd2'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.stroke();
  text(ctx, value, cx, cy + 1, 22, '#ffffff');
  text(ctx, glyph, cx, cy - 26, 13, color);
}

export function drawCardBack(ctx, x, y, w, h, tilt = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  const back = artReady('cardback');
  if (back) {
    ctx.save();
    rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.clip();
    drawCover(ctx, back, -w / 2, -h / 2, w, h);
    ctx.restore();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 3;
    rr(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 11); ctx.stroke();
  } else {
    const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, '#4a1e4d');
    grad.addColorStop(1, '#200d2b');
    ctx.fillStyle = grad;
    rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 3;
    rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 9); ctx.stroke();
    drawEmblem(ctx, 'sprite', 0, 0, Math.min(w, h) * 0.62, 32);
  }
  ctx.restore();
}

function drawPortrait(ctx, who, cx, cy, r, life, maxLife, active, showBar = true) {
  ctx.save();
  if (active) {
    ctx.strokeStyle = 'rgba(255,215,106,0.95)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2); ctx.stroke();
  }
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r);
  if (who === 'dealer') { grad.addColorStop(0, '#5b3a6e'); grad.addColorStop(1, '#1c0f28'); }
  else { grad.addColorStop(0, '#8a5a28'); grad.addColorStop(1, '#3a2110'); }
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.clip();
  const face = artReady(who);
  if (face) {
    drawCover(ctx, face, cx - r, cy - r, r * 2, r * 2);
  } else if (who === 'dealer') {
    // Hooded dealer: cloak, shadowed face, ember eyes, grin.
    ctx.fillStyle = '#2b1740';
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.85, cy - r * 0.75, cx, cy - r * 0.92);
    ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.75, cx + r, cy + r);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#12081c';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.08, r * 0.46, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(cx - r * 0.2, cy - r * 0.18, r * 0.075, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.2, cy - r * 0.18, r * 0.075, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.12, r * 0.26, 0.25, Math.PI - 0.25); ctx.stroke();
  } else {
    // The challenger: helm, plume, determined face.
    ctx.fillStyle = '#d9b48a';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.12, r * 0.44, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.18, r * 0.52, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - r * 0.52, cy - r * 0.2, r * 1.04, r * 0.14);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.72);
    ctx.quadraticCurveTo(cx + r * 0.55, cy - r * 0.95, cx + r * 0.72, cy - r * 0.4);
    ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 0.52, cx, cy - r * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#241408';
    ctx.beginPath(); ctx.arc(cx - r * 0.18, cy + r * 0.08, r * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.18, cy + r * 0.08, r * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4d2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.16, cy + r * 0.38); ctx.lineTo(cx + r * 0.16, cy + r * 0.38); ctx.stroke();
  }
  ctx.restore();
  // Life heart badge.
  const hx = cx + r * 0.78, hy = cy + r * 0.72;
  ctx.fillStyle = life <= 8 ? '#8e1f1f' : '#c0392b';
  ctx.beginPath(); ctx.arc(hx, hy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f7ecd2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hx, hy, 24, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(life), hx, hy + 1, 25, '#ffffff');
  // Life bar under portrait.
  if (!showBar) { ctx.restore(); return; }
  const bw = r * 2.1;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, cx - bw / 2, cy + r + 10, bw, 12, 6); ctx.fill();
  ctx.fillStyle = life <= 8 ? '#e74c3c' : '#58d68d';
  rr(ctx, cx - bw / 2 + 2, cy + r + 12, (bw - 4) * Math.max(0, life / maxLife), 8, 4); ctx.fill();
  ctx.restore();
}

function drawButton(ctx, rect, label, sub, enabled, hot) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (enabled) { grad.addColorStop(0, hot ? '#ffb84d' : '#f39c2c'); grad.addColorStop(1, '#c25e10'); }
  else { grad.addColorStop(0, '#5a4a3a'); grad.addColorStop(1, '#3a2e22'); }
  ctx.fillStyle = grad;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = enabled ? '#ffe9b0' : '#7a6a52'; ctx.lineWidth = 3;
  rr(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 14); ctx.stroke();
  shadowText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0), 27, '#fff7e0');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 19, 14, 'rgba(255,247,224,0.9)');
  ctx.restore();
}

function drawEnergy(ctx, side, x, y) {
  text(ctx, 'ENERGY', x + 2, y - 26, 14, '#bfe2ff', 'left');
  for (let i = 0; i < 8; i++) {
    const cx = x + 14 + i * 29;
    const filled = i < side.energy;
    const capped = i < side.maxEnergy;
    ctx.fillStyle = filled ? '#2e9bff' : 'rgba(20,30,50,0.75)';
    ctx.beginPath();
    ctx.moveTo(cx, y - 15); ctx.lineTo(cx + 13, y); ctx.lineTo(cx, y + 15); ctx.lineTo(cx - 13, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = capped ? '#bfe2ff' : 'rgba(140,160,190,0.4)';
    ctx.lineWidth = 2; ctx.stroke();
    if (filled) text(ctx, '◆', cx, y + 1, 13, '#eaf6ff');
  }
  shadowText(ctx, `${side.energy}/${side.maxEnergy}`, x + 14 + 8 * 29 + 4, y + 1, 21, '#bfe2ff', 'left');
}

function drawDeckPile(ctx, count, x, y, label) {
  drawCardBack(ctx, x, y, 74, 104, 0.06);
  drawCardBack(ctx, x - 5, y - 5, 74, 104, -0.04);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  rr(ctx, x + 8, y + 38, 58, 30, 8); ctx.fill();
  text(ctx, String(count), x + 37, y + 54, 24, '#ffe9b0');
  text(ctx, label, x + 37, y + 122, 13, 'rgba(232,217,184,0.85)');
}

function drawBoardSlots(ctx, cy) {
  for (let i = 0; i < BOARD_MAX; i++) {
    const x = W / 2 + (i - (BOARD_MAX - 1) / 2) * (BOARD_W + 26) - BOARD_W / 2;
    ctx.strokeStyle = 'rgba(232,197,120,0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    rr(ctx, x, cy - BOARD_H / 2, BOARD_W, BOARD_H, 12); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawDuel(ctx, duel, ui, time) {
  const L = layout(duel);
  ctx.save();
  if (ui.shake > 0) {
    ctx.translate((Math.random() - 0.5) * ui.shake, (Math.random() - 0.5) * ui.shake);
  }
  drawBackdrop(ctx, time);
  // Dealer hand backs across the top.
  const dn = duel.dealer.hand.length;
  for (let i = 0; i < dn; i++) {
    const x = 838 + i * 56;
    drawCardBack(ctx, x, -34 + Math.abs(i - (dn - 1) / 2) * 5, 86, 120, (i - (dn - 1) / 2) * 0.07);
  }
  text(ctx, `Dealer hand: ${dn}`, 838 + Math.max(0, dn - 1) * 28 + 43, 104, 15, 'rgba(232,217,184,0.9)');
  drawDeckPile(ctx, duel.dealer.deck.length, 118, 34, 'DEALER DECK');
  drawDeckPile(ctx, duel.player.deck.length, 1092, 428, 'YOUR DECK');
  // Portraits and names.
  drawPortrait(ctx, 'dealer', L.dealerPortrait.x, L.dealerPortrait.y, L.dealerPortrait.r,
    duel.dealer.life, duel.dealer.maxLife, duel.active === 'dealer' && duel.phase === 'play');
  shadowText(ctx, 'THE ASHEN DEALER', L.dealerPortrait.x, 18, 21, '#e8c5ff');
  drawPortrait(ctx, 'player', L.playerPortrait.x, L.playerPortrait.y, L.playerPortrait.r,
    duel.player.life, duel.player.maxLife, duel.active === 'player' && duel.phase === 'play');
  shadowText(ctx, 'YOU', L.playerPortrait.x, L.playerPortrait.y - 74, 20, '#ffe9b0');
  // Boards.
  drawBoardSlots(ctx, 228);
  drawBoardSlots(ctx, 408);
  const legalUids = new Set((ui.legalTargets || []).filter((t) => t.kind === 'creature').map((t) => t.uid));
  duel.dealer.board.forEach((card, i) => {
    const r = L.dealerBoard[i];
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      glow: legalUids.has(card.uid) || ui.hoverUid === card.uid,
      sleeping: !card.ready && duel.active === 'dealer',
    });
  });
  duel.player.board.forEach((card, i) => {
    const r = L.playerBoard[i];
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      glow: ui.hoverUid === card.uid,
      selected: ui.selectedUid === card.uid,
      ready: card.ready && duel.active === 'player',
      sleeping: !card.ready && duel.active === 'player',
    });
  });
  if (duel.dealer.board.length === 0) text(ctx, '— Dealer board empty —', W / 2, 228, 17, 'rgba(232,217,184,0.45)');
  if (duel.player.board.length === 0) text(ctx, 'Play a creature card to fill your board', W / 2, 408, 17, 'rgba(232,217,184,0.55)');
  // Turn + score strip.
  ctx.fillStyle = 'rgba(10,6,14,0.72)';
  rr(ctx, 24, 196, 196, 118, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,77,0.6)'; ctx.lineWidth = 2;
  rr(ctx, 24, 196, 196, 118, 12); ctx.stroke();
  text(ctx, `TURN ${Math.max(1, duel.turn)}`, 122, 222, 22, '#ffe9b0');
  text(ctx, duel.active === 'player' ? 'Your move' : 'Dealer thinking…', 122, 250, 16, '#e8d9b8');
  text(ctx, `Damage dealt: ${duel.stats.playerDamage}`, 122, 276, 15, 'rgba(232,217,184,0.85)');
  text(ctx, `Creatures slain: ${duel.stats.creaturesSlain}`, 122, 296, 15, 'rgba(232,217,184,0.85)');
  // Latest log line.
  const lastLog = duel.log[duel.log.length - 1];
  if (lastLog) {
    ctx.fillStyle = 'rgba(10,6,14,0.66)';
    const wdt = Math.min(760, 40 + lastLog.length * 8.2);
    rr(ctx, W / 2 - wdt / 2, 500, wdt, 32, 10); ctx.fill();
    text(ctx, lastLog, W / 2, 517, 17, '#f3e5c0');
  }
  // Player hand.
  duel.player.hand.forEach((card, i) => {
    const r = L.hand[i];
    const playable = duel.phase === 'play' && duel.active === 'player' && card.cost <= duel.player.energy
      && (card.kind !== 'creature' || duel.player.board.length < BOARD_MAX);
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      dim: duel.phase === 'play' && !playable,
      glow: playable && ui.hoverUid === card.uid,
      selected: ui.selectedUid === card.uid,
      lift: ui.hoverUid === card.uid ? 26 : 0,
    });
    text(ctx, String(i + 1), r.x + r.w - 14, r.y + 16 - (ui.hoverUid === card.uid ? 26 : 0), 15, 'rgba(90,60,25,0.8)');
  });
  drawEnergy(ctx, duel.player, 22, 694);
  const canEnd = duel.phase === 'play' && duel.active === 'player' && !ui.busy;
  drawButton(ctx, L.endTurn, 'END TURN', 'Space', canEnd, ui.hoverButton === 'end');
  if (ui.hint) shadowText(ctx, ui.hint, W / 2, 540, 20, '#7dff8a');
  drawFx(ctx, ui);
  if (ui.banner && ui.bannerT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ui.bannerT * 2);
    ctx.fillStyle = 'rgba(8,4,12,0.55)';
    ctx.fillRect(0, 292, W, 96);
    shadowText(ctx, ui.banner, W / 2, 342, 58, '#ffd76a');
    ctx.restore();
  }
  ctx.restore();
}

function drawFx(ctx, ui) {
  for (const p of ui.particles || []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const f of ui.floaters || []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    shadowText(ctx, f.text, f.x, f.y, f.size || 34, f.color);
    ctx.restore();
  }
}

export function drawTitle(ctx, duel, ui, time) {
  const key = artReady('title');
  if (key) {
    drawCover(ctx, key, 0, 0, W, H);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, 'rgba(5,2,10,0.42)');
    shade.addColorStop(0.42, 'rgba(5,2,10,0.08)');
    shade.addColorStop(0.78, 'rgba(5,2,10,0.55)');
    shade.addColorStop(1, 'rgba(5,2,10,0.82)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
  } else {
    drawBackdrop(ctx, time);
  }
  // Rising embers over the key art.
  for (let i = 0; i < 40; i++) {
    const px = ((i * 173 + Math.sin(time * 0.7 + i) * 26) % W + W) % W;
    const py = H - ((time * (14 + (i % 5) * 6) + i * 97) % (H + 40));
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 26},50,${0.3 + (i % 3) * 0.2})`;
    ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  shadowText(ctx, 'EMBERFALL', W / 2, 118, 96, '#ffd76a');
  shadowText(ctx, 'D U E L S', W / 2, 188, 58, '#ff9a3c');
  shadowText(ctx, 'Outplay the Ashen Dealer. First hero to 0 life loses.', W / 2, 238, 24, '#f3e5c0');
  // Fanned showcase hand.
  const showcase = duel.player.hand.slice(0, 5);
  showcase.forEach((card, i) => {
    const x = W / 2 + (i - 2) * 128 - 62;
    const y = 414 + Math.abs(i - 2) * 12;
    ctx.save();
    ctx.translate(x + 62, y + 86);
    ctx.rotate((i - 2) * 0.09);
    ctx.translate(-62, -86);
    drawCard(ctx, card, 0, 0, 124, 172, { glow: i === 2 });
    ctx.restore();
  });
  const L = layout(duel);
  drawButton(ctx, { ...L.playButton, y: 622 }, '⚔  PLAY THE DUEL', 'Enter', true, ui.hoverButton === 'play');
  shadowText(ctx, 'Click cards to play · click a ready creature, then a target · Space ends your turn', W / 2, 700, 17, 'rgba(243,229,192,0.9)');
  drawFx(ctx, ui);
}

export function drawOver(ctx, duel, ui, time, rank) {
  drawDuel(ctx, duel, { ...ui, banner: null, hint: null }, time);
  const won = duel.winner === 'player';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(30,18,4,0.62)' : 'rgba(8,4,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    for (let i = 0; i < 60; i++) {
      const x = (i * 211 + Math.sin(time * 2 + i) * 30) % W;
      const y = (time * 90 + i * 131) % H;
      ctx.fillStyle = ['#ffd76a', '#ff9a3c', '#7dff8a', '#4db2ff'][i % 4];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 3 + i);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
  }
  shadowText(ctx, won ? '🏆 VICTORY' : '💀 DEFEAT', W / 2, 196, 104, won ? '#ffd76a' : '#c86bff');
  shadowText(ctx, won
    ? 'The Ashen Dealer folds his hand. The table — and the embers — are yours.'
    : 'The Dealer rakes in the last of your life. Ash settles over the table.',
  W / 2, 268, 25, '#f3e5c0');
  // Stats panel.
  ctx.fillStyle = 'rgba(12,7,16,0.88)';
  rr(ctx, W / 2 - 300, 308, 600, 196, 16); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 3;
  rr(ctx, W / 2 - 300, 308, 600, 196, 16); ctx.stroke();
  const rows = [
    ['Final life', `${duel.player.life}  vs  ${duel.dealer.life}`],
    ['Turns', String(duel.turn)],
    ['Damage dealt', String(duel.stats.playerDamage)],
    ['Creatures slain', String(duel.stats.creaturesSlain)],
    ['Rank', rank],
  ];
  rows.forEach(([label, value], i) => {
    const y = 344 + i * 36;
    text(ctx, label, W / 2 - 250, y, 21, 'rgba(232,217,184,0.85)', 'left');
    text(ctx, value, W / 2 + 250, y, 23, '#ffe9b0', 'right');
  });
  const L = layout(duel);
  drawButton(ctx, { ...L.againButton, y: 540 }, '↻  DUEL AGAIN', 'R or Enter', true, ui.hoverButton === 'again');
  ctx.restore();
}
