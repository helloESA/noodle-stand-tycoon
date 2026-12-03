// Noodle Stand Tycoon — building, staff and tuning data.
// One clear job: every number the economy uses lives here, so balancing
// never touches the simulation or the renderer.

export const BUILDINGS = {
  noodle: {
    id: 'noodle',
    name: 'Warung Mie',
    short: 'MIE',
    cost: 40,
    price: 6,
    serveSeconds: 7,
    color: '#e4572e',
    roof: '#c73e1d',
    desc: 'Mie panas, laris manis. $6 / pelanggan.',
  },
  drink: {
    id: 'drink',
    name: 'Gerobak Minuman',
    short: 'ES',
    cost: 25,
    price: 3,
    serveSeconds: 4,
    color: '#2e86ab',
    roof: '#1d6a8a',
    desc: 'Es teh & es jeruk segar. $3 / pelanggan.',
  },
  snack: {
    id: 'snack',
    name: 'Stan Camilan',
    short: 'SNK',
    cost: 30,
    price: 4,
    serveSeconds: 5,
    color: '#f2a541',
    roof: '#d18a1d',
    desc: 'Gorengan & kerupuk renyah. $4 / pelanggan.',
  },
  tables: {
    id: 'tables',
    name: 'Area Meja',
    short: 'MEJA',
    cost: 20,
    price: 0,
    serveSeconds: 0,
    color: '#7a9e43',
    roof: '#5c7a30',
    desc: '4 kursi. Pelanggan duduk = puas, tip naik.',
  },
};

export const BUILDING_ORDER = ['noodle', 'drink', 'snack', 'tables'];

/** Upgrade cost for going from `level` to `level + 1` (max level 3). */
export function upgradeCost(def, level) {
  return Math.round(def.cost * 0.8 * level);
}

/** Income multiplier of a building at a given level. */
export function levelMultiplier(level) {
  return 1 + 0.5 * (level - 1);
}

export const STAFF = {
  cook: {
    id: 'cook',
    name: 'Koki',
    wage: 15,
    desc: 'Masak 35% lebih cepat per koki.',
  },
  waiter: {
    id: 'waiter',
    name: 'Pelayan',
    wage: 12,
    desc: '+2 pelanggan dilayani bersamaan.',
  },
};

export const TUNING = {
  startMoney: 120,
  winNetWorth: 5000,
  maxDays: 14,
  dayOpenHour: 8,
  dayCloseHour: 21,
  secondsPerGameHour: 4,
  ingredientShare: 0.3,
  dailyRent: 5,
  baseSpawnSeconds: 9,
  minSpawnSeconds: 2.2,
  maxQueue: 8,
  tipMax: 2,
  reputationStart: 50,
};
