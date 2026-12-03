// Static data for Warung Tycoon: building types, staff, menu prices,
// milestones and the numbers the simulation uses. No logic lives here,
// only the tuned constants, so balancing is a one-file edit.

export const START_MONEY = 150000;
export const WIN_NET_WORTH = 1000000;
export const PLOT_COUNT = 6;
export const SEED = 20261203;

// Four building types. `customers` is the base daily footfall at level 1,
// `ticket` the average spend per customer before the menu-price multiplier.
export const BUILDINGS = [
  {
    id: 'gerobak',
    name: 'Gerobak Sate',
    short: 'Gerobak',
    cost: 25000,
    customers: 9,
    ticket: 8000,
    color: '#e07840',
    roof: '#b8452a',
    desc: 'Murah meriah, laris di pinggir jalan.',
    icon: '🛒',
  },
  {
    id: 'warung',
    name: 'Warung Nasi',
    short: 'Warung',
    cost: 60000,
    customers: 15,
    ticket: 12000,
    color: '#f2b544',
    roof: '#a3542e',
    desc: 'Nasi uduk + lauk, langganan kantoran.',
    icon: '🍚',
  },
  {
    id: 'kedai',
    name: 'Kedai Kopi',
    short: 'Kedai',
    cost: 120000,
    customers: 22,
    ticket: 15000,
    color: '#7a5a3a',
    roof: '#3f6d4e',
    desc: 'Kopi tubruk & gorengan, nongkrong santai.',
    icon: '☕',
  },
  {
    id: 'resto',
    name: 'Resto Keluarga',
    short: 'Resto',
    cost: 250000,
    customers: 32,
    ticket: 25000,
    color: '#4e7fa8',
    roof: '#2e4a6b',
    desc: 'Tempat makan keluarga, omzet paling besar.',
    icon: '🍽️',
  },
];

// Level multipliers: level 2 costs 60% of the base price, level 3 costs 120%.
export const UPGRADE_COST_RATE = [0, 0.6, 1.2];
export const UPGRADE_CUSTOMER_RATE = [1, 1.5, 2.1];
export const MAX_LEVEL = 3;

// Staff hired per building (max 2 per building). Salary is paid every day.
export const STAFF = [
  {
    id: 'pelayan',
    name: 'Pelayan',
    salary: 8000,
    customerBonus: 0.25,
    ticketBonus: 0,
    desc: '+25% pelanggan dilayani',
    icon: '🧑‍🍳',
  },
  {
    id: 'koki',
    name: 'Koki',
    salary: 12000,
    customerBonus: 0,
    ticketBonus: 0.3,
    desc: '+30% harga jual per porsi',
    icon: '👨‍🍳',
  },
];
export const MAX_STAFF_PER_BUILDING = 2;

// Menu price levels the player sets for the whole warung.
export const PRICE_LEVELS = [
  { id: 'murah', label: 'Murah', rate: 0.85, demand: 1.25, desc: 'Ramai, untung tipis' },
  { id: 'normal', label: 'Normal', rate: 1.0, demand: 1.0, desc: 'Seimbang' },
  { id: 'mahal', label: 'Mahal', rate: 1.3, demand: 0.7, desc: 'Sepi, untung besar' },
];

// Daily upkeep per building level (repairs, gas, bahan habis pakai).
export const UPKEEP_PER_LEVEL = 1500;

// Milestones shown as the player's wealth grows.
export const MILESTONES = [
  { worth: 200000, label: 'Warung Tetap' },
  { worth: 400000, label: 'Juragan Kecil' },
  { worth: 700000, label: 'Bos Kuliner' },
  { worth: 1000000, label: 'TAIPAN WARUNG' },
];

// Palette for the customer figures (clothes), cycled by index.
export const CUSTOMER_COLORS = ['#d94f4f', '#4f7dd9', '#4fae5f', '#d9a44f', '#9b5fd9', '#4fd9c4', '#d94f9b', '#7a8a99'];
