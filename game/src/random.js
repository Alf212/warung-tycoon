// Seeded randomness for Warung Tycoon (mulberry32).
// Every random draw in the game comes from a generator created with a fixed
// seed, so the same seed always replays the same customers, prices and days.
// Nothing in the game reads Math.random() or Date.now() for gameplay.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the seeded generator. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from the seeded generator. */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element of `items` using the seeded generator. */
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Fisher-Yates shuffle driven by the seeded generator; returns a new array. */
export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
