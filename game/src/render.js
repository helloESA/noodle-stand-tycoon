// Noodle Stand Tycoon — in-game renderer (HUD, lot, buildings, customers).
// One clear job: draw the play screen. Title / profit / end screens live
// in screens.js; the simulation lives in state.js.

import { BUILDINGS, BUILDING_ORDER, STAFF, TUNING, upgradeCost } from './data.js';
import { GRID_COLS, GRID_ROWS, tableSeats } from './state.js';

export const W = 1280;
export const H = 720;

export const LOT = { x: 36, y: 92, cols: GRID_COLS, rows: GRID_ROWS, cw: 140, ch: 178 };
export const PANEL = { x: 896, y: 92, w: 348, h: 556 };

export function plotRect(col, row) {
  return {
    x: LOT.x + col * LOT.cw + 6,
    y: LOT.y + row * LOT.ch + 6,
    w: LOT.cw - 12,
    h: LOT.ch - 12,
  };
}

export function plotCenter(col, row) {
  const r = plotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function money(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function drawPlay(ctx, state) {
  // Warm street background.
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e9d3a3';
  for (let i = 0; i < 8; i++) ctx.fillRect(i * 170 + 20, 0, 4, H);
  drawHUD(ctx, state);
  drawStreet(ctx);
  drawLot(ctx, state);
  drawCustomers(ctx, state);
  drawFloaters(ctx, state);
  drawPanel(ctx, state);
  drawMessage(ctx, state);
}

function drawHUD(ctx, state) {
  ctx.fillStyle = '#3b2a1a';
  ctx.fillRect(0, 0, W, 72);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 72, W, 4);

  text(ctx, '🍜 NOODLE STAND TYCOON', 24, 46, 24, '#ffd166');
  text(ctx, `💰 ${money(state.money)}`, 420, 46, 24, '#ffffff');
  text(ctx, `Hari ${state.day}/${TUNING.maxDays}`, 640, 46, 22, '#ffffff');
  text(ctx, `🕗 ${clockLabel(state.clockMinutes)}`, 780, 46, 22, '#ffffff');
  text(ctx, `Target: ${money(TUNING.winNetWorth)}`, 920, 46, 20, '#ffd166');

  // Pause + speed controls at the far right of the HUD.
  drawHudButton(ctx, 1150, 16, 52, 40, state.paused ? '▶' : '⏸', state.paused);
  drawHudButton(ctx, 1210, 16, 56, 40, state.speed === 1 ? '1×●' : '1×', state.speed === 1 && !state.paused);
}

function drawHudButton(ctx, x, y, w, h, label, active) {
  ctx.fillStyle = active ? '#ffd166' : '#5a4632';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 7, 16, active ? '#3b2a1a' : '#ffffff', 'bold', 'center');
}

function drawStreet(ctx) {
  // Road along the bottom where customers arrive.
  ctx.fillStyle = '#6b6b6b';
  ctx.fillRect(0, 656, 880, 64);
  ctx.fillStyle = '#f7e8c9';
  for (let x = 10; x < 880; x += 60) ctx.fillRect(x, 685, 34, 5);
  text(ctx, 'JALAN RAYA — pelanggan datang dari sini', 24, 712, 13, '#f7e8c9');
}

function drawLot(ctx, state) {
  ctx.fillStyle = '#d9b380';
  roundRect(ctx, LOT.x - 12, LOT.y - 12, LOT.cols * LOT.cw + 24, LOT.rows * LOT.ch + 24, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98d4f';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'LAHAN WARUNG — klik petak kosong untuk membangun', LOT.x, LOT.y + LOT.rows * LOT.ch + 26, 14, '#7a5a2e');

  state.plots.forEach((plot, i) => {
    const r = plotRect(plot.col, plot.row);
    ctx.fillStyle = plot.building ? '#efe0bd' : '#c9a86a';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = state.selectedPlot === i ? '#e4572e' : '#a67c52';
    ctx.lineWidth = state.selectedPlot === i ? 4 : 2;
    ctx.stroke();
    if (plot.building) {
      drawBuilding(ctx, plot.building, r);
    } else {
      ctx.fillStyle = '#8a6d3b';
      ctx.font = 'bold 34px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', r.x + r.w / 2, r.y + r.h / 2 + 12);
      text(ctx, 'BANGUN', r.x + r.w / 2, r.y + r.h - 14, 12, '#8a6d3b', 'bold', 'center');
    }
  });
}

export function drawBuilding(ctx, b, r) {
  const def = BUILDINGS[b.type];
  const cx = r.x + r.w / 2;
  // Level pips.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < b.level ? '#ffd166' : '#c9b48a';
    ctx.beginPath();
    ctx.arc(r.x + 16 + i * 16, r.y + 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, `Lv ${b.level}`, r.x + r.w - 8, r.y + 20, 13, '#5a4632', 'bold', 'right');

  if (b.type === 'noodle') {
    // Stall: striped awning, counter, steaming pot.
    ctx.fillStyle = def.color;
    ctx.fillRect(r.x + 14, r.y + 78, r.w - 28, 56);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(r.x + 14, r.y + 78, r.w - 28, 10);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#fff3d6' : def.roof;
      ctx.fillRect(r.x + 14 + i * ((r.w - 28) / 5), r.y + 46, (r.w - 28) / 5, 32);
    }
    ctx.fillStyle = '#3b2a1a';
    ctx.beginPath();
    ctx.arc(cx - 18, r.y + 108, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx - 18, r.y + 108, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '🍜', cx + 22, r.y + 122, 26, '#3b2a1a', 'bold', 'center');
    drawSteam(ctx, cx - 18, r.y + 84);
  } else if (b.type === 'drink') {
    // Cart: umbrella, body, wheels, bottles.
    ctx.fillStyle = def.roof;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + 78);
    ctx.quadraticCurveTo(cx, r.y + 38, r.x + r.w - 10, r.y + 78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.color;
    roundRect(ctx, r.x + 18, r.y + 78, r.w - 36, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    for (let i = 0; i < 3; i++) ctx.fillRect(r.x + 30 + i * 26, r.y + 90, 14, 26);
    ctx.fillStyle = '#3b2a1a';
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + 140, 10, 0, Math.PI * 2);
    ctx.arc(r.x + r.w - 34, r.y + 140, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '🥤', cx, r.y + 112, 22, '#ffffff', 'bold', 'center');
  } else if (b.type === 'snack') {
    // Snack stand: canopy, fryer baskets, sign.
    ctx.fillStyle = def.roof;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#fff3d6' : def.roof;
      ctx.fillRect(r.x + 14 + i * ((r.w - 28) / 4), r.y + 48, (r.w - 28) / 4, 26);
    }
    ctx.fillStyle = def.color;
    ctx.fillRect(r.x + 14, r.y + 74, r.w - 28, 60);
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(r.x + 26, r.y + 92, 30, 22);
    ctx.fillRect(r.x + r.w - 56, r.y + 92, 30, 22);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, r.y + 104, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '🍟', cx, r.y + 112, 18, '#3b2a1a', 'bold', 'center');
  } else {
    // Table area: umbrella + two tables with chairs.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(cx, r.y + 66, 34, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(cx - 2, r.y + 66, 4, 40);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(r.x + 20, r.y + 108, 34, 8);
    ctx.fillRect(r.x + r.w - 54, r.y + 108, 34, 8);
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(r.x + 34, r.y + 116, 5, 12);
    ctx.fillRect(r.x + r.w - 39, r.y + 116, 5, 12);
  }

  // Label strip at the bottom of the plot: name + income stay readable
  // while customers stand in front of the stall, above the strip.
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.fillRect(r.x + 2, r.y + r.h - 30, r.w - 4, 28);
  text(ctx, def.name, cx, r.y + r.h - 19, 11, '#3b2a1a', 'bold', 'center');
  const income = def.price > 0
    ? `$${Math.round(def.price * (1 + 0.5 * (b.level - 1)))}/plg`
    : `${4 * b.level} kursi`;
  text(ctx, income, cx, r.y + r.h - 7, 11, '#7a5a2e', 'bold', 'center');
}

function drawSteam(ctx, x, y) {
  ctx.strokeStyle = 'rgba(120,120,120,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.quadraticCurveTo(x - 8, y - 8, x - 4, y - 14);
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x + 8, y - 8, x + 4, y - 14);
  ctx.stroke();
}

function customerPos(state, c) {
  const r = plotRect(state.plots[c.plot].col, state.plots[c.plot].row);
  const tx = r.x + r.w / 2 + 34;
  const ty = r.y + r.h - 52;
  const sx = r.x + r.w / 2 + 34;
  const sy = 700;
  if (c.phase === 'walk') {
    return { x: sx, y: sy + (ty - sy) * c.progress };
  }
  if (c.phase === 'leaving') {
    return { x: tx, y: ty + (sy - ty) * c.progress };
  }
  return { x: tx, y: ty };
}

function drawCustomers(ctx, state) {
  for (const c of state.customers) {
    const p = customerPos(state, c);
    c.x = p.x; c.y = p.y;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body + head.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe0b8';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2a1a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 17, 8, Math.PI, 0);
    ctx.fill();
    if (c.phase === 'queue') {
      text(ctx, '💭🍜', p.x + 14, p.y - 22, 13, '#3b2a1a', 'bold', 'left');
    }
    if (c.phase === 'eating') {
      text(ctx, '😋', p.x + 12, p.y - 20, 14, '#3b2a1a', 'bold', 'left');
    }
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    const r = plotRect(state.plots[f.plot].col, state.plots[f.plot].row);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, r.x + r.w / 2, r.y + 52 + (f.y || 0), 18, '#1d7a2e');
    ctx.globalAlpha = 1;
  }
}

function drawPanel(ctx, state) {
  const p = PANEL;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98d4f';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (state.showStaff) {
    drawStaffPanel(ctx, state, p);
    return;
  }
  if (state.selectedPlot >= 0) {
    const plot = state.plots[state.selectedPlot];
    if (plot.building) drawUpgradePanel(ctx, state, p, plot);
    else drawBuildMenu(ctx, state, p);
    return;
  }
  // Idle panel: today's ledger + buttons.
  text(ctx, '📋 LAPORAN HARI INI', p.x + 20, p.y + 34, 18, '#3b2a1a');
  const t = state.today;
  const rows = [
    ['Pendapatan hari ini', `$${t.revenue}`],
    ['Pelanggan dilayani', `${t.served}`],
    ['Pelanggan kabur', `${t.lost}`],
    ['Reputasi', `${Math.round(state.reputation)}/100`],
    ['Kursi meja', `${tableSeats(state)}`],
    ['Koki / Pelayan', `${state.staff.cook} / ${state.staff.waiter}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = p.y + 72 + i * 34;
    text(ctx, k, p.x + 20, y, 15, '#5a4632');
    text(ctx, v, p.x + p.w - 20, y, 15, '#3b2a1a', 'bold', 'right');
  });
  text(ctx, 'Klik petak kosong di lahan untuk membangun.', p.x + 20, p.y + 300, 14, '#7a5a2e');
  text(ctx, 'Klik bangunan untuk naik level.', p.x + 20, p.y + 324, 14, '#7a5a2e');
  text(ctx, 'Spasi = jeda · 1/2 = kecepatan', p.x + 20, p.y + 348, 14, '#7a5a2e');
  text(ctx, `Tujuan: kekayaan ${money(TUNING.winNetWorth)} dalam ${TUNING.maxDays} hari.`, p.x + 20, p.y + 380, 14, '#7a5a2e');
  drawPanelButton(ctx, p.x + 20, p.y + 420, p.w - 40, 52, '👨‍🍳 PANEL STAF — rekrut & upah', '#2e86ab');
  drawPanelButton(ctx, p.x + 20, p.y + 484, p.w - 40, 52, '⏭️ TUTUP HARI (lihat laba)', '#e4572e');
}

function drawBuildMenu(ctx, state, p) {
  text(ctx, '🏗️ BANGUN DI PETAK INI', p.x + 20, p.y + 34, 18, '#3b2a1a');
  BUILDING_ORDER.forEach((id, i) => {
    const def = BUILDINGS[id];
    const y = p.y + 56 + i * 108;
    const afford = state.money >= def.cost;
    ctx.fillStyle = afford ? '#ffffff' : '#efe6d2';
    roundRect(ctx, p.x + 16, y, p.w - 32, 96, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? def.color : '#c9b48a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.fillRect(p.x + 28, y + 12, 54, 54);
    text(ctx, def.short, p.x + 55, y + 48, 15, '#ffffff', 'bold', 'center');
    text(ctx, def.name, p.x + 96, y + 32, 17, '#3b2a1a');
    text(ctx, def.desc, p.x + 96, y + 56, 13, '#7a5a2e');
    text(ctx, `Biaya: $${def.cost}`, p.x + 96, y + 80, 15, afford ? '#1d7a2e' : '#b3261e');
  });
  text(ctx, 'Klik kartu bangunan untuk membangun.', p.x + 20, p.y + 492, 14, '#7a5a2e');
  drawPanelButton(ctx, p.x + 20, p.y + 512, 130, 36, '✕ Batal', '#8a6d3b');
}

function drawUpgradePanel(ctx, state, p, plot) {
  const b = plot.building;
  const def = BUILDINGS[b.type];
  text(ctx, `⬆️ ${def.name} — Lv ${b.level}`, p.x + 20, p.y + 34, 18, '#3b2a1a');
  text(ctx, def.desc, p.x + 20, p.y + 62, 14, '#7a5a2e');
  const income = def.price > 0
    ? `Pendapatan: $${Math.round(def.price * (1 + 0.5 * (b.level - 1)))} / pelanggan`
    : `Kapasitas: ${4 * b.level} kursi`;
  text(ctx, income, p.x + 20, p.y + 92, 15, '#3b2a1a');
  if (b.level < 3) {
    const cost = upgradeCost(def, b.level);
    const afford = state.money >= cost;
    drawPanelButton(ctx, p.x + 20, p.y + 120, p.w - 40, 52, `⬆️ NAIK KE Lv ${b.level + 1} — $${cost}`, afford ? '#1d7a2e' : '#b0a284');
    text(ctx, 'Naik level: +50% pendapatan / +4 kursi.', p.x + 20, p.y + 196, 14, '#7a5a2e');
  } else {
    text(ctx, '★ Level maksimal tercapai!', p.x + 20, p.y + 140, 16, '#1d7a2e');
  }
  drawPanelButton(ctx, p.x + 20, p.y + 508, 130, 36, '✕ Tutup', '#8a6d3b');
}

function drawStaffPanel(ctx, state, p) {
  text(ctx, '👨‍🍳 STAF WARUNG', p.x + 20, p.y + 34, 18, '#3b2a1a');
  Object.values(STAFF).forEach((def, i) => {
    const y = p.y + 56 + i * 150;
    const count = state.staff[def.id];
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, p.x + 16, y, p.w - 32, 132, 10);
    ctx.fill();
    ctx.strokeStyle = '#2e86ab';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${def.name} — ${count} orang`, p.x + 36, y + 32, 18, '#3b2a1a');
    text(ctx, def.desc, p.x + 36, y + 58, 13, '#7a5a2e');
    text(ctx, `Upah: $${def.wage} / orang / hari`, p.x + 36, y + 82, 14, '#b3261e');
    drawPanelButton(ctx, p.x + 36, y + 96, 130, 32, '+ REKRUT', '#1d7a2e');
    if (count > 0) drawPanelButton(ctx, p.x + 178, y + 96, 130, 32, '− PECAT', '#8a6d3b');
  });
  const wages = state.staff.cook * STAFF.cook.wage + state.staff.waiter * STAFF.waiter.wage;
  text(ctx, `Total upah harian: $${wages}`, p.x + 20, p.y + 380, 15, '#3b2a1a');
  text(ctx, 'Staf dibayar tiap akhir hari dari kas.', p.x + 20, p.y + 404, 14, '#7a5a2e');
  drawPanelButton(ctx, p.x + 20, p.y + 508, 160, 36, '← Kembali', '#8a6d3b');
}

function drawPanelButton(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  text(ctx, label, x + w / 2, y + h / 2 + 6, 15, '#ffffff', 'bold', 'center');
}

function drawMessage(ctx, state) {
  if (!state.message || state.clockMinutes > state.messageUntil) return;
  ctx.fillStyle = 'rgba(59,42,26,0.9)';
  roundRect(ctx, 320, 84, 560, 36, 10);
  ctx.fill();
  text(ctx, state.message, 600, 108, 15, '#ffd166', 'bold', 'center');
}
