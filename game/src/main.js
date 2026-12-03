// Warung Tycoon bootstrap: parse ?shot=, own the canvas loop, wire mouse
// and keyboard input, and keep the simulation and the panels in step.
//
// The loop advances the simulation in fixed 1/60 s slices counted from the
// frame counter, never from the wall clock, so a given input sequence always
// replays the same days. Screenshot mode (?shot=...) stages a frozen scene
// and paints it once instead of looping.

import { SEED } from './config.js';
import { DAY_LENGTH, DAY_SLICE, buyBuilding, createState, hireStaff, fireStaff, nextDay, setPriceLevel, startDay, stepDay } from './sim.js';
import { drawScene, plotRect } from './render.js';
import { stageShot } from './shots.js';
import {
  flashMessage, hideEnd, hideProfit, refreshAll, showBankrupt, showProfit,
  showWin,
} from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SEED;

const state = createState(seed);
let screen = 'title';

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function paint() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  drawScene(ctx, state, w, h);
}

function handlers() {
  return {
    pickBuilding(id) {
      state.selectedBuilding = id;
      refreshAll(state, handlers());
    },
    pickPrice(id) {
      const err = setPriceLevel(state, id);
      if (err) flashMessage(err);
      refreshAll(state, handlers());
    },
    hire(id) {
      const err = hireStaff(state, state.selectedPlot, id);
      if (err) flashMessage(err);
      refreshAll(state, handlers());
    },
    fire(id) {
      const err = fireStaff(state, state.selectedPlot, id);
      if (err) flashMessage(err);
      refreshAll(state, handlers());
    },
  };
}

function selectPlotAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  for (let i = 0; i < state.plots.length; i += 1) {
    const p = plotRect(i);
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      state.selectedPlot = i;
      refreshAll(state, handlers());
      paint();
      return true;
    }
  }
  return false;
}

function onDayButton() {
  if (state.phase !== 'play') return;
  const err = startDay(state);
  if (err) {
    flashMessage(err);
    return;
  }
  refreshAll(state, handlers());
}

function onBuildButton() {
  if (state.selectedPlot < 0) return;
  const err = buyBuilding(state, state.selectedPlot, state.selectedBuilding);
  if (err) {
    flashMessage(err);
    return;
  }
  refreshAll(state, handlers());
  paint();
}

function onStartButton() {
  state.phase = 'play';
  document.getElementById('title-modal').classList.add('hidden');
  refreshAll(state, handlers());
  paint();
}

function onProfitNext() {
  hideProfit();
  nextDay(state);
  refreshAll(state, handlers());
  paint();
}

function onEndRestart() {
  hideEnd();
  const fresh = createState(seed);
  Object.assign(state, fresh);
  state.phase = 'play';
  document.getElementById('title-modal').classList.add('hidden');
  refreshAll(state, handlers());
  paint();
}

function bindInput() {
  canvas.addEventListener('click', (event) => selectPlotAt(event.clientX, event.clientY));
  document.getElementById('btn-day').addEventListener('click', onDayButton);
  document.getElementById('btn-build').addEventListener('click', onBuildButton);
  document.getElementById('btn-start').addEventListener('click', onStartButton);
  document.getElementById('profit-next').addEventListener('click', onProfitNext);
  document.getElementById('end-restart').addEventListener('click', onEndRestart);
  document.getElementById('end-close').addEventListener('click', () => {
    hideEnd();
    state.phase = 'play';
    refreshAll(state, handlers());
    paint();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      if (state.phase === 'title') onStartButton();
      else if (state.phase === 'play') onDayButton();
      else if (state.phase === 'profit') onProfitNext();
      event.preventDefault();
    }
    if (event.key >= '1' && event.key <= '6') {
      state.selectedPlot = Number(event.key) - 1;
      refreshAll(state, handlers());
      paint();
    }
  });
  window.addEventListener('resize', () => {
    resize();
    paint();
  });
}

// Fixed-step loop: each animation frame advances the day by exactly one
// slice, so the animation is a pure function of the frame count.
let frame = 0;
let lastPhase = state.phase;
function loop() {
  frame += 1;
  if (state.phase === 'day') {
    const ended = stepDay(state, DAY_SLICE);
    if (ended) {
      refreshAll(state, handlers());
      if (state.phase === 'profit') showProfit(state, onProfitNext);
      else if (state.phase === 'won') showWin(state);
      else if (state.phase === 'bankrupt') showBankrupt(state);
    }
  }
  if (state.phase !== lastPhase) {
    lastPhase = state.phase;
    refreshAll(state, handlers());
  }
  paint();
  window.requestAnimationFrame(loop);
}

function boot() {
  resize();
  bindInput();
  if (shot) {
    screen = stageShot(shot, state);
    document.getElementById('title-modal').classList.add('hidden');
    if (screen === 'title') {
      document.getElementById('title-modal').classList.remove('hidden');
    } else if (screen === 'profit') {
      showProfit(state, onProfitNext);
    }
    refreshAll(state, handlers());
    paint();
    document.title = 'Warung Tycoon — shot ' + shot;
    return; // frozen frame: no loop, so the capture is pixel-identical
  }
  document.getElementById('title-modal').classList.remove('hidden');
  refreshAll(state, handlers());
  paint();
  window.requestAnimationFrame(loop);
}

boot();
