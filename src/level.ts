// Niveles y mapa de tiles — PENUMBRA.
import { EnemyKind, TILE, Vec2, WeaponType } from './config';
import { TileTheme, TILE_KEYS } from './sprites';

export interface EnemySpawn {
  kind: EnemyKind;
  x: number; // tiles
  y?: number; // tiles; default: sobre el suelo
}

export interface PickupSpawn {
  type: WeaponType | 'speed' | 'shield' | 'life' | 'goldpupusa' | 'bomb';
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
  bossName: string;
  bossX: number; // tiles
  bossTriggerX: number; // world px donde arranca el jefe
  gravity?: number; // 0.4..1, default 1 (gravedad baja para la nave)
  ice?: boolean; // superficies resbaladizas
  conveyors?: { x: number; w: number; dir: 1 | -1 }[]; // x en tiles, dir empuja
  movingPlatforms?: { x: number; y: number; w: number; axis: 'x' | 'y'; range: number; speed: number }[]; // x,y,w en tiles; range en px; speed px/s
  spikes?: { x: number; y: number }[]; // x,y en tiles (piso con pinchos)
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

  // altura de la primera superficie (sólida o plataforma) en una columna desde feetRow hacia abajo
  private columnTop(tx: number, feetRow: number, solid: boolean): number | null {
    for (let ty = feetRow; ty < this.height; ty++) {
      const c = this.tileAt(tx, ty);
      if (solid ? this.isSolidTile(c) : this.isPlatformTile(c)) return ty * TILE;
    }
    return null;
  }

  // detecta si hay plataforma de un solo sentido justo debajo del rect (para aterrizar)
  groundTopY(rect: { x: number; y: number; w: number; h: number }, centerOnly = false): number | null {
    // devuelve la superficie más alta bajo el rect que soporte al jugador cayendo
    const feetY = rect.y + rect.h;
    const feetRow = Math.floor(feetY / TILE);
    if (centerOnly) {
      // exige apoyo bajo ambos pies (centro ± 3px), no solo en 1 punto
      const cx = rect.x + rect.w / 2;
      const cols = Array.from(new Set([Math.floor((cx - 3) / TILE), Math.floor((cx + 3) / TILE)]));
      let top: number | null = null;
      for (const tx of cols) {
        const t = this.columnTop(tx, feetRow, true);
        if (t === null) return null;
        if (top === null || t < top) top = t;
      }
      return top;
    }
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    let result: number | null = null;
    for (let tx = x0; tx <= x1; tx++) {
      const t = this.columnTop(tx, feetRow, true);
      if (t !== null && (result === null || t < result)) result = t;
    }
    return result;
  }

  // superficie de plataforma unidireccional más alta bajo el rect
  platformTopY(rect: { x: number; y: number; w: number; h: number }, centerOnly = false): number | null {
    const feetY = rect.y + rect.h;
    const feetRow = Math.floor(feetY / TILE);
    if (centerOnly) {
      const cx = rect.x + rect.w / 2;
      const cols = Array.from(new Set([Math.floor((cx - 3) / TILE), Math.floor((cx + 3) / TILE)]));
      let top: number | null = null;
      for (const tx of cols) {
        const t = this.columnTop(tx, feetRow, false);
        if (t === null) return null;
        if (top === null || t < top) top = t;
      }
      return top;
    }
    const x0 = Math.floor(rect.x / TILE);
    const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
    let result: number | null = null;
    for (let tx = x0; tx <= x1; tx++) {
      const t = this.columnTop(tx, feetRow, false);
      if (t !== null && (result === null || t < result)) result = t;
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
  bossName: 'EL CADEJO',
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
    { type: 'grenade', x: 50, y: 8 },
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
  bossName: 'LA SIGUANABA',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL3: LevelSpec = {
  id: 3,
  name: 'Las Cavernas del Yermo',
  theme: 'caverns',
  width: 130,
  groundRow: 15,
  pits: [
    [26, 30],
    [50, 54],
    [74, 78],
    [100, 103],
  ],
  platforms: [
    { x: 14, y: 11, w: 4 },
    { x: 38, y: 10, w: 4 },
    { x: 62, y: 9, w: 5 },
    { x: 86, y: 11, w: 4 },
    { x: 108, y: 9, w: 4 },
  ],
  movingPlatforms: [
    { x: 28, y: 8, w: 3, axis: 'y', range: 48, speed: 40 },
    { x: 52, y: 7, w: 3, axis: 'y', range: 56, speed: 50 },
    { x: 76, y: 8, w: 3, axis: 'x', range: 48, speed: 40 },
  ],
  stones: [
    { x: 36, y: 13, w: 2, h: 2 },
    { x: 70, y: 13, w: 2, h: 2 },
    { x: 94, y: 12, w: 3, h: 3 },
  ],
  crystals: [
    { x: 18, y: 14 },
    { x: 42, y: 14 },
    { x: 60, y: 14 },
    { x: 84, y: 14 },
    { x: 98, y: 14 },
    { x: 110, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 34, y: 14 },
    { x: 46, y: 14 },
    { x: 68, y: 14 },
    { x: 88, y: 14 },
    { x: 112, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 58 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 10 },
    { kind: 'jumper', x: 16 },
    { kind: 'shooter', x: 22 },
    { kind: 'bat', x: 34, y: 8 },
    { kind: 'crawler', x: 40 },
    { kind: 'turret', x: 46 },
    { kind: 'flyer', x: 58, y: 7 },
    { kind: 'brute', x: 64 },
    { kind: 'runner', x: 72 },
    { kind: 'shooter', x: 84 },
    { kind: 'flyer', x: 92, y: 8 },
    { kind: 'brute', x: 106 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 20, y: 13 },
    { type: 'laser', x: 44, y: 13 },
    { type: 'life', x: 56, y: 13 },
    { type: 'shield', x: 68, y: 13 },
    { type: 'flame', x: 88, y: 13 },
    { type: 'rocket', x: 108, y: 13 },
    { type: 'goldpupusa', x: 29, y: 6 },
    { type: 'goldpupusa', x: 53, y: 5 },
    { type: 'goldpupusa', x: 77, y: 6 },
  ],
  boss: 'brute',
  bossName: 'EL CIPITÍO',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL4: LevelSpec = {
  id: 4,
  name: 'La Base de la Mara',
  theme: 'military',
  width: 130,
  groundRow: 15,
  pits: [
    [20, 23],
    [44, 47],
    [68, 71],
    [92, 95],
    [110, 112],
  ],
  platforms: [
    { x: 10, y: 11, w: 4 },
    { x: 28, y: 9, w: 5 },
    { x: 38, y: 11, w: 3 },
    { x: 54, y: 8, w: 4 },
    { x: 60, y: 11, w: 4 },
    { x: 80, y: 9, w: 5 },
    { x: 102, y: 10, w: 5 },
  ],
  stones: [
    { x: 32, y: 13, w: 2, h: 2 },
    { x: 74, y: 13, w: 2, h: 2 },
    { x: 100, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 18, y: 14 },
    { x: 36, y: 14 },
    { x: 58, y: 14 },
    { x: 84, y: 14 },
    { x: 106, y: 14 },
  ],
  spikes: [
    { x: 14, y: 14 },
    { x: 15, y: 14 },
    { x: 16, y: 14 },
    { x: 34, y: 14 },
    { x: 35, y: 14 },
    { x: 62, y: 14 },
    { x: 63, y: 14 },
    { x: 64, y: 14 },
    { x: 86, y: 14 },
    { x: 87, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 30, y: 14 },
    { x: 50, y: 14 },
    { x: 66, y: 14 },
    { x: 88, y: 14 },
    { x: 108, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 58 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 8 },
    { kind: 'turret', x: 26 },
    { kind: 'shooter', x: 32 },
    { kind: 'turret', x: 50 },
    { kind: 'jumper', x: 56 },
    { kind: 'bat', x: 66, y: 8 },
    { kind: 'crawler', x: 72 },
    { kind: 'turret', x: 76 },
    { kind: 'flyer', x: 88, y: 7 },
    { kind: 'runner', x: 98 },
    { kind: 'shooter', x: 102 },
    { kind: 'brute', x: 107 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 24, y: 13 },
    { type: 'bomb', x: 80, y: 8 },
    { type: 'laser', x: 48, y: 13 },
    { type: 'life', x: 60, y: 13 },
    { type: 'shield', x: 76, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'rocket', x: 108, y: 13 },
    { type: 'goldpupusa', x: 30, y: 7 },
    { type: 'goldpupusa', x: 55, y: 6 },
    { type: 'goldpupusa', x: 103, y: 8 },
  ],
  boss: 'brute',
  bossName: 'EL JUSTO JUEZ',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL5: LevelSpec = {
  id: 5,
  name: 'El Desierto de Ceniza',
  theme: 'desert',
  width: 130,
  groundRow: 15,
  pits: [
    [18, 22],
    [42, 45],
    [66, 70],
    [90, 93],
    [108, 111],
  ],
  platforms: [
    { x: 12, y: 10, w: 4 },
    { x: 26, y: 8, w: 5 },
    { x: 36, y: 11, w: 3 },
    { x: 50, y: 9, w: 5 },
    { x: 72, y: 8, w: 4 },
    { x: 82, y: 10, w: 5 },
    { x: 100, y: 7, w: 4 },
  ],
  stones: [
    { x: 30, y: 13, w: 2, h: 2 },
    { x: 58, y: 13, w: 3, h: 2 },
    { x: 86, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 16, y: 14 },
    { x: 38, y: 14 },
    { x: 56, y: 14 },
    { x: 76, y: 14 },
    { x: 98, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 24, y: 14 },
    { x: 48, y: 14 },
    { x: 64, y: 14 },
    { x: 80, y: 14 },
    { x: 104, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 60 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 8 },
    { kind: 'vehicle', x: 14 },
    { kind: 'crawler', x: 26 },
    { kind: 'shooter', x: 32 },
    { kind: 'vehicle', x: 48 },
    { kind: 'bat', x: 60, y: 8 },
    { kind: 'jumper', x: 64 },
    { kind: 'turret', x: 74 },
    { kind: 'vehicle', x: 82 },
    { kind: 'flyer', x: 94, y: 7 },
    { kind: 'shooter', x: 100 },
    { kind: 'vehicle', x: 106 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 28, y: 13 },
    { type: 'grenade', x: 34, y: 13 },
    { type: 'laser', x: 52, y: 13 },
    { type: 'life', x: 68, y: 13 },
    { type: 'shield', x: 78, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'rocket', x: 110, y: 13 },
    { type: 'goldpupusa', x: 27, y: 6 },
    { type: 'goldpupusa', x: 73, y: 6 },
    { type: 'goldpupusa', x: 101, y: 5 },
  ],
  boss: 'brute',
  bossName: 'LA CARRETA CHILLONA',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL6: LevelSpec = {
  id: 6,
  name: 'La Sierra Nevada',
  theme: 'snow',
  width: 130,
  groundRow: 15,
  pits: [
    [22, 25],
    [48, 51],
    [74, 77],
    [100, 103],
  ],
  platforms: [
    { x: 14, y: 10, w: 4 },
    { x: 30, y: 8, w: 5 },
    { x: 40, y: 11, w: 3 },
    { x: 56, y: 9, w: 5 },
    { x: 68, y: 8, w: 4 },
    { x: 84, y: 10, w: 5 },
    { x: 106, y: 8, w: 4 },
  ],
  stones: [
    { x: 34, y: 13, w: 2, h: 2 },
    { x: 62, y: 13, w: 3, h: 2 },
    { x: 92, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 18, y: 14 },
    { x: 38, y: 14 },
    { x: 54, y: 14 },
    { x: 72, y: 14 },
    { x: 90, y: 14 },
    { x: 110, y: 14 },
  ],
  ice: true,
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 28, y: 14 },
    { x: 46, y: 14 },
    { x: 66, y: 14 },
    { x: 82, y: 14 },
    { x: 108, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 62 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 10 },
    { kind: 'crawler', x: 16 },
    { kind: 'jumper', x: 28 },
    { kind: 'shooter', x: 36 },
    { kind: 'bat', x: 44, y: 8 },
    { kind: 'jumper', x: 52 },
    { kind: 'brute', x: 60 },
    { kind: 'flyer', x: 70, y: 7 },
    { kind: 'runner', x: 80 },
    { kind: 'shooter', x: 88 },
    { kind: 'flyer', x: 96, y: 8 },
    { kind: 'crawler', x: 107 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 26, y: 13 },
    { type: 'laser', x: 52, y: 13 },
    { type: 'life', x: 64, y: 13 },
    { type: 'shield', x: 76, y: 13 },
    { type: 'flame', x: 88, y: 13 },
    { type: 'rocket', x: 108, y: 13 },
    { type: 'goldpupusa', x: 31, y: 6 },
    { type: 'goldpupusa', x: 69, y: 6 },
    { type: 'goldpupusa', x: 107, y: 6 },
  ],
  boss: 'brute',
  bossName: 'EL DUENDE',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL7: LevelSpec = {
  id: 7,
  name: 'La Fábrica del Yermo',
  theme: 'factory',
  width: 130,
  groundRow: 15,
  pits: [
    [16, 18],
    [36, 39],
    [48, 51],
    [82, 85],
    [104, 107],
  ],
  platforms: [
    { x: 12, y: 10, w: 4 },
    { x: 30, y: 8, w: 5 },
    { x: 36, y: 11, w: 3 },
    { x: 50, y: 9, w: 4 },
    { x: 68, y: 9, w: 5 },
    { x: 90, y: 8, w: 4 },
    { x: 100, y: 11, w: 4 },
  ],
  stones: [
    { x: 34, y: 13, w: 2, h: 2 },
    { x: 60, y: 13, w: 3, h: 2 },
    { x: 94, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 14, y: 14 },
    { x: 32, y: 14 },
    { x: 56, y: 14 },
    { x: 76, y: 14 },
    { x: 98, y: 14 },
    { x: 110, y: 14 },
  ],
  conveyors: [
    { x: 20, w: 8, dir: 1 },
    { x: 60, w: 8, dir: -1 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 22, y: 14 },
    { x: 44, y: 14 },
    { x: 62, y: 14 },
    { x: 78, y: 14 },
    { x: 112, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 58 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 8 },
    { kind: 'crawler', x: 14 },
    { kind: 'shooter', x: 30 },
    { kind: 'turret', x: 42 },
    { kind: 'jumper', x: 54 },
    { kind: 'bat', x: 62, y: 8 },
    { kind: 'brute', x: 70 },
    { kind: 'flyer', x: 78, y: 7 },
    { kind: 'runner', x: 88 },
    { kind: 'shooter', x: 96 },
    { kind: 'jumper', x: 102 },
    { kind: 'crawler', x: 110 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 28, y: 13 },
    { type: 'grenade', x: 68, y: 8 },
    { type: 'laser', x: 52, y: 13 },
    { type: 'life', x: 66, y: 13 },
    { type: 'shield', x: 76, y: 13 },
    { type: 'flame', x: 88, y: 13 },
    { type: 'rocket', x: 110, y: 13 },
    { type: 'goldpupusa', x: 31, y: 6 },
    { type: 'goldpupusa', x: 69, y: 7 },
    { type: 'goldpupusa', x: 101, y: 9 },
  ],
  boss: 'brute',
  bossName: 'EL SOMBRERÓN',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL8: LevelSpec = {
  id: 8,
  name: 'El Laboratorio del Sol Negro',
  theme: 'lab',
  width: 130,
  groundRow: 15,
  pits: [
    [20, 23],
    [44, 47],
    [68, 71],
    [92, 95],
    [110, 112],
  ],
  platforms: [
    { x: 10, y: 10, w: 4 },
    { x: 26, y: 8, w: 5 },
    { x: 36, y: 11, w: 3 },
    { x: 52, y: 9, w: 5 },
    { x: 62, y: 11, w: 3 },
    { x: 78, y: 8, w: 4 },
    { x: 86, y: 10, w: 5 },
    { x: 102, y: 8, w: 4 },
  ],
  stones: [
    { x: 30, y: 13, w: 2, h: 2 },
    { x: 58, y: 13, w: 3, h: 2 },
    { x: 88, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 16, y: 14 },
    { x: 40, y: 14 },
    { x: 56, y: 14 },
    { x: 74, y: 14 },
    { x: 100, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 24, y: 14 },
    { x: 48, y: 14 },
    { x: 66, y: 14 },
    { x: 84, y: 14 },
    { x: 108, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 58 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 8 },
    { kind: 'mutant', x: 14 },
    { kind: 'mutant', x: 30 },
    { kind: 'shooter', x: 38 },
    { kind: 'bat', x: 44, y: 8 },
    { kind: 'mutant', x: 54 },
    { kind: 'turret', x: 60 },
    { kind: 'mutant', x: 76 },
    { kind: 'brute', x: 84 },
    { kind: 'mutant', x: 98 },
    { kind: 'shooter', x: 104 },
    { kind: 'crawler', x: 108 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 28, y: 13 },
    { type: 'bomb', x: 52, y: 8 },
    { type: 'laser', x: 50, y: 13 },
    { type: 'life', x: 64, y: 13 },
    { type: 'shield', x: 78, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'rocket', x: 108, y: 13 },
    { type: 'goldpupusa', x: 27, y: 6 },
    { type: 'goldpupusa', x: 79, y: 6 },
    { type: 'goldpupusa', x: 103, y: 6 },
  ],
  boss: 'brute',
  bossName: 'EL MONSTRUO DEL YERMO',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL9: LevelSpec = {
  id: 9,
  name: 'La Nave de la Siguanaba',
  theme: 'spaceship',
  width: 130,
  groundRow: 15,
  pits: [
    [24, 27],
    [50, 53],
    [76, 79],
    [102, 105],
  ],
  platforms: [
    { x: 14, y: 10, w: 4 },
    { x: 32, y: 8, w: 5 },
    { x: 42, y: 11, w: 3 },
    { x: 58, y: 9, w: 5 },
    { x: 68, y: 8, w: 4 },
    { x: 86, y: 10, w: 5 },
    { x: 108, y: 8, w: 4 },
  ],
  stones: [
    { x: 36, y: 13, w: 2, h: 2 },
    { x: 64, y: 13, w: 3, h: 2 },
    { x: 94, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 18, y: 14 },
    { x: 40, y: 14 },
    { x: 56, y: 14 },
    { x: 72, y: 14 },
    { x: 90, y: 14 },
    { x: 112, y: 14 },
  ],
  gravity: 0.55,
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 22, y: 14 },
    { x: 46, y: 14 },
    { x: 66, y: 14 },
    { x: 82, y: 14 },
    { x: 108, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 60 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 10 },
    { kind: 'flyer', x: 18, y: 8 },
    { kind: 'shooter', x: 30 },
    { kind: 'bat', x: 38, y: 7 },
    { kind: 'jumper', x: 44 },
    { kind: 'flyer', x: 54, y: 8 },
    { kind: 'turret', x: 60 },
    { kind: 'bat', x: 70, y: 7 },
    { kind: 'brute', x: 82 },
    { kind: 'flyer', x: 88, y: 8 },
    { kind: 'shooter', x: 96 },
    { kind: 'crawler', x: 110 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 28, y: 13 },
    { type: 'laser', x: 52, y: 13 },
    { type: 'life', x: 64, y: 13 },
    { type: 'shield', x: 76, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'grenade', x: 96, y: 13 },
    { type: 'rocket', x: 110, y: 13 },
    { type: 'goldpupusa', x: 33, y: 6 },
    { type: 'goldpupusa', x: 69, y: 6 },
    { type: 'goldpupusa', x: 109, y: 6 },
  ],
  boss: 'brute',
  bossName: 'EL VIGÍA CELESTE',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVEL10: LevelSpec = {
  id: 10,
  name: 'La Fortaleza del Sol Negro',
  theme: 'fortress',
  width: 130,
  groundRow: 15,
  pits: [
    [20, 22],
    [40, 43],
    [64, 67],
    [88, 91],
    [110, 113],
  ],
  platforms: [
    { x: 12, y: 10, w: 4 },
    { x: 26, y: 8, w: 5 },
    { x: 34, y: 11, w: 3 },
    { x: 50, y: 9, w: 5 },
    { x: 58, y: 11, w: 3 },
    { x: 74, y: 8, w: 4 },
    { x: 82, y: 10, w: 5 },
    { x: 98, y: 7, w: 4 },
  ],
  stones: [
    { x: 30, y: 13, w: 2, h: 2 },
    { x: 54, y: 13, w: 3, h: 2 },
    { x: 84, y: 12, w: 2, h: 3 },
  ],
  crystals: [
    { x: 16, y: 14 },
    { x: 38, y: 14 },
    { x: 48, y: 14 },
    { x: 72, y: 14 },
    { x: 96, y: 14 },
    { x: 108, y: 14 },
  ],
  tombs: [],
  rubble: [
    { x: 6, y: 14 },
    { x: 24, y: 14 },
    { x: 46, y: 14 },
    { x: 62, y: 14 },
    { x: 80, y: 14 },
    { x: 106, y: 14 },
  ],
  spawn: { x: 2 * TILE, y: 12 * TILE },
  checkpoints: [{ x: 58 * TILE, y: 12 * TILE }],
  enemies: [
    { kind: 'runner', x: 8 },
    { kind: 'brute', x: 14 },
    { kind: 'shooter', x: 32 },
    { kind: 'jumper', x: 36 },
    { kind: 'bat', x: 42, y: 8 },
    { kind: 'brute', x: 56 },
    { kind: 'turret', x: 60 },
    { kind: 'flyer', x: 72, y: 7 },
    { kind: 'brute', x: 78 },
    { kind: 'shooter', x: 92 },
    { kind: 'turret', x: 100 },
    { kind: 'brute', x: 107 },
  ],
  pickups: [
    { type: 'spread', x: 12, y: 13 },
    { type: 'speed', x: 28, y: 13 },
    { type: 'bomb', x: 82, y: 9 },
    { type: 'laser', x: 52, y: 13 },
    { type: 'life', x: 66, y: 13 },
    { type: 'shield', x: 76, y: 13 },
    { type: 'flame', x: 90, y: 13 },
    { type: 'rocket', x: 108, y: 13 },
    { type: 'goldpupusa', x: 27, y: 6 },
    { type: 'goldpupusa', x: 75, y: 6 },
    { type: 'goldpupusa', x: 99, y: 5 },
  ],
  boss: 'brute',
  bossName: 'EL CADEJO NEGRO',
  bossX: 122,
  bossTriggerX: 116 * TILE,
};

export const LEVELS: LevelSpec[] = [
  LEVEL1,
  LEVEL2,
  LEVEL3,
  LEVEL4,
  LEVEL5,
  LEVEL6,
  LEVEL7,
  LEVEL8,
  LEVEL9,
  LEVEL10,
];
