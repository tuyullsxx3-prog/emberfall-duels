// Duel rules and the Ashen Dealer's brain. Pure state, no drawing.
import { buildDeck } from './cards.js';
import { makeRng } from './rng.js';

export const HERO_LIFE = 30;
export const DEALER_LIFE = 26; // the Dealer draws first, so he starts frailer
export const BOARD_MAX = 4;
export const HAND_MAX = 7;
export const ENERGY_START = 3;
export const ENERGY_MAX = 8;

export function createDuel(seed) {
  const rng = makeRng(seed);
  const duel = {
    seed,
    rng,
    turn: 0,
    active: 'player',
    phase: 'title', // title | play | over
    winner: null,
    log: [],
    events: [],
    stats: { playerDamage: 0, dealerDamage: 0, cardsPlayed: 0, creaturesSlain: 0 },
    player: makeSide('You', buildDeck(rng)),
    dealer: makeSide('The Ashen Dealer', buildDeck(rng)),
  };
  duel.dealer.life = DEALER_LIFE;
  duel.dealer.maxLife = DEALER_LIFE;
  for (let i = 0; i < 5; i++) drawCard(duel, 'player', true);
  for (let i = 0; i < 4; i++) drawCard(duel, 'dealer', true);
  return duel;
}

function makeSide(name, deck) {
  return {
    name, deck, hand: [], board: [], graveyard: [],
    life: HERO_LIFE, maxLife: HERO_LIFE,
    energy: ENERGY_START, maxEnergy: ENERGY_START, fatigue: 0,
  };
}

export function other(who) { return who === 'player' ? 'dealer' : 'player'; }

function emit(duel, event) { duel.events.push(event); }

function say(duel, text) {
  duel.log.push(text);
  if (duel.log.length > 40) duel.log.shift();
}

export function startDuel(duel) {
  duel.phase = 'play';
  duel.turn = 1;
  duel.active = 'player';
  say(duel, 'The Dealer shuffles ash into the deck. Your move.');
  emit(duel, { type: 'banner', text: 'YOUR TURN' });
}

export function drawCard(duel, who, silent = false) {
  const side = duel[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(duel, who, side.fatigue, 'fatigue');
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_MAX) {
    side.graveyard.push(card);
    if (!silent) say(duel, `${side.name}'s hand is full — ${card.name} burns away.`);
    return null;
  }
  side.hand.push(card);
  if (!silent) emit(duel, { type: 'draw', who, uid: card.uid });
  return card;
}

export function canPlay(duel, who, card) {
  if (duel.phase !== 'play' || duel.active !== who) return false;
  const side = duel[who];
  if (card.cost > side.energy) return false;
  if (card.kind === 'creature' && side.board.length >= BOARD_MAX) return false;
  return true;
}

// target: { kind: 'hero', who } | { kind: 'creature', who, uid } | null
export function playCard(duel, who, uid, target = null) {
  const side = duel[who];
  const index = side.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return { ok: false, why: 'not in hand' };
  const card = side.hand[index];
  if (!canPlay(duel, who, card)) return { ok: false, why: 'cannot play' };
  if (card.targeted && !target) return { ok: false, why: 'needs target' };
  side.hand.splice(index, 1);
  side.energy -= card.cost;
  if (who === 'player') duel.stats.cardsPlayed += 1;
  emit(duel, { type: 'play', who, uid: card.uid, name: card.name });
  if (card.kind === 'creature') {
    card.bornTurn = duel.turn;
    card.ready = card.keywords.includes('swift');
    side.board.push(card);
    say(duel, `${side.name} summons ${card.name} (${card.atk}/${card.hp}).`);
  } else {
    castSpell(duel, who, card, target);
    side.graveyard.push(card);
  }
  checkEnd(duel);
  return { ok: true };
}

function castSpell(duel, who, card, target) {
  const foe = other(who);
  say(duel, `${duel[who].name} casts ${card.name}.`);
  emit(duel, { type: 'spell', who, spell: card.spell });
  if (card.spell === 'blast' && target) {
    if (target.kind === 'hero') damageHero(duel, target.who, card.amount, who);
    else damageCreature(duel, target.who, target.uid, card.amount, who);
  } else if (card.spell === 'rekindle') {
    healHero(duel, who, card.amount);
    drawCard(duel, who);
  } else if (card.spell === 'banner') {
    for (const creature of duel[who].board) creature.atk += card.amount;
  } else if (card.spell === 'ashfall') {
    for (const creature of duel[foe].board.slice()) {
      damageCreature(duel, foe, creature.uid, card.amount, who);
    }
  }
}

export function legalAttackTargets(duel, who) {
  const foe = other(who);
  const guards = duel[foe].board.filter((c) => c.keywords.includes('guard'));
  const creatures = (guards.length ? guards : duel[foe].board)
    .map((c) => ({ kind: 'creature', who: foe, uid: c.uid }));
  if (guards.length) return creatures;
  return [...creatures, { kind: 'hero', who: foe }];
}

export function attack(duel, who, attackerUid, target) {
  const side = duel[who];
  const foe = other(who);
  const attacker = side.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || duel.active !== who || duel.phase !== 'play') {
    return { ok: false, why: 'not ready' };
  }
  const legal = legalAttackTargets(duel, who);
  const ok = legal.some((t) => t.kind === target.kind && t.who === target.who && t.uid === target.uid);
  if (!ok) return { ok: false, why: 'guard blocks' };
  attacker.ready = false;
  emit(duel, { type: 'attack', who, uid: attackerUid, target });
  if (target.kind === 'hero') {
    damageHero(duel, foe, attacker.atk, who);
    if (attacker.keywords.includes('drain')) healHero(duel, who, attacker.atk);
    say(duel, `${attacker.name} strikes ${duel[foe].name} for ${attacker.atk}.`);
  } else {
    const defender = duel[foe].board.find((c) => c.uid === target.uid);
    if (!defender) return { ok: false, why: 'gone' };
    const dealt = attacker.atk;
    const taken = defender.atk;
    damageCreature(duel, foe, defender.uid, dealt, who);
    damageCreature(duel, who, attacker.uid, taken, foe);
    if (attacker.keywords.includes('drain') && dealt > 0) healHero(duel, who, dealt);
    say(duel, `${attacker.name} clashes with ${defender.name}.`);
  }
  checkEnd(duel);
  return { ok: true };
}

export function damageHero(duel, who, amount, source) {
  const side = duel[who];
  side.life = Math.max(0, side.life - amount);
  if (source === 'player') duel.stats.playerDamage += amount;
  if (source === 'dealer') duel.stats.dealerDamage += amount;
  emit(duel, { type: 'heroDamage', who, amount });
}

export function healHero(duel, who, amount) {
  const side = duel[who];
  const healed = Math.min(amount, side.maxLife - side.life);
  side.life += healed;
  if (healed > 0) emit(duel, { type: 'heal', who, amount: healed });
}

export function damageCreature(duel, who, uid, amount, source) {
  const side = duel[who];
  const creature = side.board.find((c) => c.uid === uid);
  if (!creature || amount <= 0) return;
  creature.hp -= amount;
  emit(duel, { type: 'creatureDamage', who, uid, amount });
  if (creature.hp <= 0) {
    side.board = side.board.filter((c) => c.uid !== uid);
    side.graveyard.push(creature);
    if (source === 'player') duel.stats.creaturesSlain += 1;
    emit(duel, { type: 'death', who, uid, name: creature.name });
    say(duel, `${creature.name} crumbles to ash.`);
  }
}

export function endTurn(duel) {
  if (duel.phase !== 'play') return;
  const next = other(duel.active);
  duel.active = next;
  if (next === 'player') duel.turn += 1;
  const side = duel[next];
  side.maxEnergy = Math.min(ENERGY_MAX, ENERGY_START + duel.turn - 1 + (next === 'dealer' ? 0 : 0));
  side.energy = side.maxEnergy;
  for (const creature of side.board) creature.ready = true;
  drawCard(duel, next);
  emit(duel, { type: 'banner', text: next === 'player' ? 'YOUR TURN' : "DEALER'S TURN" });
  checkEnd(duel);
}

function checkEnd(duel) {
  if (duel.phase !== 'play') return;
  if (duel.dealer.life <= 0) finish(duel, 'player');
  else if (duel.player.life <= 0) finish(duel, 'dealer');
}

function finish(duel, winner) {
  duel.phase = 'over';
  duel.winner = winner;
  emit(duel, { type: 'over', winner });
  say(duel, winner === 'player' ? 'The Dealer folds. The table is yours.' : 'Ash takes the table.');
}

export function rankFor(duel) {
  if (duel.winner !== 'player') return 'Ashes';
  const life = duel.player.life;
  if (life >= 24 && duel.turn <= 8) return 'Ember Legend';
  if (life >= 16) return 'Flame Champion';
  if (life >= 8) return 'Coal Survivor';
  return 'Last Spark';
}

// One Dealer action per call so the shell can animate between steps.
// Returns a short label, or null when the Dealer is done.
export function dealerStep(duel) {
  if (duel.phase !== 'play' || duel.active !== 'dealer') return null;
  const side = duel.dealer;
  // 1. Lethal / removal blast.
  const blast = side.hand.find((c) => c.spell === 'blast' && canPlay(duel, 'dealer', c));
  if (blast && duel.player.life <= blast.amount) {
    playCard(duel, 'dealer', blast.uid, { kind: 'hero', who: 'player' });
    return 'blast-face';
  }
  // 2. Play the biggest affordable creature, then useful spells.
  const creatures = side.hand
    .filter((c) => c.kind === 'creature' && canPlay(duel, 'dealer', c))
    .sort((a, b) => b.cost - a.cost);
  if (creatures.length) {
    playCard(duel, 'dealer', creatures[0].uid);
    return 'summon';
  }
  const ashfall = side.hand.find((c) => c.spell === 'ashfall' && canPlay(duel, 'dealer', c));
  if (ashfall && duel.player.board.length >= 2) {
    playCard(duel, 'dealer', ashfall.uid);
    return 'ashfall';
  }
  const banner = side.hand.find((c) => c.spell === 'banner' && canPlay(duel, 'dealer', c));
  if (banner && side.board.length >= 2) {
    playCard(duel, 'dealer', banner.uid);
    return 'banner';
  }
  const rekindle = side.hand.find((c) => c.spell === 'rekindle' && canPlay(duel, 'dealer', c));
  if (rekindle && (side.life <= 18 || side.hand.length <= 2)) {
    playCard(duel, 'dealer', rekindle.uid);
    return 'rekindle';
  }
  if (blast) {
    const threat = duel.player.board.slice().sort((a, b) => b.atk - a.atk)[0];
    if (threat && threat.atk >= 4) {
      playCard(duel, 'dealer', blast.uid, { kind: 'creature', who: 'player', uid: threat.uid });
      return 'blast-creature';
    }
  }
  // 3. Attack with each ready creature: favourable trades, else face.
  const ready = side.board.find((c) => c.ready);
  if (ready) {
    const targets = legalAttackTargets(duel, 'dealer');
    const heroTarget = targets.find((t) => t.kind === 'hero');
    let chosen = heroTarget || targets[0];
    for (const t of targets) {
      if (t.kind !== 'creature') continue;
      const defender = duel.player.board.find((c) => c.uid === t.uid);
      if (!defender) continue;
      const kills = ready.atk >= defender.hp;
      const survives = defender.atk < ready.hp;
      if (kills && (survives || defender.atk >= 4)) { chosen = t; break; }
      if (!heroTarget && kills) { chosen = t; break; }
    }
    attack(duel, 'dealer', ready.uid, chosen);
    return 'attack';
  }
  return null;
}
