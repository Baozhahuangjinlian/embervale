// quests.js — the twelve errands and three choice deliveries that sit beside
// the letter-road. Errands: a named islander lost something off-road; fetch
// it and bring it back. Choices: at three deliveries the keeper offers two
// ways to close the letter, each with a numeric consequence shown up front —
// shards now, or the rival courier Wren slowed, or the lanterns burning brighter.
export const ERRANDS = [
  { id: 'sheepbell', giver: 'Farmer Tilda',    item: 'the lost sheep bell',     x: 118,  z: 64,   reward: 2,
    ask: 'My best ewe slipped her bell somewhere east in the meadow. Fetch it and I’ll owe you star shards.',
    done: 'That’s her bell! She’ll come home by sound now. Shards for your trouble, courier.' },
  { id: 'lens',      giver: 'Astronomer Ilya', item: 'the crystal lens',        x: 196,  z: -104, reward: 3,
    ask: 'A lens rolled off the observatory hill toward the lake. The stars blur without it.',
    done: 'Polished by lake water, better than before. The dome sees clearly again.' },
  { id: 'compass',   giver: 'Cartographer Ash', item: 'the brass compass',      x: 84,   z: -178, reward: 2,
    ask: 'My compass points at the Skybridge still. It fell north of the ruins — bring it home.',
    done: 'North is north again. My maps thank you, and so do I.' },
  { id: 'pickaxe',   giver: 'Foreman Dain',    item: 'the ember pickaxe',       x: -128, z: -72,  reward: 2,
    ask: 'Left my good pickaxe up the quarry terraces. Ember steel — mind the edge, it remembers fire.',
    done: 'Still warm. The quarry sings when this swings. Shards, as promised.' },
  { id: 'wolfpup',   giver: 'Ranger Holt',     item: 'the stray wolf pup',      x: -228, z: 108,  reward: 3,
    ask: 'A pup wandered west of the lodge and the pack is restless. Carry it back gentle, no running.',
    done: 'Easy now… there. The pack settles. The Pinewood owes you one, courier.' },
  { id: 'candle',    giver: 'Sister Maren',    item: 'the marsh candle',        x: -186, z: 196,  reward: 2,
    ask: 'The chapel candle blew into the saltmarsh. It burns under water, if you can believe it. Fetch it lit.',
    done: 'Still burning. The marsh keeps what it loves. Bless your road.' },
  { id: 'sailcloth', giver: 'Captain Rho',     item: 'the spare sailcloth',     x: 24,   z: 238,  reward: 2,
    ask: 'A sailcloth blew off the dock and snagged down the shore. My boat feels naked without a spare.',
    done: 'Dry and whole! You’re crew in my book now, letter-carrier.' },
  { id: 'ledger',    giver: 'Trader Noor',     item: 'the tide ledger',         x: 152,  z: 196,  reward: 3,
    ask: 'My tide ledger washed toward the lighthouse rocks. Every price I own is in that book.',
    done: 'Ink unharmed — the tide respects good bookkeeping. Shards, and my gratitude.' },
  { id: 'flour',     giver: 'Miller Bram',     item: 'the runaway flour sack',  x: -196, z: -18,  reward: 2,
    ask: 'A flour sack rolled off the cart west of the mill. The sheep are wearing it by now, most like.',
    done: 'Half flour, half sheep, all accounted for. Bread’s back on, courier.' },
  { id: 'banner',    giver: 'Warden Sera',     item: 'the Thornwatch banner',   x: -8,   z: -222, reward: 3,
    ask: 'The north wind took our banner off the wall. Thornwatch does not fly bare, traveller.',
    done: 'Banner restored. The whole north can see us again — and your road below.' },
  { id: 'shell',     giver: 'Oracle Lume',     item: 'the singing shell',       x: 186,  z: -84,  reward: 2,
    ask: 'A shell on the east shore sings the lake’s dreams. Bring it to the shrine, gently, it startles.',
    done: 'Hush… it sings your footsteps back. The shrine keeps it safe now.' },
  { id: 'teapot',    giver: 'Elder Mira',      item: 'the festival teapot',     x: -44,  z: 108,  reward: 2,
    ask: 'I lent the festival teapot to the meadow picnickers and it never came home. South-west, dear.',
    done: 'The festival is saved. Tea at the lighting, courier — first cup is yours.' },
];

// Three deliveries where the keeper makes you choose. Keys 1 / 2.
// kind: 'shards' adds star shards, 'slowRival' holds Wren back,
// 'lanterns' brightens every road lantern for the rest of the game.
export const CHOICES = {
  2: { // delivering to Castle Thornwatch
    prompt: 'Warden Sera weighs the letter. “Flour or glory, courier? The garrison eats, or the road shines.”',
    options: [
      { key: '1', label: 'Feed the garrison first', detail: '+3 star shards from the castle stores', kind: 'shards', amount: 3,
        reply: 'Fed soldiers, lit beacon. Thornwatch remembers kindness.' },
      { key: '2', label: 'Light every road lantern', detail: 'lanterns burn brighter island-wide', kind: 'lanterns', amount: 1,
        reply: 'Then let the whole island see your road. Beacon up!' },
    ],
  },
  6: { // delivering to Foxglove Farm
    prompt: 'Farmer Tilda grins. “Wren the rival courier passed at dawn, bragging. Help me fence the foxgloves, or chase her?”',
    options: [
      { key: '1', label: 'Fence the foxgloves', detail: '+3 star shards, Wren keeps her lead', kind: 'shards', amount: 3,
        reply: 'Fences up, flowers safe. Wren can brag — you’re the one they’ll remember.' },
      { key: '2', label: 'Take the shortcut she missed', detail: 'Wren falls behind on the letter-road', kind: 'slowRival', amount: 1,
        reply: 'Ha! Through the farm gate and gone. She’ll eat your dust, courier.' },
    ],
  },
  9: { // delivering to Saltmarsh Chapel
    prompt: 'Sister Maren holds two candles. “One for the road behind you, one for the road ahead. Choose, traveller.”',
    options: [
      { key: '1', label: 'The road behind', detail: '+3 star shards for roads remembered', kind: 'shards', amount: 3,
        reply: 'Every lantern you passed flares gold. The island thanks you.' },
      { key: '2', label: 'The road ahead', detail: 'Wren loses your trail in the marsh', kind: 'slowRival', amount: 1,
        reply: 'Then the marsh hides your footprints. Go — the lodge waits.' },
    ],
  },
};

export function errandState() {
  return { active: null, carrying: false, done: new Set() };
}
export function errandByGiver(name) {
  return ERRANDS.find(e => e.giver === name);
}
