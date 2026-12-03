// The deterministic heart of Warung Tycoon: state, buying, upgrading,
// hiring, and the day simulation. Every number that changes comes from the
// seeded RNG stored on the state, so replaying the same seed and the same
// clicks gives the same days, the same rupiah, the same ledger.
//
// The simulation never touches the DOM or the clock: render.js and ui.js
// read this state and draw it. A "day" is simulated in fixed slices so the
// walking customers can be animated from the same numbers.

import {
  BUILDINGS, MAX_LEVEL, MAX_STAFF_PER_BUILDING, PLOT_COUNT, PRICE_LEVELS,
  SEED, STAFF, START_MONEY, UPKEEP_PER_LEVEL, UPGRADE_COST_RATE,
  UPGRADE_CUSTOMER_RATE, WIN_NET_WORTH,
} from './config.js';
import { createRandom, randomInt, randomRange } from './random.js';

export const DAY_SLICE = 1 / 60;
export const DAY_LENGTH = 24; // seconds of animation per simulated day

export function buildingById(id) {
  return BUILDINGS.find((b) => b.id === id);
}

export function staffById(id) {
  return STAFF.find((s) => s.id === id);
}

export function priceLevelById(id) {
  return PRICE_LEVELS.find((p) => p.id === id);
}

/** A fresh game: small capital, one empty street of plots, day 1. */
export function createState(seed = SEED) {
  return {
    seed,
    rng: createRandom(seed),
    money: START_MONEY,
    day: 1,
    plots: Array.from({ length: PLOT_COUNT }, () => null),
    priceLevel: 'normal',
    ledger: [],
    log: ['Warung dibuka! Modal awal Rp 150.000. Bangun gerobak pertamamu.'],
    phase: 'title', // title | play | day | profit | won | bankrupt
    dayCustomers: [],
    dayRevenue: 0,
    dayExpenses: 0,
    dayTime: 0,
    coins: [],
    totalEarned: 0,
    totalSpent: 0,
    selectedPlot: -1,
    selectedBuilding: 'gerobak',
  };
}

/** What the player owns, as a rupiah value: cash + buildings at cost. */
export function netWorth(state) {
  let worth = state.money;
  for (const plot of state.plots) {
    if (!plot) continue;
    const base = buildingById(plot.type);
    worth += base.cost;
    for (let level = 1; level < plot.level; level += 1) {
      worth += Math.round(base.cost * UPGRADE_COST_RATE[level]);
    }
    worth += plot.staff.length * 5000;
  }
  return worth;
}

export function buildingCount(state) {
  return state.plots.filter((p) => p !== null).length;
}

export function canAfford(state, amount) {
  return state.money >= amount;
}

/** Buy a building on an empty plot. Returns an error string or null. */
export function buyBuilding(state, plotIndex, buildingId) {
  const def = buildingById(buildingId);
  if (!def) return 'Bangunan tidak dikenal.';
  if (plotIndex < 0 || plotIndex >= state.plots.length) return 'Plot tidak ada.';
  if (state.plots[plotIndex] !== null) return 'Plot sudah terisi.';
  if (!canAfford(state, def.cost)) return 'Uang tidak cukup.';
  state.money -= def.cost;
  state.totalSpent += def.cost;
  state.plots[plotIndex] = { type: buildingId, level: 1, staff: [] };
  state.log.unshift(`Dibangun ${def.name} di plot ${plotIndex + 1} (Rp ${def.cost.toLocaleString('id-ID')}).`);
  return null;
}

/** Upgrade a building one level. Returns an error string or null. */
export function upgradeBuilding(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return 'Plot masih kosong.';
  if (plot.level >= MAX_LEVEL) return 'Sudah level maksimal.';
  const def = buildingById(plot.type);
  const cost = Math.round(def.cost * UPGRADE_COST_RATE[plot.level]);
  if (!canAfford(state, cost)) return 'Uang tidak cukup untuk upgrade.';
  state.money -= cost;
  state.totalSpent += cost;
  plot.level += 1;
  state.log.unshift(`${def.name} naik ke level ${plot.level} (Rp ${cost.toLocaleString('id-ID')}).`);
  return null;
}

/** Hire one staff member for a building. Returns an error string or null. */
export function hireStaff(state, plotIndex, staffId) {
  const plot = state.plots[plotIndex];
  const def = staffById(staffId);
  if (!plot) return 'Plot masih kosong.';
  if (!def) return 'Karyawan tidak dikenal.';
  if (plot.staff.length >= MAX_STAFF_PER_BUILDING) return 'Karyawan sudah penuh (maks 2).';
  if (plot.staff.includes(staffId)) return 'Sudah ada karyawan ini.';
  state.log.unshift(`${def.name} direkrut di ${buildingById(plot.type).name}. Gaji Rp ${def.salary.toLocaleString('id-ID')}/hari.`);
  plot.staff.push(staffId);
  return null;
}

/** Fire a staff member; returns the refunded half-day salary as severance. */
export function fireStaff(state, plotIndex, staffId) {
  const plot = state.plots[plotIndex];
  if (!plot) return 'Plot masih kosong.';
  const at = plot.staff.indexOf(staffId);
  if (at === -1) return 'Karyawan tidak ada di sini.';
  plot.staff.splice(at, 1);
  state.log.unshift(`${staffById(staffId).name} diberhentikan dari ${buildingById(plot.type).name}.`);
  return null;
}

export function setPriceLevel(state, levelId) {
  if (!priceLevelById(levelId)) return 'Harga tidak dikenal.';
  state.priceLevel = levelId;
  state.log.unshift(`Harga menu diubah ke ${priceLevelById(levelId).label}.`);
  return null;
}

// ---- the day simulation -------------------------------------------------

/** Expected customers for one building today, before the seeded draw. */
function expectedCustomers(state, plot) {
  const def = buildingById(plot.type);
  const price = priceLevelById(state.priceLevel);
  let count = def.customers * UPGRADE_CUSTOMER_RATE[plot.level - 1] * price.demand;
  for (const staffId of plot.staff) {
    count *= 1 + staffById(staffId).customerBonus;
  }
  // Footfall grows a little as the street fills up: a busy street draws more.
  count *= 1 + 0.06 * (buildingCount(state) - 1);
  return count;
}

function ticketFor(state, plot) {
  const def = buildingById(plot.type);
  const price = priceLevelById(state.priceLevel);
  let ticket = def.ticket * price.rate;
  for (const staffId of plot.staff) {
    ticket *= 1 + staffById(staffId).ticketBonus;
  }
  return ticket;
}

/**
 * Plan one day: decide how many customers visit each building and what each
 * spends, using only the state's seeded RNG. The plan is fixed before the
 * day animates, so the animation and the ledger always agree.
 */
export function planDay(state) {
  const price = priceLevelById(state.priceLevel);
  const customers = [];
  let revenue = 0;
  for (let plotIndex = 0; plotIndex < state.plots.length; plotIndex += 1) {
    const plot = state.plots[plotIndex];
    if (!plot) continue;
    const expected = expectedCustomers(state, plot);
    const count = Math.max(0, Math.round(expected + randomRange(state.rng, -2, 2)));
    const ticket = ticketFor(state, plot);
    for (let i = 0; i < count; i += 1) {
      const spend = Math.round(ticket * randomRange(state.rng, 0.85, 1.2) / 500) * 500;
      revenue += spend;
      customers.push({
        plot: plotIndex,
        spend,
        arrive: randomRange(state.rng, 0.5, DAY_LENGTH - 2),
        walk: randomRange(state.rng, 2.2, 3.6),
        color: randomInt(state.rng, 0, 7),
        seat: randomInt(state.rng, 0, 2),
      });
    }
  }
  customers.sort((a, b) => a.arrive - b.arrive);
  let expenses = 0;
  for (const plot of state.plots) {
    if (!plot) continue;
    expenses += UPKEEP_PER_LEVEL * plot.level;
    for (const staffId of plot.staff) expenses += staffById(staffId).salary;
  }
  return { customers, revenue, expenses };
}

/** Start the animated day; the ledger is settled when the day ends. */
export function startDay(state) {
  if (buildingCount(state) === 0) return 'Bangun dulu satu bangunan sebelum buka hari.';
  const plan = planDay(state);
  state.dayCustomers = plan.customers;
  state.dayRevenue = plan.revenue;
  state.dayExpenses = plan.expenses;
  state.dayTime = 0;
  state.coins = [];
  state.phase = 'day';
  state.log.unshift(`Hari ${state.day} dibuka: ${plan.customers.length} pelanggan direncanakan datang.`);
  return null;
}

/** Advance the animated day by dt seconds; returns true when the day ends. */
export function stepDay(state, dt) {
  state.dayTime += dt;
  // Spawn a coin pop when a customer finishes eating (arrive + walk + eat).
  for (const customer of state.dayCustomers) {
    if (!customer.paid && state.dayTime >= customer.arrive + customer.walk + 1.2) {
      customer.paid = true;
      state.coins.push({ plot: customer.plot, born: state.dayTime, spend: customer.spend });
    }
  }
  state.coins = state.coins.filter((c) => state.dayTime - c.born < 1.4);
  if (state.dayTime >= DAY_LENGTH) {
    endDay(state);
    return true;
  }
  return false;
}

/** Settle the day: money moves, the ledger grows, win/lose is checked. */
export function endDay(state) {
  const profit = state.dayRevenue - state.dayExpenses;
  state.money += profit;
  state.totalEarned += state.dayRevenue;
  state.totalSpent += state.dayExpenses;
  state.ledger.push({
    day: state.day,
    revenue: state.dayRevenue,
    expenses: state.dayExpenses,
    profit,
    customers: state.dayCustomers.length,
  });
  if (state.ledger.length > 14) state.ledger.shift();
  state.log.unshift(
    `Hari ${state.day} selesai: pemasukan Rp ${state.dayRevenue.toLocaleString('id-ID')}, ` +
    `pengeluaran Rp ${state.dayExpenses.toLocaleString('id-ID')}, laba Rp ${profit.toLocaleString('id-ID')}.`,
  );
  state.day += 1;
  state.dayCustomers = [];
  state.coins = [];
  if (state.money < 0) {
    state.phase = 'bankrupt';
  } else if (netWorth(state) >= WIN_NET_WORTH) {
    state.phase = 'won';
  } else {
    state.phase = 'profit';
  }
}

/** Leave the profit screen and go back to building. */
export function nextDay(state) {
  if (state.phase === 'profit') state.phase = 'play';
}
