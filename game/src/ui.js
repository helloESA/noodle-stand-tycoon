// Noodle Stand Tycoon — mouse + keyboard input.
// One clear job: translate clicks and keys into game actions. The hit
// boxes mirror the geometry render.js draws, so a click lands where the
// player sees the button.

import { BUILDINGS, BUILDING_ORDER } from './data.js';
import { LOT, PANEL, plotRect } from './render.js';
import {
  buildOn, nextDay, upgradePlot, hireStaff, fireStaff,
} from './state.js';

export function attachInput(canvas, state, audio) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handleClick(state, x, y, audio);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (state.screen === 'play') state.paused = !state.paused;
    } else if (ev.key === '1') {
      state.speed = 1; state.paused = false;
    } else if (ev.key === '2') {
      state.speed = 2; state.paused = false;
    } else if (ev.key === 'Escape') {
      state.selectedPlot = -1; state.selectedBuilding = -1; state.showStaff = false;
    }
  });
}

function inside(x, y, bx, by, bw, bh) {
  return x >= bx && x <= bx + bw && y >= by && y <= by + bh;
}

export function handleClick(state, x, y, audio) {
  if (state.screen === 'title') {
    if (inside(x, y, 490, 380, 300, 64)) {
      state.screen = 'play';
      audio.blip(660, 0.08);
    }
    return;
  }
  if (state.screen === 'profit') {
    if (inside(x, y, 440, 560, 400, 64)) {
      nextDay(state);
      audio.blip(660, 0.08);
    }
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (inside(x, y, 490, 420, 300, 64)) {
      window.location.reload();
    }
    return;
  }
  if (state.screen !== 'play') return;

  // HUD pause / speed buttons.
  if (inside(x, y, 1150, 16, 52, 40)) { state.paused = !state.paused; return; }
  if (inside(x, y, 1210, 16, 56, 40)) { state.speed = 1; state.paused = false; return; }

  // Right panel.
  const p = PANEL;
  if (inside(x, y, p.x, p.y, p.w, p.h)) {
    handlePanelClick(state, x, y, audio);
    return;
  }

  // Lot plots.
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    const r = plotRect(plot.col, plot.row);
    if (inside(x, y, r.x, r.y, r.w, r.h)) {
      state.selectedPlot = i;
      state.selectedBuilding = plot.building ? i : -1;
      state.showStaff = false;
      audio.blip(440, 0.05);
      return;
    }
  }
  state.selectedPlot = -1;
  state.selectedBuilding = -1;
}

function handlePanelClick(state, x, y, audio) {
  const p = PANEL;
  if (state.showStaff) {
    // Staff rows: rekrut / pecat buttons.
    const kinds = ['cook', 'waiter'];
    for (let i = 0; i < 2; i++) {
      const rowY = p.y + 56 + i * 150;
      if (inside(x, y, p.x + 36, rowY + 96, 130, 32)) {
        hireStaff(state, kinds[i]);
        audio.blip(520, 0.07);
        return;
      }
      if (state.staff[kinds[i]] > 0 && inside(x, y, p.x + 178, rowY + 96, 130, 32)) {
        fireStaff(state, kinds[i]);
        audio.blip(300, 0.07);
        return;
      }
    }
    if (inside(x, y, p.x + 20, p.y + 508, 160, 36)) state.showStaff = false;
    return;
  }

  if (state.selectedPlot >= 0) {
    const plot = state.plots[state.selectedPlot];
    if (!plot.building) {
      // Build menu cards.
      for (let i = 0; i < BUILDING_ORDER.length; i++) {
        const cardY = p.y + 56 + i * 108;
        if (inside(x, y, p.x + 16, cardY, p.w - 32, 96)) {
          if (buildOn(state, state.selectedPlot, BUILDING_ORDER[i])) {
            audio.blip(700, 0.09);
          } else {
            audio.blip(180, 0.12);
          }
          return;
        }
      }
      if (inside(x, y, p.x + 20, p.y + 512, 130, 36)) state.selectedPlot = -1;
      return;
    }
    // Upgrade panel.
    if (plot.building.level < 3 && inside(x, y, p.x + 20, p.y + 120, p.w - 40, 52)) {
      if (upgradePlot(state, state.selectedPlot)) audio.blip(760, 0.09);
      else audio.blip(180, 0.12);
      return;
    }
    if (inside(x, y, p.x + 20, p.y + 508, 130, 36)) state.selectedPlot = -1;
    return;
  }

  // Idle panel buttons.
  if (inside(x, y, p.x + 20, p.y + 420, p.w - 40, 52)) {
    state.showStaff = true;
    audio.blip(520, 0.06);
    return;
  }
  if (inside(x, y, p.x + 20, p.y + 484, p.w - 40, 52)) {
    // Close the day early: jump the clock to closing time.
    state.clockMinutes = 20 * 60 + 59;
    audio.blip(440, 0.06);
  }
}
