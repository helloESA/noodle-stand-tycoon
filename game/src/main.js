// Noodle Stand Tycoon — boot, game loop and screenshot staging.
// One clear job: start the game, run the frame loop, and stage the four
// demo scenes the screenshots use (?shot=start|play|staff|profit).
// Staging only sets the game's own state — every pixel is still rendered
// by the game's code, never edited or composited.

import { newRun, tick, buildOn, hireStaff } from './state.js';
import { drawPlay, W, H } from './render.js';
import { drawTitle, drawProfit, drawEnd } from './screens.js';
import { attachInput } from './ui.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot') || '';
const seed = Number(params.get('seed') || '1');

const state = newRun(seed);
window.__state = state; // debug hook: smoke tests read money/day/customers
const audio = createAudio();
attachInput(canvas, state, audio);

// ---- Screenshot staging: deterministic states, game code only. ----
function placeBuilding(col, row, type, level = 1) {
  const idx = row * 6 + col;
  if (buildOn(state, idx, type)) {
    state.plots[idx].building.level = level;
  }
}

function addCustomer(plotIndex, phase, progress = 0.5) {
  state.customers.push({
    id: state.nextCustomerId++,
    plot: plotIndex,
    phase,
    progress,
    walkSeconds: 2,
    color: ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#9b5de5'][state.customers.length % 5],
    patience: 90,
    waitStarted: state.clockMinutes - 10,
    eatTotal: 300,
    eatLeft: 200,
    seated: true,
    x: 0,
    y: 0,
  });
}

function stagePlay() {
  state.screen = 'play';
  state.day = 3;
  state.clockMinutes = 12 * 60 + 40;
  state.reputation = 72;
  state.today = { revenue: 148, served: 21, lost: 2 };
  placeBuilding(0, 0, 'noodle', 2);
  placeBuilding(1, 0, 'drink', 1);
  placeBuilding(2, 0, 'snack', 1);
  placeBuilding(3, 0, 'noodle', 1);
  placeBuilding(0, 1, 'tables', 2);
  placeBuilding(1, 1, 'drink', 1);
  state.money = 486;
  state.message = '';
  state.messageUntil = 0;
  addCustomer(0, 'eating', 0.4);
  addCustomer(0, 'queue', 0);
  addCustomer(1, 'walk', 0.55);
  addCustomer(2, 'eating', 0.6);
  addCustomer(3, 'walk', 0.3);
  addCustomer(6, 'queue', 0);
  addCustomer(7, 'walk', 0.75);
  state.floaters.push({ x: 0, y: 0, text: '+$9', life: 1.2, plot: 0 });
  state.floaters.push({ x: 0, y: -14, text: '+$6', life: 1.0, plot: 2 });
  // Open the build menu on an empty plot so all four buildings + costs show.
  state.selectedPlot = 4;
}

function stageStaff() {
  state.screen = 'play';
  state.day = 5;
  state.clockMinutes = 18 * 60 + 15;
  state.reputation = 84;
  state.today = { revenue: 236, served: 34, lost: 1 };
  placeBuilding(0, 0, 'noodle', 3);
  placeBuilding(1, 0, 'drink', 2);
  placeBuilding(2, 0, 'snack', 2);
  placeBuilding(3, 0, 'noodle', 2);
  placeBuilding(4, 0, 'tables', 2);
  placeBuilding(0, 1, 'tables', 1);
  placeBuilding(1, 1, 'snack', 1);
  placeBuilding(2, 1, 'drink', 1);
  hireStaff(state, 'cook');
  hireStaff(state, 'cook');
  hireStaff(state, 'waiter');
  state.money = 812;
  state.message = '';
  state.messageUntil = 0;
  addCustomer(0, 'eating', 0.3);
  addCustomer(1, 'queue', 0);
  addCustomer(2, 'eating', 0.7);
  addCustomer(3, 'walk', 0.45);
  addCustomer(4, 'queue', 0);
  addCustomer(7, 'walk', 0.6);
  addCustomer(8, 'eating', 0.2);
  addCustomer(9, 'walk', 0.85);
  state.floaters.push({ x: 0, y: 0, text: '+$11', life: 1.2, plot: 0 });
  state.showStaff = true;
}

function stageProfit() {
  state.screen = 'profit';
  state.day = 4;
  state.money = 642;
  state.ledger = [
    { day: 1, revenue: 96, ingredients: 29, wages: 0, rent: 5, net: 62 },
    { day: 2, revenue: 178, ingredients: 53, wages: 27, rent: 5, net: 93 },
    { day: 3, revenue: 241, ingredients: 72, wages: 27, rent: 5, net: 137 },
    { day: 4, revenue: 312, ingredients: 94, wages: 39, rent: 5, net: 174 },
  ];
  state.stats = { earned: 827, served: 96 };
}

if (shot === 'play') stagePlay();
else if (shot === 'staff') stageStaff();
else if (shot === 'profit') stageProfit();
else state.screen = 'title';

// Freeze staged scenes so screenshots are stable (clock keeps running
// in real play; staged shots pause the sim).
if (shot) {
  state.paused = true;
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
}

// ---- Main loop ----
let last = performance.now();
let lastRevenue = state.today.revenue;
let firstFrame = true;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  tick(state, dt);
  if (state.today.revenue > lastRevenue) audio.coin();
  lastRevenue = state.today.revenue;

  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'profit') drawProfit(ctx, state);
  else if (state.screen === 'win') drawEnd(ctx, state, true);
  else if (state.screen === 'lose') drawEnd(ctx, state, false);
  else drawPlay(ctx, state);

  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
