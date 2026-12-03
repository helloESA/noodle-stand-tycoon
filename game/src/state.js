// Noodle Stand Tycoon — game state and economy simulation.
// One clear job: holds the run (money, day, clock, plots, customers,
// staff, ledger) and advances it. No drawing and no input here.

import { BUILDINGS, STAFF, TUNING, levelMultiplier } from './data.js';

export const GRID_COLS = 6;
export const GRID_ROWS = 3;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newRun(seed = 1) {
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      plots.push({ col: c, row: r, building: null });
    }
  }
  return {
    seed,
    rand: mulberry32(seed),
    screen: 'title', // title | play | profit | win | lose
    money: TUNING.startMoney,
    day: 1,
    clockMinutes: TUNING.dayOpenHour * 60,
    speed: 1,
    paused: false,
    plots,
    customers: [],
    floaters: [],
    staff: { cook: 0, waiter: 0 },
    reputation: TUNING.reputationStart,
    ledger: [], // per-day { day, revenue, ingredients, wages, rent, net }
    today: { revenue: 0, served: 0, lost: 0 },
    negativeDays: 0,
    selectedPlot: -1,
    selectedBuilding: -1,
    showStaff: false,
    message: '',
    messageUntil: 0,
    spawnTimer: 4,
    nextCustomerId: 1,
    stats: { earned: 0, served: 0 },
  };
}

export function plotAt(state, col, row) {
  return state.plots[row * GRID_COLS + col];
}

export function tableSeats(state) {
  let seats = 0;
  for (const p of state.plots) {
    if (p.building && p.building.type === 'tables') seats += 4 * p.building.level;
  }
  return seats;
}

export function foodBuildings(state) {
  return state.plots.filter((p) => p.building && p.building.type !== 'tables');
}

export function buildCost(def) {
  return def.cost;
}

export function canAfford(state, amount) {
  return state.money >= amount;
}

/** Place a building on an empty plot. Returns true on success. */
export function buildOn(state, plotIndex, type) {
  const plot = state.plots[plotIndex];
  const def = BUILDINGS[type];
  if (!plot || plot.building || !def) return false;
  if (!canAfford(state, def.cost)) return false;
  state.money -= def.cost;
  plot.building = { type, level: 1, busyUntil: 0, serving: null };
  state.message = `${def.name} dibangun!`;
  state.messageUntil = state.clockMinutes + 30;
  return true;
}

/** Upgrade a built plot. Returns true on success. */
export function upgradePlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.building) return false;
  const def = BUILDINGS[plot.building.type];
  if (plot.building.level >= 3) return false;
  const cost = Math.round(def.cost * 0.8 * plot.building.level);
  if (!canAfford(state, cost)) return false;
  state.money -= cost;
  plot.building.level += 1;
  state.message = `${def.name} naik ke Lv ${plot.building.level}!`;
  state.messageUntil = state.clockMinutes + 30;
  return true;
}

export function hireStaff(state, kind) {
  const def = STAFF[kind];
  if (!def) return false;
  state.staff[kind] += 1;
  state.message = `${def.name} direkrut ($${def.wage}/hari).`;
  state.messageUntil = state.clockMinutes + 30;
  return true;
}

export function fireStaff(state, kind) {
  if (state.staff[kind] <= 0) return false;
  state.staff[kind] -= 1;
  return true;
}

export function serveSpeed(state) {
  return 1 + 0.35 * state.staff.cook;
}

export function parallelServe(state) {
  return 1 + 2 * state.staff.waiter;
}

function spawnInterval(state) {
  const open = foodBuildings(state).length;
  if (open === 0) return Infinity;
  const demand = 0.4 + open * 0.35 + state.reputation / 120;
  return Math.max(
    TUNING.minSpawnSeconds,
    TUNING.baseSpawnSeconds / demand,
  );
}

/** Advance the simulation by dt seconds (real time). */
export function tick(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  const scaled = dt * state.speed;
  const prevHour = state.clockMinutes / 60;
  state.clockMinutes += (scaled / TUNING.secondsPerGameHour) * 60;
  const hour = state.clockMinutes / 60;

  // Closing time: wrap the day up.
  if (hour >= TUNING.dayCloseHour) {
    endDay(state);
    return;
  }

  // Spawn customers while open.
  state.spawnTimer -= scaled;
  if (state.spawnTimer <= 0) {
    state.spawnTimer = spawnInterval(state);
    spawnCustomer(state);
  }

  // Move customers, serve them, collect payment.
  const now = state.clockMinutes;
  for (const c of state.customers) {
    if (c.phase === 'walk') {
      c.progress += scaled / c.walkSeconds;
      if (c.progress >= 1) {
        c.phase = 'queue';
        c.waitStarted = now;
      }
    } else if (c.phase === 'queue') {
      const plot = state.plots[c.plot];
      const b = plot && plot.building;
      const busyCount = state.customers.filter(
        (o) => o.phase === 'eating' && o.plot === c.plot,
      ).length;
      if (b && busyCount < parallelServe(state) && !b.serving) {
        b.serving = c.id;
        c.phase = 'eating';
        c.eatTotal = (BUILDINGS[b.type].serveSeconds / serveSpeed(state)) * 60;
        c.eatLeft = c.eatTotal;
        c.seated = tableSeats(state) > 0 && state.rand() < 0.7;
      } else if (now - c.waitStarted > 90) {
        // Waited too long: storms off.
        c.phase = 'leaving';
        c.progress = 0;
        state.today.lost += 1;
        state.reputation = Math.max(5, state.reputation - 2);
        if (b) b.serving = null;
      }
    } else if (c.phase === 'eating') {
      c.eatLeft -= scaled * 60;
      if (c.eatLeft <= 0) payCustomer(state, c);
    } else if (c.phase === 'leaving') {
      c.progress += scaled / 2;
      if (c.progress >= 1) c.gone = true;
    }
  }
  state.customers = state.customers.filter((c) => !c.gone);

  // Floating +$ texts drift up and fade.
  for (const f of state.floaters) {
    f.life -= scaled;
    f.y -= scaled * 22;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // Hourly reputation drift toward 50 when nothing happens.
  if (Math.floor(hour) !== Math.floor(prevHour)) {
    state.reputation += (50 - state.reputation) * 0.05;
  }
}

function spawnCustomer(state) {
  const foods = foodBuildings(state);
  if (foods.length === 0) return;
  const queued = state.customers.filter((c) => c.phase === 'queue' || c.phase === 'walk').length;
  if (queued >= TUNING.maxQueue) {
    state.today.lost += 1;
    return;
  }
  const plot = foods[Math.floor(state.rand() * foods.length)];
  const plotIndex = state.plots.indexOf(plot);
  const palette = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#9b5de5', '#f15bb5'];
  state.customers.push({
    id: state.nextCustomerId++,
    plot: plotIndex,
    phase: 'walk',
    progress: 0,
    walkSeconds: 1.5 + state.rand() * 1.5,
    color: palette[Math.floor(state.rand() * palette.length)],
    patience: 60 + state.rand() * 60,
    x: 0,
    y: 0,
  });
}

function payCustomer(state, c) {
  const plot = state.plots[c.plot];
  const b = plot && plot.building;
  if (!b) {
    c.phase = 'leaving';
    c.progress = 0;
    return;
  }
  const def = BUILDINGS[b.type];
  const base = def.price * levelMultiplier(b.level);
  const waited = state.clockMinutes - (c.waitStarted || state.clockMinutes);
  const happy = c.seated || waited < 45;
  const tip = happy ? Math.round(state.rand() * TUNING.tipMax) : 0;
  const amount = Math.round(base) + tip;
  state.money += amount;
  state.today.revenue += amount;
  state.today.served += 1;
  state.stats.earned += amount;
  state.stats.served += 1;
  state.reputation = Math.min(100, Math.max(5, state.reputation + (happy ? 1.5 : -1)));
  state.floaters.push({
    x: 0, y: 0, text: `+$${amount}`, life: 1.4, plot: c.plot,
  });
  b.serving = null;
  c.phase = 'leaving';
  c.progress = 0;
}

function endDay(state) {
  const revenue = state.today.revenue;
  const ingredients = Math.round(revenue * TUNING.ingredientShare);
  const wages = state.staff.cook * STAFF.cook.wage + state.staff.waiter * STAFF.waiter.wage;
  const rent = TUNING.dailyRent;
  const net = revenue - ingredients - wages - rent;
  state.money -= ingredients + wages + rent;
  state.ledger.push({ day: state.day, revenue, ingredients, wages, rent, net });
  if (state.money < 0) state.negativeDays += 1;
  else state.negativeDays = 0;

  // Clear the lot for tomorrow.
  for (const p of state.plots) if (p.building) p.building.serving = null;
  state.customers = [];
  state.floaters = [];
  state.today = { revenue: 0, served: 0, lost: 0 };
  state.selectedPlot = -1;
  state.selectedBuilding = -1;
  state.showStaff = false;

  if (state.money >= TUNING.winNetWorth) {
    state.screen = 'win';
    return;
  }
  if (state.negativeDays >= 2 || (state.day >= TUNING.maxDays && state.money < TUNING.winNetWorth)) {
    state.screen = 'lose';
    return;
  }
  state.screen = 'profit';
}

/** Start the next day after the profit screen. */
export function nextDay(state) {
  state.day += 1;
  state.clockMinutes = TUNING.dayOpenHour * 60;
  state.spawnTimer = 3;
  state.screen = 'play';
}

export function netWorth(state) {
  let worth = state.money;
  for (const p of state.plots) {
    if (p.building) worth += Math.round(BUILDINGS[p.building.type].cost * 0.6);
  }
  return worth;
}
