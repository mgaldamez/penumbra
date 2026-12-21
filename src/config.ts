// PENUMBRA — configuración, tipos y paleta global.

export const VIEW_W = 480; // resolución interna (px)
export const VIEW_H = 270;
export const TILE = 16; // tamaño de tile en px

// ---- Física ----
export const GRAVITY = 1500; // px/s²
export const MAX_FALL = 720; // px/s

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ---- Armas ----
export type WeaponType = 'normal' | 'spread' | 'laser' | 'flame' | 'rocket' | 'grenade';

export interface WeaponDef {
  id: WeaponType;
  name: string;
  cooldown: number; // ms entre disparos
  damage: number;
  speed: number; // px/s del proyectil
  color: string;
  desc: string;
}

export const WEAPONS: Record<WeaponType, WeaponDef> = {
  normal: {
    id: 'normal',
    name: 'El Cuete',
    cooldown: 160,
    damage: 12,
    speed: 420,
    color: '#ffd27a',
    desc: 'Disparo convencional',
  },
  spread: {
    id: 'spread',
    name: 'La Regadera',
    cooldown: 260,
    damage: 9,
    speed: 360,
    color: '#ff9d4a',
    desc: 'Disparo múltiple',
  },
  laser: {
    id: 'laser',
    name: 'El Rayo',
    cooldown: 120,
    damage: 18,
    speed: 720,
    color: '#7af0ff',
    desc: 'Haz perforante',
  },
  flame: {
    id: 'flame',
    name: 'El Chamusco',
    cooldown: 60,
    damage: 6,
    speed: 200,
    color: '#ff5a2a',
    desc: 'Lanzallamas',
  },
  rocket: {
    id: 'rocket',
    name: 'La Cuetona',
    cooldown: 600,
    damage: 40,
    speed: 260,
    color: '#c0c8d8',
    desc: 'Lanzacohetes',
  },
  grenade: {
    id: 'grenade',
    name: 'La Granada',
    cooldown: 800,
    damage: 50,
    speed: 220,
    color: '#ff9d4a',
    desc: 'Arco y explosión en área',
  },
};

export const WEAPON_ORDER: WeaponType[] = ['normal', 'spread', 'laser', 'flame', 'rocket', 'grenade'];

// ---- Personajes ----
export type CharacterId = 'nayib' | 'tenchis' | 'cocolito' | 'cadejo';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  hp: number;
  speed: number;
  jump: number;
  damageMult: number; // multiplicador de daño
  cooldownMult: number; // multiplicador de cooldown (menor = más rápido)
  projectileScale: number; // tamaño de proyectil
  desc: string;
  catchphrase: string; // frase célebre
  // colores
  coat: string;
  trim: string;
  skin: string;
  hair: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  nayib: {
    id: 'nayib',
    name: 'NAYIB',
    title: 'El Comandante',
    hp: 100,
    speed: 140,
    jump: 420,
    damageMult: 1.0,
    cooldownMult: 0.8,
    projectileScale: 1.0,
    desc: 'El mero mero. Recarga más rápido.',
    catchphrase: '¡Directo al CECOT!',
    coat: '#22304a',
    trim: '#c8d4e8',
    skin: '#e0b890',
    hair: '#141822',
  },
  tenchis: {
    id: 'tenchis',
    name: 'LA TENCHIS CÉLIBER',
    title: 'La Pupusera',
    hp: 80,
    speed: 178,
    jump: 470,
    damageMult: 1.0,
    cooldownMult: 0.85,
    projectileScale: 1.0,
    desc: 'La pupusera del barrio. Consejera y directa.',
    catchphrase: '¡Elaaa mamayita!',
    coat: '#8f1f2a',
    trim: '#2a0d12',
    skin: '#e0b890',
    hair: '#3a0d14',
  },
  cocolito: {
    id: 'cocolito',
    name: 'COCOLITO',
    title: 'El Payaso',
    hp: 145,
    speed: 106,
    jump: 360,
    damageMult: 1.4,
    cooldownMult: 1.0,
    projectileScale: 1.5,
    desc: 'El payaso de fierro. ¡Qué chivo, vos!',
    catchphrase: '¡Qué chivo, va vos!',
    coat: '#e0483a',
    trim: '#ffd27a',
    skin: '#e8c8a8',
    hair: '#ff7a2a',
  },
  cadejo: {
    id: 'cadejo',
    name: 'EL CADEJO BLANCO',
    title: 'El Guardián',
    hp: 120,
    speed: 165,
    jump: 440,
    damageMult: 1.1,
    cooldownMult: 0.85,
    projectileScale: 1.2,
    desc: 'El perro que te guía. Rápido y leal.',
    catchphrase: '¡Grrr... te guío!',
    coat: '#e8e8f0',
    trim: '#b0b0cc',
    skin: '#d8d8e8',
    hair: '#f8f8ff',
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['nayib', 'tenchis', 'cocolito'];

// ---- Enemigos ----
export type EnemyKind =
  | 'runner'
  | 'jumper'
  | 'shooter'
  | 'flyer'
  | 'bat'
  | 'brute'
  | 'turret'
  | 'crawler'
  | 'vehicle'
  | 'mutant';

export const ENEMY_INFO: Record<EnemyKind, { name: string; desc: string }> = {
  runner:   { name: 'El Bicho',        desc: 'Vecino corrompido. Camina y pega.' },
  jumper:   { name: 'El Tacuazín',     desc: 'Zarigüeya endemoniada. Salta.' },
  shooter:  { name: 'El Cuetero',      desc: 'Tirador de la mara. Dispara de lejos.' },
  flyer:    { name: 'El Zope',         desc: 'Zopilote del Yermo. Vuela y pica.' },
  bat:      { name: 'El Murciélago',   desc: 'Rápido y errático. Te persigue.' },
  brute:    { name: 'El Mero Mero',    desc: 'Matón, lento y durísimo.' },
  turret:   { name: 'La Torreta',      desc: 'Cristal que escupe ráfagas.' },
  crawler:  { name: 'La Salamanquesa', desc: 'Se arrastra rápido y bajo.' },
  vehicle:  { name: 'El Camión',       desc: 'Vehículo blindado. Embiste rápido.' },
  mutant:   { name: 'El Mutante',      desc: 'Criatura de laboratorio. Salta y persigue.' },
};

// ---- Paleta (oscuridad + brasa + corrupción) ----
export const PAL = {
  bg: '#06050a',
  bg2: '#0d0a16',
  sky: '#0a0714',
  night: '#151022',
  corruption: '#7a3cff',
  corruption2: '#a06bff',
  ember: '#ff7a2a',
  ember2: '#ffb347',
  bone: '#e8e0d0',
  blood: '#d0283a',
  steel: '#4a5568',
  steelDark: '#2c3340',
  grass: '#2e5a3a',
  grassDark: '#1c3a26',
  stone: '#3a3446',
  wood: '#5a4030',
  gold: '#e8c860',
};
