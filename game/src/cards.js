// The Emberfall card pool: original creatures and spells with costs and keywords.
// kind: 'creature' | 'spell'. Keywords: guard, swift, drain.
export const CARD_POOL = [
  { id: 'cinder-sprite', name: 'Cinder Sprite', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'sprite', hue: 28, rarity: 'common', text: 'Swift', keywords: ['swift'] },
  { id: 'ash-wolf', name: 'Ash Wolf', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'wolf', hue: 220, rarity: 'common', text: '', keywords: [] },
  { id: 'ember-knight', name: 'Ember Knight', kind: 'creature', cost: 3, atk: 3, hp: 4, art: 'knight', hue: 36, rarity: 'common', text: 'Guard', keywords: ['guard'] },
  { id: 'coal-golem', name: 'Coal Golem', kind: 'creature', cost: 4, atk: 4, hp: 6, art: 'golem', hue: 16, rarity: 'rare', text: 'Guard', keywords: ['guard'] },
  { id: 'dusk-fox', name: 'Dusk Fox', kind: 'creature', cost: 2, atk: 2, hp: 3, art: 'fox', hue: 275, rarity: 'common', text: 'Drain', keywords: ['drain'] },
  { id: 'flame-archer', name: 'Flame Archer', kind: 'creature', cost: 3, atk: 4, hp: 2, art: 'archer', hue: 8, rarity: 'common', text: 'Swift', keywords: ['swift'] },
  { id: 'obsidian-bear', name: 'Obsidian Bear', kind: 'creature', cost: 5, atk: 6, hp: 6, art: 'bear', hue: 250, rarity: 'rare', text: '', keywords: [] },
  { id: 'phoenix-adept', name: 'Phoenix Adept', kind: 'creature', cost: 4, atk: 3, hp: 5, art: 'phoenix', hue: 42, rarity: 'rare', text: 'Drain', keywords: ['drain'] },
  { id: 'storm-drake', name: 'Storm Drake', kind: 'creature', cost: 6, atk: 7, hp: 6, art: 'drake', hue: 200, rarity: 'epic', text: 'Swift', keywords: ['swift'] },
  { id: 'magma-titan', name: 'Magma Titan', kind: 'creature', cost: 7, atk: 8, hp: 9, art: 'titan', hue: 4, rarity: 'epic', text: 'Guard', keywords: ['guard'] },
  { id: 'ember-blast', name: 'Ember Blast', kind: 'spell', cost: 2, art: 'blast', hue: 18, rarity: 'common', text: 'Deal 4 damage to any target.', spell: 'blast', amount: 4, targeted: true },
  { id: 'rekindle', name: 'Rekindle', kind: 'spell', cost: 2, art: 'rekindle', hue: 130, rarity: 'common', text: 'Heal your hero 6. Draw a card.', spell: 'rekindle', amount: 6 },
  { id: 'war-banner', name: 'War Banner', kind: 'spell', cost: 3, art: 'banner', hue: 48, rarity: 'rare', text: 'Your creatures gain +1 Attack.', spell: 'banner', amount: 1 },
  { id: 'ashfall', name: 'Ashfall', kind: 'spell', cost: 4, art: 'ashfall', hue: 265, rarity: 'rare', text: 'Deal 2 damage to all enemy creatures.', spell: 'ashfall', amount: 2 },
];

// One 24-card deck recipe shared by both duelists, shuffled per duel.
export const DECK_RECIPE = [
  'cinder-sprite', 'cinder-sprite', 'ash-wolf', 'ash-wolf', 'dusk-fox', 'dusk-fox',
  'ember-knight', 'ember-knight', 'flame-archer', 'flame-archer', 'coal-golem', 'coal-golem',
  'phoenix-adept', 'phoenix-adept', 'obsidian-bear', 'obsidian-bear', 'storm-drake', 'magma-titan',
  'ember-blast', 'ember-blast', 'rekindle', 'war-banner', 'ashfall', 'ember-blast',
];

const BY_ID = new Map(CARD_POOL.map((card) => [card.id, card]));

export function cardById(id) {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`unknown card ${id}`);
  return card;
}

let instanceCounter = 0;

// A live copy of a card: hand cards and board creatures carry their own state.
export function instantiate(id) {
  const base = cardById(id);
  instanceCounter += 1;
  return {
    uid: instanceCounter,
    id: base.id,
    name: base.name,
    kind: base.kind,
    cost: base.cost,
    atk: base.atk || 0,
    hp: base.hp || 0,
    maxHp: base.hp || 0,
    art: base.art,
    hue: base.hue,
    rarity: base.rarity,
    text: base.text,
    keywords: base.keywords ? base.keywords.slice() : [],
    spell: base.spell || null,
    amount: base.amount || 0,
    targeted: Boolean(base.targeted),
    ready: false,
    bornTurn: -1,
  };
}

export function buildDeck(rng) {
  return rng.shuffle(DECK_RECIPE).map((id) => instantiate(id));
}

export const RARITY_COLORS = {
  common: '#b8a888',
  rare: '#4db2ff',
  epic: '#c86bff',
};
