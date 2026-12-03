// Noodle Stand Tycoon — title, profit, win and lose screens.
// One clear job: draw every screen that is not the play screen.

import { TUNING } from './data.js';
import { W, H } from './render.js';

function money(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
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

function bigButton(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 9, 22, '#ffffff', 'bold', 'center');
}

function streetBackdrop(ctx) {
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(0, 0, W, H);
  // Sun + clouds.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(1080, 110, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.ellipse(240, 100, 90, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(520, 70, 70, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Little stalls along the bottom.
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 230;
    ctx.fillStyle = ['#e4572e', '#2e86ab', '#f2a541', '#7a9e43', '#e4572e'][i];
    ctx.fillRect(x, 560, 150, 90);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(x, 560, 150, 12);
    ctx.fillStyle = '#3b2a1a';
    ctx.fillRect(x + 20, 600, 110, 8);
  }
  ctx.fillStyle = '#6b6b6b';
  ctx.fillRect(0, 650, W, 70);
}

export function drawTitle(ctx, state) {
  streetBackdrop(ctx);
  ctx.fillStyle = 'rgba(59,42,26,0.55)';
  ctx.fillRect(0, 0, W, H);

  text(ctx, '🍜', 640, 150, 90, '#ffd166', 'bold', 'center');
  text(ctx, 'NOODLE STAND', 640, 230, 64, '#ffd166', 'bold', 'center');
  text(ctx, 'TYCOON', 640, 300, 64, '#ffffff', 'bold', 'center');
  text(ctx, 'Bangun kerajaan warung mie dari satu gerobak.', 640, 340, 20, '#fff3d6', 'bold', 'center');

  bigButton(ctx, 490, 380, 300, 64, '▶  MULAI BERJUALAN', '#e4572e');

  ctx.fillStyle = 'rgba(255,248,231,0.95)';
  roundRect(ctx, 340, 470, 600, 150, 14);
  ctx.fill();
  text(ctx, 'CARA MAIN', 640, 502, 16, '#e4572e', 'bold', 'center');
  text(ctx, '• Klik petak kosong → bangun Warung Mie, Gerobak Minuman,', 640, 532, 15, '#3b2a1a', 'bold', 'center');
  text(ctx, '   Stan Camilan, atau Area Meja — tiap bangunan ada biayanya.', 640, 556, 15, '#3b2a1a', 'bold', 'center');
  text(ctx, '• Layani pelanggan, rekrut koki & pelayan, naikkan level.', 640, 580, 15, '#3b2a1a', 'bold', 'center');
  text(ctx, `• Capai kekayaan ${money(TUNING.winNetWorth)} dalam ${TUNING.maxDays} hari. Spasi = jeda.`, 640, 604, 15, '#3b2a1a', 'bold', 'center');

  text(ctx, 'Game orisinal — dimainkan dengan mouse + keyboard, tanpa internet.', 640, 660, 13, '#fff3d6', 'bold', 'center');
}

export function drawProfit(ctx, state) {
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3b2a1a';
  ctx.fillRect(0, 0, W, 72);
  text(ctx, '📈  LAPORAN LABA — AKHIR HARI', 24, 46, 24, '#ffd166');

  const last = state.ledger[state.ledger.length - 1];
  if (!last) return;
  text(ctx, `Hari ${last.day} selesai — jam 21:00, warung tutup.`, 24, 110, 18, '#3b2a1a');

  // Ledger card.
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 24, 130, 560, 320, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98d4f';
  ctx.lineWidth = 2;
  ctx.stroke();
  const rows = [
    ['Pendapatan (penjualan)', last.revenue, '#1d7a2e'],
    ['Biaya bahan (30%)', -last.ingredients, '#b3261e'],
    ['Upah staf', -last.wages, '#b3261e'],
    ['Sewa lahan', -last.rent, '#b3261e'],
  ];
  rows.forEach(([label, v, color], i) => {
    const y = 180 + i * 44;
    text(ctx, label, 56, y, 18, '#3b2a1a');
    text(ctx, `${v >= 0 ? '+' : '−'}$${Math.abs(v)}`, 552, y, 18, color, 'bold', 'right');
  });
  ctx.strokeStyle = '#b98d4f';
  ctx.beginPath();
  ctx.moveTo(56, 356);
  ctx.lineTo(552, 356);
  ctx.stroke();
  text(ctx, 'LABA BERSIH', 56, 396, 20, '#3b2a1a');
  text(ctx, `${last.net >= 0 ? '+' : '−'}$${Math.abs(last.net)}`, 552, 396, 22, last.net >= 0 ? '#1d7a2e' : '#b3261e', 'bold', 'right');
  text(ctx, `Kas sekarang: ${money(state.money)}`, 56, 430, 16, '#5a4632');

  // 7-day bar chart.
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 620, 130, 636, 300, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98d4f';
  ctx.stroke();
  text(ctx, 'GRAFIK LABA 7 HARI TERAKHIR', 652, 168, 18, '#3b2a1a');
  const days = state.ledger.slice(-7);
  const maxAbs = Math.max(10, ...days.map((d) => Math.abs(d.net)));
  const baseY = 380;
  const barW = 56;
  days.forEach((d, i) => {
    const x = 668 + i * 84;
    const h = (Math.abs(d.net) / maxAbs) * 130;
    ctx.fillStyle = d.net >= 0 ? '#1d7a2e' : '#b3261e';
    if (d.net >= 0) ctx.fillRect(x, baseY - h, barW, h);
    else ctx.fillRect(x, baseY, barW, h);
    ctx.fillStyle = '#3b2a1a';
    text(ctx, `H${d.day}`, x + barW / 2, baseY + 24, 13, '#3b2a1a', 'bold', 'center');
    text(ctx, `$${d.net}`, x + barW / 2, d.net >= 0 ? baseY - h - 8 : baseY + h + 18, 12, '#3b2a1a', 'bold', 'center');
  });
  ctx.strokeStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.moveTo(648, baseY);
  ctx.lineTo(1240, baseY);
  ctx.stroke();

  // Goal progress.
  const worth = state.money;
  const pct = Math.min(1, worth / TUNING.winNetWorth);
  text(ctx, `Menuju ${money(TUNING.winNetWorth)}: ${Math.round(pct * 100)}%`, 24, 480, 18, '#3b2a1a');
  ctx.fillStyle = '#e0cba0';
  roundRect(ctx, 24, 496, 1232, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#1d7a2e';
  if (pct > 0) {
    roundRect(ctx, 24, 496, Math.max(26, 1232 * pct), 26, 13);
    ctx.fill();
  }

  bigButton(ctx, 440, 560, 400, 64, '▶  LANJUT HARI BERIKUTNYA', '#e4572e');
  text(ctx, 'Besok: pelanggan baru, permintaan baru. Rencanakan bangunanmu!', 640, 660, 14, '#7a5a2e', 'bold', 'center');
}

export function drawEnd(ctx, state, won) {
  streetBackdrop(ctx);
  ctx.fillStyle = won ? 'rgba(29,122,46,0.72)' : 'rgba(120,30,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    text(ctx, '🏆', 640, 180, 90, '#ffd166', 'bold', 'center');
    text(ctx, 'KERAJAAN MIE TERCAPAI!', 640, 270, 52, '#ffd166', 'bold', 'center');
    text(ctx, `Kekayaanmu menembus ${money(TUNING.winNetWorth)} dalam ${state.day} hari.`, 640, 320, 20, '#ffffff', 'bold', 'center');
  } else {
    text(ctx, '💸', 640, 180, 90, '#ffd166', 'bold', 'center');
    text(ctx, 'WARUNG BANGKRUT', 640, 270, 52, '#ffffff', 'bold', 'center');
    text(ctx, 'Kas minus dua hari beruntun — gerobak harus dijual.', 640, 320, 20, '#fff3d6', 'bold', 'center');
  }
  text(ctx, `Kas akhir: ${money(state.money)}  ·  Pelanggan dilayani: ${state.stats.served}  ·  Total pendapatan: ${money(state.stats.earned)}`, 640, 370, 18, '#ffffff', 'bold', 'center');
  bigButton(ctx, 490, 420, 300, 64, '↻  MAIN LAGI', '#e4572e');
}
