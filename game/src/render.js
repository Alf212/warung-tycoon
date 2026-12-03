// Canvas drawing for Warung Tycoon: the street, the six plots, the four
// building silhouettes, walking customers, staff and coin pops. Everything
// is drawn from the simulation state, so the same state always paints the
// same frame. No images are loaded; every shape is drawn in code.

import { BUILDINGS, CUSTOMER_COLORS, STAFF } from './config.js';
import { buildingById } from './sim.js';

const PLOT_W = 210;
const PLOT_H = 150;
const PLOT_GAP_X = 26;
const PLOT_GAP_Y = 30;
const PLOT_ORIGIN_X = 30;
const PLOT_ORIGIN_Y = 118;

// Plot centres in the order the simulation numbers them (row by row).
export function plotRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: PLOT_ORIGIN_X + col * (PLOT_W + PLOT_GAP_X),
    y: PLOT_ORIGIN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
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

function drawPerson(ctx, x, y, color, scale = 1, sitting = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // legs
  ctx.fillStyle = '#2f3a4a';
  if (sitting) {
    ctx.fillRect(-7, 8, 5, 8);
    ctx.fillRect(2, 8, 5, 8);
  } else {
    ctx.fillRect(-7, 8, 5, 12);
    ctx.fillRect(2, 8, 5, 12);
  }
  // body
  ctx.fillStyle = color;
  roundRect(ctx, -9, -8, 18, 18, 6);
  ctx.fill();
  // head
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -16, 8, 0, Math.PI * 2);
  ctx.fill();
  // hair cap
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(0, -17, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, t) {
  const bob = Math.sin(t * 6) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a6508';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Rp', 0, 0.5);
  ctx.restore();
}

function drawGerobak(ctx, x, y, w, h, def, level) {
  // cart body
  ctx.fillStyle = def.color;
  roundRect(ctx, x + 18, y + h - 62, w - 36, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x + 14, y + h - 30, w - 28, 6);
  // wheels
  ctx.fillStyle = '#2f3a4a';
  ctx.beginPath();
  ctx.arc(x + 40, y + h - 16, 11, 0, Math.PI * 2);
  ctx.arc(x + w - 40, y + h - 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.arc(x + 40, y + h - 16, 4, 0, Math.PI * 2);
  ctx.arc(x + w - 40, y + h - 16, 4, 0, Math.PI * 2);
  ctx.fill();
  // umbrella
  ctx.fillStyle = def.roof;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 66);
  ctx.quadraticCurveTo(x + w / 2, y + h - 108, x + w - 8, y + h - 66);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b3418';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h - 104);
  ctx.lineTo(x + w / 2, y + h - 64);
  ctx.stroke();
  // skewers on the cart
  ctx.strokeStyle = '#f7c948';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 34 + i * 18, y + h - 74);
    ctx.lineTo(x + 40 + i * 18, y + h - 88);
    ctx.stroke();
  }
  drawLevelStars(ctx, x + w - 34, y + 14, level);
}

function drawWarung(ctx, x, y, w, h, def, level) {
  // walls
  ctx.fillStyle = '#f6e3c2';
  ctx.fillRect(x + 22, y + h - 78, w - 44, 52);
  ctx.fillStyle = def.color;
  ctx.fillRect(x + 22, y + h - 78, w - 44, 10);
  // pitched roof
  ctx.fillStyle = def.roof;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + h - 76);
  ctx.lineTo(x + w / 2, y + h - 118);
  ctx.lineTo(x + w - 10, y + h - 76);
  ctx.closePath();
  ctx.fill();
  // door + window
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + w / 2 - 14, y + h - 52, 28, 26);
  ctx.fillStyle = '#bfe3f2';
  ctx.fillRect(x + 30, y + h - 64, 26, 20);
  ctx.fillRect(x + w - 56, y + h - 64, 26, 20);
  // sign board
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, x + 34, y + h - 112, w - 68, 20, 5);
  ctx.fill();
  ctx.strokeStyle = def.roof;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5a3a22';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WARUNG NASI', x + w / 2, y + h - 101);
  drawLevelStars(ctx, x + w - 34, y + 14, level);
}

function drawKedai(ctx, x, y, w, h, def, level) {
  // shop body
  ctx.fillStyle = '#efe0c8';
  ctx.fillRect(x + 20, y + h - 84, w - 40, 58);
  // awning stripes
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? def.roof : '#f6f1e3';
    ctx.fillRect(x + 16 + i * ((w - 32) / 5), y + h - 100, (w - 32) / 5, 20);
  }
  ctx.fillStyle = def.roof;
  ctx.fillRect(x + 16, y + h - 82, w - 32, 4);
  // window + door
  ctx.fillStyle = '#bfe3f2';
  ctx.fillRect(x + 30, y + h - 66, 44, 30);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + w - 62, y + h - 66, 32, 40);
  // coffee cup sign
  ctx.fillStyle = '#fff8e7';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 116, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☕', x + w / 2, y + h - 115);
  drawLevelStars(ctx, x + w - 34, y + 14, level);
}

function drawResto(ctx, x, y, w, h, def, level) {
  // main hall
  ctx.fillStyle = '#e8eef5';
  ctx.fillRect(x + 16, y + h - 88, w - 32, 62);
  ctx.fillStyle = def.color;
  ctx.fillRect(x + 16, y + h - 88, w - 32, 12);
  // columns
  ctx.fillStyle = '#dfe6ee';
  for (const cx of [x + 34, x + w / 2 - 6, x + w - 46]) {
    ctx.fillRect(cx, y + h - 76, 12, 50);
  }
  // roof
  ctx.fillStyle = def.roof;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 86);
  ctx.lineTo(x + w / 2, y + h - 122);
  ctx.lineTo(x + w - 8, y + h - 86);
  ctx.closePath();
  ctx.fill();
  // sign
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, x + 40, y + h - 118, w - 80, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#2e4a6b';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESTO KELUARGA', x + w / 2, y + h - 107);
  // warm windows
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x + 52, y + h - 62, 30, 24);
  ctx.fillRect(x + w - 82, y + h - 62, 30, 24);
  drawLevelStars(ctx, x + w - 34, y + 14, level);
}

function drawLevelStars(ctx, x, y, level) {
  ctx.fillStyle = '#f7c948';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('★'.repeat(level) + '☆'.repeat(3 - level), x - 26, y);
}

const BUILDING_DRAW = {
  gerobak: drawGerobak,
  warung: drawWarung,
  kedai: drawKedai,
  resto: drawResto,
};

function drawEmptyPlot(ctx, rect, index, selected) {
  ctx.save();
  ctx.strokeStyle = selected ? '#f7c948' : '#9db3c8';
  ctx.lineWidth = selected ? 3 : 2;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = selected ? '#f7c948' : '#7d94a8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', rect.x + rect.w / 2, rect.y + rect.h / 2 - 22);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('PLOT KOSONG', rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#5d7488';
  ctx.fillText('Klik untuk membangun', rect.x + rect.w / 2, rect.y + rect.h / 2 + 26);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#8ba0b2';
  ctx.fillText(`Plot ${index + 1}`, rect.x + rect.w / 2, rect.y + 16);
  ctx.restore();
}

function drawBuildingPlot(ctx, rect, plot, state) {
  const def = buildingById(plot.type);
  ctx.save();
  // grass + paving
  ctx.fillStyle = '#cfe8b4';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = '#e8ddc0';
  ctx.fillRect(rect.x + 8, rect.y + rect.h - 34, rect.w - 16, 26);
  BUILDING_DRAW[plot.type](ctx, rect.x, rect.y, rect.w, rect.h, def, plot.level);
  // name tag
  ctx.fillStyle = 'rgba(20, 30, 40, 0.78)';
  roundRect(ctx, rect.x + 8, rect.y + rect.h - 30, 118, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${def.short} Lv${plot.level}`, rect.x + 14, rect.y + rect.h - 19);
  // staff badges
  plot.staff.forEach((staffId, i) => {
    const staff = STAFF.find((s) => s.id === staffId);
    ctx.fillStyle = '#2e4a6b';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 16 - i * 26, rect.y + rect.h - 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(staff.icon, rect.x + rect.w - 16 - i * 26, rect.y + rect.h - 19);
  });
  // seated customers eating at this building
  const seated = state.dayCustomers.filter(
    (c) => c.plot === state.plots.indexOf(plot) && state.dayTime >= c.arrive + c.walk && !c.paid,
  );
  seated.slice(0, 3).forEach((c, i) => {
    const sx = rect.x + 44 + i * 56 + (c.seat - 1) * 10;
    const sy = rect.y + rect.h - 44;
    drawPerson(ctx, sx, sy, CUSTOMER_COLORS[c.color], 0.85, true);
  });
  ctx.restore();
}

function drawWalkingCustomers(ctx, state) {
  if (state.phase !== 'day') return;
  for (const c of state.dayCustomers) {
    const rect = plotRect(c.plot);
    const progress = Math.min(1, Math.max(0, (state.dayTime - c.arrive) / c.walk));
    if (progress >= 1 || state.dayTime < c.arrive) continue;
    // Walk in from the bottom of the street toward the plot door.
    const startX = rect.x + rect.w / 2 + (c.seat - 1) * 60;
    const startY = 760;
    const x = startX + (rect.x + rect.w / 2 - startX) * progress;
    const y = startY + (rect.y + rect.h - 10 - startY) * progress;
    const bob = Math.sin(state.dayTime * 10 + c.arrive * 7) * 2;
    drawPerson(ctx, x, y + bob, CUSTOMER_COLORS[c.color], 1, false);
  }
}

function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    const rect = plotRect(coin.plot);
    drawCoin(ctx, rect.x + rect.w / 2, rect.y + 26, state.dayTime - coin.born);
  }
}

/** Paint one frame of the street scene for `state` at canvas `ctx`. */
export function drawScene(ctx, state, width, height) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#bfe3f2');
  sky.addColorStop(0.55, '#e8f4e4');
  sky.addColorStop(0.55, '#9ccb7a');
  sky.addColorStop(1, '#7fb35e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // sun
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(width - 90, 56, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.beginPath();
  ctx.arc(width - 90, 56, 44, 0, Math.PI * 2);
  ctx.fill();
  // clouds (fixed positions, part of the scenery, not the simulation)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (const [cx, cy, cw] of [[120, 44, 90], [330, 70, 70], [560, 38, 100]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // street header
  ctx.fillStyle = 'rgba(20, 30, 40, 0.55)';
  roundRect(ctx, 24, 18, 350, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍜  Jalan Kuliner — 6 Plot Usaha', 38, 41);
  // road at the bottom
  ctx.fillStyle = '#5d6b7a';
  ctx.fillRect(0, 700, width, 100);
  ctx.fillStyle = '#f7c948';
  for (let x = 20; x < width; x += 90) ctx.fillRect(x, 746, 46, 5);
  // plots
  state.plots.forEach((plot, index) => {
    const rect = plotRect(index);
    if (plot === null) drawEmptyPlot(ctx, rect, index, state.selectedPlot === index);
    else drawBuildingPlot(ctx, rect, plot, state);
  });
  drawWalkingCustomers(ctx, state);
  drawCoins(ctx, state);
  // day progress bar while a day runs
  if (state.phase === 'day') {
    const barW = width - 48;
    ctx.fillStyle = 'rgba(20, 30, 40, 0.55)';
    roundRect(ctx, 24, 668, barW, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, 26, 670, (barW - 4) * Math.min(1, state.dayTime / 24), 16, 6);
    ctx.fill();
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const barText = `Hari ${state.day} sedang berjalan… ${state.dayCustomers.filter((c) => c.paid).length} pelanggan sudah membayar`;
    ctx.strokeStyle = 'rgba(20, 30, 40, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(barText, width / 2, 679);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(barText, width / 2, 679);
  }
}

export { BUILDINGS };
