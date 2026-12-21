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
export type WeaponType = 'normal' | 'spread' | 'laser' | 'flame' | 'rocket';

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
    name: 'Fuego de Reliquia',
    cooldown: 160,
    damage: 12,
    speed: 420,
    color: '#ffd27a',
    desc: 'Disparo convencional',
  },
  spread: {
    id: 'spread',
    name: 'Esparcidor',
    cooldown: 260,
    damage: 9,
    speed: 360,
    color: '#ff9d4a',
    desc: 'Disparo múltiple',
  },
  laser: {
    id: 'laser',
    name: 'Lanza de Lumen',
    cooldown: 120,
    damage: 18,
    speed: 720,
    color: '#7af0ff',
    desc: 'Haz perforante',
  },
  flame: {
    id: 'flame',
    name: 'Aliento de Dragón',
    cooldown: 60,
    damage: 6,
    speed: 200,
    color: '#ff5a2a',
    desc: 'Lanzallamas',
  },
  rocket: {
    id: 'rocket',
    name: 'Juicio de Roca',
    cooldown: 600,
    damage: 40,
    speed: 260,
    color: '#c0c8d8',
    desc: 'Lanzacohetes',
  },
};

export const WEAPON_ORDER: WeaponType[] = ['normal', 'spread', 'laser', 'flame', 'rocket'];

// ---- Personajes ----
export type CharacterId = 'corvo' | 'sable' | 'thorn';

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
  // colores
  coat: string;
  trim: string;
  skin: string;
  hair: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  corvo: {
    id: 'corvo',
    name: 'CORVO',
    title: 'El Exorcista',
    hp: 100,
    speed: 140,
    jump: 420,
    damageMult: 1.0,
    cooldownMult: 0.8,
    projectileScale: 1.0,
    desc: 'Equilibrado. Recarga más rápido.',
    coat: '#2a3a5c',
    trim: '#c8d4e8',
    skin: '#e0b890',
    hair: '#141822',
  },
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'La Berserker',
    hp: 80,
    speed: 178,
    jump: 470,
    damageMult: 1.0,
    cooldownMult: 0.85,
    projectileScale: 1.0,
    desc: 'Veloz y ágil. Salta alto, resiste menos.',
    coat: '#8f1f2a',
    trim: '#2a0d12',
    skin: '#e0b890',
    hair: '#3a0d14',
  },
  thorn: {
    id: 'thorn',
    name: 'THORN',
    title: 'El Coloso',
    hp: 145,
    speed: 106,
    jump: 360,
    damageMult: 1.4,
    cooldownMult: 1.0,
    projectileScale: 1.5,
    desc: 'Lento pero tanque. Golpea más fuerte.',
    coat: '#3f522a',
    trim: '#9aa06a',
    skin: '#c89670',
    hair: '#1c2414',
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['corvo', 'sable', 'thorn'];

// ---- Enemigos ----
export type EnemyKind =
  | 'runner'
  | 'jumper'
  | 'shooter'
  | 'flyer'
  | 'bat'
  | 'brute'
  | 'turret'
  | 'crawler';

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
