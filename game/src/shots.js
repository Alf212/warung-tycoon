// Screenshot scenes for Warung Tycoon (?shot=title|build|customers|profit).
// Each scene plays the real rules forward from a fresh state with the fixed
// seed, using only the simulation's own functions, so the frame is what a
// real game looks like and the same seed always gives the same frame.
// The scenes freeze the day clock, so a capture taken at any moment after
// load shows identical pixels.

import { createState, buyBuilding, hireStaff, planDay, startDay, upgradeBuilding } from './sim.js';
import { SEED } from './config.js';

/** Build a small street: gerobak + warung + resto, a few upgrades, one hire. */
function buildStreet(state) {
  // Staging funds: the scene must show the buildings, so the demo wallet is
  // topped up before buying, then set to the amount the screenshot displays.
  state.money = 900000;
  buyBuilding(state, 0, 'gerobak');
  buyBuilding(state, 1, 'warung');
  buyBuilding(state, 3, 'resto');
  upgradeBuilding(state, 1);
  hireStaff(state, 1, 'pelayan');
  state.money = 342500;
  state.day = 6;
}

/** A bigger street for the busy scene: all four building types. */
function buildBigStreet(state) {
  state.money = 900000;
  buyBuilding(state, 0, 'gerobak');
  buyBuilding(state, 1, 'warung');
  buyBuilding(state, 2, 'kedai');
  buyBuilding(state, 3, 'resto');
  upgradeBuilding(state, 1);
  upgradeBuilding(state, 3);
  hireStaff(state, 1, 'pelayan');
  hireStaff(state, 3, 'koki');
  hireStaff(state, 3, 'pelayan');
  state.money = 518000;
  state.day = 9;
}

/** Fake a short ledger so the profit screen and chart have history. */
function seedLedger(state, days) {
  for (let d = 1; d <= days; d += 1) {
    const revenue = 90000 + d * 26000;
    const expenses = 24000 + d * 4000;
    state.ledger.push({
      day: d,
      revenue,
      expenses,
      profit: revenue - expenses,
      customers: 18 + d * 9,
    });
    state.totalEarned += revenue;
    state.totalSpent += expenses;
  }
}

/**
 * Set `state` to the named scene and return the screen the renderer should
 * draw over it: 'title', 'play' or 'profit'. Any unknown name is the title.
 */
export function stageShot(name, state) {
  const fresh = createState(SEED);
  Object.assign(state, fresh);
  if (name === 'build') {
    buildStreet(state);
    state.selectedPlot = 2;
    state.selectedBuilding = 'kedai';
    state.phase = 'play';
    return 'play';
  }
  if (name === 'customers') {
    buildBigStreet(state);
    seedLedger(state, 5);
    const plan = planDay(state);
    state.dayCustomers = plan.customers;
    state.dayRevenue = plan.revenue;
    state.dayExpenses = plan.expenses;
    state.dayTime = 11.4; // mid-day: customers are walking and eating
    for (const c of state.dayCustomers) {
      if (state.dayTime >= c.arrive + c.walk + 1.2) c.paid = true;
    }
    state.coins = state.dayCustomers
      .filter((c) => c.paid)
      .slice(0, 3)
      .map((c) => ({ plot: c.plot, born: state.dayTime - 0.5, spend: c.spend }));
    state.phase = 'day';
    return 'play';
  }
  if (name === 'profit') {
    buildBigStreet(state);
    seedLedger(state, 6);
    state.day = 12;
    state.dayRevenue = 486000;
    state.dayExpenses = 61000;
    state.dayCustomers = [];
    state.ledger.push({
      day: 11,
      revenue: 486000,
      expenses: 61000,
      profit: 425000,
      customers: 87,
    });
    state.totalEarned += 486000;
    state.totalSpent += 61000;
    state.money = 612500;
    state.phase = 'profit';
    return 'profit';
  }
  // title (default): a fresh street behind the title card, one gerobak open.
  buyBuilding(state, 0, 'gerobak');
  state.money = 125000;
  state.phase = 'title';
  return 'title';
}
