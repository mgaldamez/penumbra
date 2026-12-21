// Niveles y mapa de tiles — PENUMBRA.
import { EnemyKind, TILE, Vec2, WeaponType } from './config';
import { TileTheme, TILE_KEYS } from './sprites';

export interface EnemySpawn {
  kind: EnemyKind;
  x: number; // tiles
  y?: number; // tiles; default: sobre el suelo
}

export interface PickupSpawn {
  type: WeaponType | 'speed' | 'shield' | 'life' | 'goldpupusa';
  x: number; // tiles
  y: number; // tiles
}

export interface LevelSpec {
  id: number;
  name: string;
  theme: TileTheme;
  width: number; // tiles
  groundRow: number; // fila superior del suelo
  pits: [number, number][]; // [inicio, fin] inclusive, huecos en el suelo
  platforms: { x: number; y: number; w: number }[];
  stones: { x: number; y: number; w: number; h: number }[];
  crystals: { x: number; y: number }[];
  tombs: { x: number; y: number }[];
  rubble: { x: number; y: number }[];
  spawn: Vec2; // world px
  checkpoints: Vec2[]; // world px
  enemies: EnemySpawn[];
  pickups: PickupSpawn[];
  boss: EnemyKind; // tipo de jefe (se instancia aparte)
  bossX: number; // tiles
  bossTriggerX: number; // world px donde arranca el jefe
}

const H = 17; // filas visibles

function emptyGrid(w: number): string[] {
  return Array.from({ length: H }, () => TILE_KEYS.empty.repeat(w));
}

function setChar(row: string, i: number, c: string): string {
  return row.substring(0, i) + c + row.substring(i + 1);
}

function buildGrid(s: LevelSpec): string[] {
  const grid = emptyGrid(s.width);
  const gTop = s.groundRow;
  const gBot = Math.min(H - 1, gTop + 1);
  // suelo con huecos
  const isPit = (x: number) => s.pits.some(([a, b]) => x >= a && x <= b);
  for (let x = 0; x < s.width; x++) {
    if (!isPit(x)) {
      for (let y = gTop; y <= gBot; y++) {
        if (y < H) grid[y] = setChar(grid[y], x, TILE_KEYS.ground);
      }
    }
  }
  // decoración de fondo
  for (const t of s.tombs) {
    if (t.y < H) grid[t.y] = setChar(grid[t.y], t.x, TILE_KEYS.tomb);
  }
  for (const r of s.rubble) {
    if (r.y < H) grid[r.y] = setChar(grid[r.y], r.x, TILE_KEYS.rubble);
  }
  // cristales (sólidos)
  for (const c of s.crystals) {
    if (c.y < H) grid[c.y] = setChar(grid[c.y], c.x, TILE_KEYS.crystal);
  }
  // bloques de piedra sólidos
  for (const st of s.stones) {
    for (let y = st.y; y < st.y + st.h; y++) {
      for (let x = st.x; x < st.x + st.w; x++) {
        if (y < H && x < s.width) grid[y] = setChar(grid[y], x, TILE_KEYS.stone);
      }
    }
  }
  // plataformas de un solo sentido
  for (const p of s.platforms) {
    for (let x = p.x; x < p.x + p.w; x++) {
      if (p.y < H && x < s.width) grid[p.y] = setChar(grid[p.y], x, TILE_KEYS.platform);
    }
  }
  return grid;
}

export class Level {
  readonly spec: LevelSpec;
  readonly grid: string[];
  readonly width: number;
  readonly height: number;
  readonly pixelWidth: number;

  constructor(spec: LevelSpec) {
    this.spec = spec;
    this.grid = buildGrid(spec);
    this.width = spec.width;
    this.height = H;
    this.pixelWidth = spec.width * TILE;
  }

  tileAt(tx: number, ty: number): string {
    if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return TILE_KEYS.empty;
    return this.grid[ty][tx];
  }

  isSolidTile(c: string): boolean {
    return c === TILE_KEYS.ground || c === TILE_KEYS.stone || c === TILE_KEYS.crystal;
  }

  isPlatformTile(c: string): boolean {
    return c === TILE_KEYS.platform;
  }

  isSolidAt(tx: number, ty: number): boolean {
    return this.isSolidTile(this.tileAt(tx, ty));
  }

  // colisión AABB contra tiles sólidos (en px)
  hitsSolid(rect: { x: number; y: number; w: number; h: number }): boolean {
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    const y0 = Math.floor(rect.y / TILE);
    const y1 = Math.floor((rect.y + rect.h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isSolidAt(tx, ty)) return true;
      }
    }
    return false;
  }

  // detecta si hay plataforma de un solo sentido justo debajo del rect (para aterrizar)
  groundTopY(rect: { x: number; y: number; w: number; h: number }): number | null {
    // devuelve la superficie más alta bajo el rect que soporte al jugador cayendo
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    let result: number | null = null;
    const feetY = rect.y + rect.h;
    const feetRow = Math.floor(feetY / TILE);
    for (let ty = feetRow; ty < this.height; ty++) {
      const top = ty * TILE;
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isSolidAt(tx, ty)) {
          if (result === null || top < result) result = top;
        }
      }
    }
    return result;
  }

  // superficie de plataforma unidireccional más alta bajo el rect
  platformTopY(rect: { x: number; y: number; w: number; h: number }): number | null {
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    let result: number | null = null;
    const feetY = rect.y + rect.h;
    const feetRow = Math.floor(feetY / TILE);
    for (let ty = feetRow; ty < this.height; ty++) {
      const top = ty * TILE;
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isPlatformTile(this.tileAt(tx, ty))) {
          if (result === null || top < result) result = top;
        }
      }
    }
    return result;
  }

  // borde inferior del tile sólido más cercano sobre el rect (para techos)
  ceilingBottomY(rect: { x: number; y: number; w: number; h: number }): number | null {
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    let result: number | null = null;
    const headRow = Math.floor(rect.y / TILE);
    for (let ty = headRow; ty >= 0; ty--) {
      const bottom = (ty + 1) * TILE;
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isSolidAt(tx, ty)) {
          if (result === null || bottom > result) result = bottom;
        }
      }
    }
    return result;
  }
}

// ---------------------------------------------------------------------------
// Definición de niveles
// ---------------------------------------------------------------------------

export const LEVEL1: LevelSpec = {
  id: 1,
  name: 'El Panteón de la Mara',
  theme: 'cemetery',
  width: 130,
  groundRow: 15,
  pits: [
    [22, 25],
    [48, 50],
    [78, 81],
    [105, 108],
  ],
  platforms: [
    { x: 14, y: 11, w: 4 },
    { x: 30, y: 9, w: 5 },
    { x: 40, y: 11, w: 4 },
    { x: 56, y: 10, w: 5 },
    { x: 68, y: 8, w: 4 },
    { x: 88, y: 10, w: 5 },
    { x: 96, y: 7, w: 4 },
  ],
  stones: [
    { x: 34, y: 13, w: 2, h: 2 },
    { x: 72, y: 13, w: 3, h: 2 },
    { x: 100, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 20, y: 14 },
    { x: 26, y: 14 },
    { x: 38, y: 14 },
    { x: 62, y: 14 },
    { x: 84, y: 14 },
    { x: 92, y: 14 },
  ],
  tombs: [
    { x: 4, y: 14 },
    { x: 9, y: 14 },
    { x: 17, y: 14 },
    { x: 44, y: 14 },
    { x: 55, y: 14 },
    { x: 76, y: 14 },
    { x: 103, y: 14 },
  ],
  rubble: [
    { x: 6, y: 14 },
    { x: 33, y: 14 },
    { x: 61, y: 14 },
    { x: 87, y: 14 },
    { x: 112, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 64 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 12 },
    { kind: 'runner', x: 18 },
    { kind: 'shooter', x: 28 },
    { kind: 'flyer', x: 36, y: 8 },
    { kind: 'jumper', x: 44 },
    { kind: 'turret', x: 53 },
    { kind: 'bat', x: 60, y: 9 },
    { kind: 'brute', x: 70 },
    { kind: 'crawler', x: 86 },
    { kind: 'flyer', x: 94, y: 7 },
    { kind: 'shooter', x: 104 },
    { kind: 'runner', x: 112 },
  ],
  pickups: [
    { type: 'spread', x: 24, y: 13 },
    { type: 'life', x: 50, y: 13 },
    { type: 'laser', x: 58, y: 13 },
    { type: 'shield', x: 66, y: 13 },
    { type: 'speed', x: 42, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'rocket', x: 110, y: 13 },
    { type: 'goldpupusa', x: 31, y: 7 },
    { type: 'goldpupusa', x: 69, y: 6 },
    { type: 'goldpupusa', x: 97, y: 5 },
  ],
  boss: 'brute', // jefe del cementerio (variante gigante)
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL2: LevelSpec = {
  id: 2,
  name: 'La Colonia en Ruinas',
  theme: 'city',
  width: 130,
  groundRow: 15,
  pits: [
    [18, 20],
    [40, 42],
    [64, 67],
    [90, 93],
    [112, 114],
  ],
  platforms: [
    { x: 12, y: 10, w: 4 },
    { x: 26, y: 8, w: 5 },
    { x: 34, y: 11, w: 3 },
    { x: 50, y: 9, w: 5 },
    { x: 72, y: 8, w: 4 },
    { x: 82, y: 10, w: 5 },
    { x: 98, y: 7, w: 4 },
  ],
  stones: [
    { x: 30, y: 13, w: 2, h: 2 },
    { x: 58, y: 13, w: 3, h: 2 },
    { x: 86, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 16, y: 14 },
    { x: 44, y: 14 },
    { x: 55, y: 14 },
    { x: 70, y: 14 },
    { x: 96, y: 14 },
    { x: 108, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 5, y: 14 },
    { x: 22, y: 14 },
    { x: 47, y: 14 },
    { x: 61, y: 14 },
    { x: 78, y: 14 },
    { x: 101, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 60 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 10 },
    { kind: 'crawler', x: 24 },
    { kind: 'shooter', x: 32 },
    { kind: 'bat', x: 46, y: 8 },
    { kind: 'turret', x: 52 },
    { kind: 'jumper', x: 60 },
    { kind: 'flyer', x: 74, y: 7 },
    { kind: 'brute', x: 84 },
    { kind: 'shooter', x: 100 },
    { kind: 'runner', x: 106 },
  ],
  pickups: [
    { type: 'spread', x: 14, y: 13 },
    { type: 'speed', x: 36, y: 13 },
    { type: 'laser', x: 54, y: 13 },
    { type: 'life', x: 68, y: 13 },
    { type: 'flame', x: 88, y: 13 },
    { type: 'rocket', x: 102, y: 13 },
    { type: 'goldpupusa', x: 27, y: 6 },
    { type: 'goldpupusa', x: 73, y: 6 },
    { type: 'goldpupusa', x: 99, y: 5 },
  ],
  boss: 'brute',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVELS: LevelSpec[] = [LEVEL1, LEVEL2];
