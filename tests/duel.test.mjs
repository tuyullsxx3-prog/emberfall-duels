// Rules tests for Emberfall Duels: node --test tests/duel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDuel, startDuel, playCard, attack, endTurn, dealerStep,
  legalAttackTargets, BOARD_MAX,
} from '../game/src/world.js';
import { instantiate } from '../game/src/cards.js';

function freshDuel() {
  const duel = createDuel(12345);
  startDuel(duel);
  duel.events.length = 0;
  return duel;
}

test('opening hands and life totals', () => {
  const duel = freshDuel();
  assert.equal(duel.player.hand.length, 5);
  assert.equal(duel.dealer.hand.length, 4);
  assert.equal(duel.player.life, 30);
  assert.equal(duel.dealer.life, 26);
  assert.equal(duel.player.energy, 3);
});

test('playing a creature costs energy and fills the board', () => {
  const duel = freshDuel();
  const sprite = instantiate('cinder-sprite');
  duel.player.hand = [sprite];
  assert.equal(playCard(duel, 'player', sprite.uid).ok, true);
  assert.equal(duel.player.energy, 2);
  assert.equal(duel.player.board.length, 1);
  assert.equal(duel.player.board[0].ready, true); // Swift
});

test('summoning sickness blocks non-Swift attacks', () => {
  const duel = freshDuel();
  const wolf = instantiate('ash-wolf');
  duel.player.hand = [wolf];
  duel.player.energy = 8;
  playCard(duel, 'player', wolf.uid);
  assert.equal(attack(duel, 'player', wolf.uid, { kind: 'hero', who: 'dealer' }).ok, false);
});

test('Guard creatures must be attacked first', () => {
  const duel = freshDuel();
  const knight = instantiate('ember-knight');
  duel.dealer.board = [knight];
  const targets = legalAttackTargets(duel, 'player');
  assert.equal(targets.length, 1);
  assert.equal(targets[0].uid, knight.uid);
});

test('combat trades damage both ways and kills', () => {
  const duel = freshDuel();
  const bear = instantiate('obsidian-bear');
  const wolf = instantiate('ash-wolf');
  bear.ready = true;
  duel.player.board = [bear];
  duel.dealer.board = [wolf];
  assert.equal(attack(duel, 'player', bear.uid, { kind: 'creature', who: 'dealer', uid: wolf.uid }).ok, true);
  assert.equal(duel.dealer.board.length, 0);
  assert.equal(bear.hp, 3);
  assert.equal(duel.stats.creaturesSlain, 1);
});

test('Ember Blast can finish the Dealer', () => {
  const duel = freshDuel();
  const blast = instantiate('ember-blast');
  duel.player.hand = [blast];
  duel.dealer.life = 4;
  playCard(duel, 'player', blast.uid, { kind: 'hero', who: 'dealer' });
  assert.equal(duel.phase, 'over');
  assert.equal(duel.winner, 'player');
});

test('board cap is enforced', () => {
  const duel = freshDuel();
  duel.player.board = Array.from({ length: BOARD_MAX }, () => instantiate('ash-wolf'));
  const sprite = instantiate('cinder-sprite');
  duel.player.hand = [sprite];
  duel.player.energy = 8;
  assert.equal(playCard(duel, 'player', sprite.uid).ok, false);
});

test('turns grow energy and draw cards', () => {
  const duel = freshDuel();
  const before = duel.dealer.hand.length;
  endTurn(duel);
  assert.equal(duel.active, 'dealer');
  assert.equal(duel.dealer.hand.length, before + 1);
  endTurn(duel);
  assert.equal(duel.turn, 2);
  assert.equal(duel.player.maxEnergy, 4);
  assert.equal(duel.player.energy, 4);
});

test('the Dealer plays a full turn by himself', () => {
  const duel = freshDuel();
  endTurn(duel);
  let guard = 0;
  while (dealerStep(duel) !== null && guard < 40) guard += 1;
  assert.ok(guard > 0);
  assert.ok(duel.dealer.board.length > 0 || duel.player.life < 30);
});

test('a whole duel can be simulated to a winner', () => {
  const duel = freshDuel();
  let guard = 0;
  while (duel.phase === 'play' && guard < 600) {
    guard += 1;
    // Greedy player: play everything affordable, attack face when legal.
    let acted = true;
    while (acted && duel.phase === 'play') {
      acted = false;
      const playable = duel.player.hand.find((c) => !c.targeted && c.cost <= duel.player.energy
        && (c.kind !== 'creature' || duel.player.board.length < BOARD_MAX));
      if (playable) { playCard(duel, 'player', playable.uid); acted = true; continue; }
      const blast = duel.player.hand.find((c) => c.targeted && c.cost <= duel.player.energy);
      if (blast) { playCard(duel, 'player', blast.uid, { kind: 'hero', who: 'dealer' }); acted = true; continue; }
      const ready = duel.player.board.find((c) => c.ready);
      if (ready) {
        const targets = legalAttackTargets(duel, 'player');
        attack(duel, 'player', ready.uid, targets[targets.length - 1]);
        acted = true;
      }
    }
    if (duel.phase !== 'play') break;
    endTurn(duel);
    let steps = 0;
    while (dealerStep(duel) !== null && steps < 40) steps += 1;
    if (duel.phase === 'play') endTurn(duel);
  }
  assert.equal(duel.phase, 'over');
  assert.ok(duel.winner === 'player' || duel.winner === 'dealer');
});
