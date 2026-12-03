// DOM panels for Warung Tycoon: the top money/day strip, the build menu,
// price and staff controls, the ledger with its bar chart, the profit modal
// and the activity log. This file only reads state and wires clicks to the
// simulation; it never rolls its own dice.

import {
  BUILDINGS, MAX_LEVEL, MAX_STAFF_PER_BUILDING, MILESTONES, PRICE_LEVELS,
  STAFF, UPKEEP_PER_LEVEL, UPGRADE_COST_RATE, WIN_NET_WORTH,
} from './config.js';
import {
  buyBuilding, buildingById, fireStaff, hireStaff, netWorth, setPriceLevel,
  staffById, upgradeBuilding,
} from './sim.js';

export function rupiah(n) {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}

function el(id) {
  return document.getElementById(id);
}

function nextMilestone(state) {
  const worth = netWorth(state);
  for (const m of MILESTONES) {
    if (worth < m.worth) return { label: m.label, target: m.worth, worth, progress: worth / m.worth };
  }
  return { label: 'TAIPAN WARUNG', target: WIN_NET_WORTH, worth, progress: 1 };
}

/** Refresh every live number in the top strip and the milestone bar. */
export function refreshTopBar(state) {
  el('money').textContent = rupiah(state.money);
  el('day').textContent = 'Hari ' + state.day;
  el('worth').textContent = rupiah(netWorth(state));
  const next = nextMilestone(state);
  el('milestone-label').textContent = 'Target: ' + next.label + ' — ' + rupiah(next.target);
  el('milestone-fill').style.width = Math.round(next.progress * 100) + '%';
  el('milestone-pct').textContent = Math.round(next.progress * 100) + '%';
  el('btn-day').disabled = state.phase !== 'play';
}

/** The build menu: four building cards with costs and what they earn. */
export function renderBuildMenu(state, onPick) {
  const box = el('build-list');
  box.innerHTML = '';
  for (const def of BUILDINGS) {
    const card = document.createElement('button');
    card.className = 'build-card' + (state.selectedBuilding === def.id ? ' selected' : '');
    card.type = 'button';
    const affordable = state.money >= def.cost;
    card.innerHTML =
      `<span class="build-icon">${def.icon}</span>` +
      `<span class="build-name">${def.name}</span>` +
      `<span class="build-cost ${affordable ? '' : 'poor'}">${rupiah(def.cost)}</span>` +
      `<span class="build-stat">~${def.customers} pelanggan/hari · ${rupiah(def.ticket)}/orang</span>` +
      `<span class="build-desc">${def.desc}</span>`;
    card.addEventListener('click', () => onPick(def.id));
    box.appendChild(card);
  }
  el('build-hint').textContent =
    state.selectedPlot >= 0
      ? `Membangun di Plot ${state.selectedPlot + 1}: pilih bangunan, lalu tekan "Bangun di Plot ${state.selectedPlot + 1}".`
      : 'Klik sebuah plot kosong di peta, lalu pilih bangunan di sini.';
  el('btn-build').disabled = state.selectedPlot < 0 || state.phase !== 'play';
  el('btn-build').textContent =
    state.selectedPlot >= 0 ? `Bangun di Plot ${state.selectedPlot + 1}` : 'Pilih plot dulu';
}

/** Price level buttons (Murah / Normal / Mahal). */
export function renderPriceMenu(state, onPick) {
  const box = el('price-list');
  box.innerHTML = '';
  for (const level of PRICE_LEVELS) {
    const btn = document.createElement('button');
    btn.className = 'price-btn' + (state.priceLevel === level.id ? ' selected' : '');
    btn.type = 'button';
    btn.innerHTML = `<b>${level.label}</b><span>×${level.rate} harga · ×${level.demand} pelanggan</span><i>${level.desc}</i>`;
    btn.addEventListener('click', () => onPick(level.id));
    box.appendChild(btn);
  }
}

/** Staff panel for the selected plot's building, or a hint when none. */
export function renderStaffPanel(state, onHire, onFire) {
  const box = el('staff-list');
  box.innerHTML = '';
  const plot = state.selectedPlot >= 0 ? state.plots[state.selectedPlot] : null;
  if (!plot) {
    el('staff-hint').textContent = 'Pilih plot yang sudah ada bangunannya untuk mengatur karyawan.';
    return;
  }
  const def = buildingById(plot.type);
  el('staff-hint').textContent = `${def.name} Lv${plot.level} — ${plot.staff.length}/${MAX_STAFF_PER_BUILDING} karyawan.`;
  for (const staff of STAFF) {
    const hired = plot.staff.includes(staff.id);
    const row = document.createElement('div');
    row.className = 'staff-row';
    row.innerHTML =
      `<span class="staff-icon">${staff.icon}</span>` +
      `<span class="staff-name">${staff.name}<i>${staff.desc} · ${rupiah(staff.salary)}/hari</i></span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = hired ? 'btn-fire' : 'btn-hire';
    btn.textContent = hired ? 'Berhentikan' : 'Rekrut';
    btn.addEventListener('click', () => (hired ? onFire(staff.id) : onHire(staff.id)));
    row.appendChild(btn);
    box.appendChild(row);
  }
  const upCost = plot.level < MAX_LEVEL ? Math.round(def.cost * UPGRADE_COST_RATE[plot.level]) : 0;
  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'btn-upgrade';
  up.disabled = plot.level >= MAX_LEVEL || state.money < upCost || state.phase !== 'play';
  up.textContent =
    plot.level >= MAX_LEVEL
      ? 'Sudah Level Maksimal ★★★'
      : `⬆ Upgrade ke Lv${plot.level + 1} — ${rupiah(upCost)} (+50% pelanggan)`;
  up.addEventListener('click', () => {
    const err = upgradeBuilding(state, state.selectedPlot);
    if (err) flashMessage(err);
  });
  box.appendChild(up);
  el('upkeep-note').textContent =
    `Biaya harian bangunan ini: ${rupiah(UPKEEP_PER_LEVEL * plot.level)} perawatan` +
    (plot.staff.length ? ` + ${rupiah(plot.staff.reduce((s, id) => s + staffById(id).salary, 0))} gaji` : '') + '.';
}

/** Ledger: last days as bars plus the running totals. */
export function renderLedger(state) {
  const box = el('ledger-bars');
  box.innerHTML = '';
  const days = state.ledger.slice(-7);
  if (days.length === 0) {
    box.innerHTML = '<p class="empty-note">Belum ada hari yang selesai. Jalankan hari pertamamu!</p>';
  } else {
    const max = Math.max(...days.map((d) => Math.max(d.revenue, d.expenses)), 1);
    for (const d of days) {
      const row = document.createElement('div');
      row.className = 'ledger-row';
      row.innerHTML =
        `<span class="ledger-day">Hari ${d.day}</span>` +
        `<span class="ledger-bar"><i class="bar-in" style="width:${Math.round((d.revenue / max) * 100)}%"></i>` +
        `<i class="bar-out" style="width:${Math.round((d.expenses / max) * 100)}%"></i></span>` +
        `<span class="ledger-num ${d.profit >= 0 ? 'good' : 'bad'}">${d.profit >= 0 ? '+' : ''}${rupiah(d.profit)}</span>`;
      box.appendChild(row);
    }
  }
  el('ledger-total-in').textContent = rupiah(state.totalEarned);
  el('ledger-total-out').textContent = rupiah(state.totalSpent);
  el('ledger-customers').textContent = String(state.ledger.reduce((s, d) => s + d.customers, 0));
}

/** Activity log, newest first, capped at 8 lines. */
export function renderLog(state) {
  const box = el('log-list');
  box.innerHTML = '';
  for (const line of state.log.slice(0, 8)) {
    const li = document.createElement('li');
    li.textContent = line;
    box.appendChild(li);
  }
}

export function flashMessage(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.classList.add('show');
  window.clearTimeout(flashMessage.timer);
  flashMessage.timer = window.setTimeout(() => toast.classList.remove('show'), 2200);
}

/** The end-of-day profit screen. */
export function showProfit(state, onNext) {
  const last = state.ledger[state.ledger.length - 1];
  el('profit-title').textContent = `Laporan Hari ${last.day}`;
  el('profit-in').textContent = rupiah(last.revenue);
  el('profit-out').textContent = rupiah(last.expenses);
  el('profit-net').textContent = (last.profit >= 0 ? '+' : '') + rupiah(last.profit);
  el('profit-net').className = last.profit >= 0 ? 'good' : 'bad';
  el('profit-customers').textContent = `${last.customers} pelanggan dilayani`;
  el('profit-note').textContent =
    last.profit >= 0
      ? 'Hari yang menguntungkan! Terus kembangkan warungmu.'
      : 'Hari ini merugi — coba turunkan harga atau tambah bangunan.';
  el('profit-next').textContent = `Lanjut ke Hari ${state.day} →`;
  el('profit-modal').classList.remove('hidden');
  el('profit-next').onclick = onNext;
}

export function hideProfit() {
  el('profit-modal').classList.add('hidden');
}

export function showWin(state) {
  el('end-title').textContent = '🏆 TAIPAN WARUNG!';
  el('end-text').textContent =
    `Kekayaanmu mencapai ${rupiah(netWorth(state))} di hari ${state.day}. ` +
    'Dari satu gerobak kecil menjadi kerajaan kuliner. Selamat, Juragan!';
  el('end-modal').classList.remove('hidden');
}

export function showBankrupt(state) {
  el('end-title').textContent = '💸 Warung Bangkrut';
  el('end-text').textContent =
    `Uangmu habis di hari ${state.day}. Modal awal Rp 150.000 tidak cukup ` +
    'menutup biaya hari ini. Coba lagi dengan harga dan karyawan yang berbeda.';
  el('end-modal').classList.remove('hidden');
}

export function hideEnd() {
  el('end-modal').classList.add('hidden');
}

/** Re-render every panel from the current state. */
export function refreshAll(state, handlers) {
  refreshTopBar(state);
  renderBuildMenu(state, handlers.pickBuilding);
  renderPriceMenu(state, handlers.pickPrice);
  renderStaffPanel(state, handlers.hire, handlers.fire);
  renderLedger(state);
  renderLog(state);
}
