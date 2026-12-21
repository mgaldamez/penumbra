// Sprites procedurales (pixel art 16-bit) — PENUMBRA.
import { CharacterDef, EnemyKind, PAL, TILE, WeaponType } from './config';

type Ctx = CanvasRenderingContext2D;

function make(w: number, h: number, draw: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  return c;
}

function px(g: Ctx, x: number, y: number, c: string, s = 1): void {
  g.fillStyle = c;
  g.fillRect(x, y, s, s);
}

function rect(g: Ctx, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

// ---------------------------------------------------------------------------
// Tiles
// ---------------------------------------------------------------------------

export type TileTheme = 'cemetery' | 'city';

export const TILE_KEYS = {
  empty: '.',
  ground: 'G', // suelo sólido con borde superior temático
  stone: 'S', // bloque sólido
  platform: 'P', // plataforma de un solo sentido
  crystal: 'C', // cristal de corrupción (sólido decorativo)
  tomb: 'T', // lápida (decoración de fondo)
  rubble: 'R', // escombros (decoración)
};

function drawGroundTop(g: Ctx, theme: TileTheme): void {
  if (theme === 'cemetery') {
    rect(g, 0, 0, TILE, 3, PAL.grass); // césped
    rect(g, 0, 3, TILE, 2, PAL.grassDark);
    rect(g, 0, 5, TILE, TILE - 5, '#2a2018'); // tierra oscura
    // motas
    px(g, 3, 8, '#3a2c20'); px(g, 10, 11, '#3a2c20'); px(g, 6, 13, '#1e1610');
  } else {
    rect(g, 0, 0, TILE, 3, '#4a4a55'); // concreto
    rect(g, 0, 3, TILE, 2, '#3a3a45');
    rect(g, 0, 5, TILE, TILE - 5, '#23232c');
    px(g, 2, 9, '#2e2e38'); px(g, 11, 12, '#2e2e38'); px(g, 7, 6, '#55555f');
  }
}

function buildTile(theme: TileTheme, key: string): HTMLCanvasElement {
  return make(TILE, TILE, (g) => {
    switch (key) {
      case TILE_KEYS.ground:
        drawGroundTop(g, theme);
        break;
      case TILE_KEYS.stone:
        rect(g, 0, 0, TILE, TILE, PAL.stone);
        rect(g, 0, 0, TILE, 2, '#4a4458');
        rect(g, 0, TILE - 1, TILE, 1, '#262030');
        px(g, 2, 5, '#4a4458'); px(g, 9, 9, '#262030'); px(g, 12, 4, '#332c40');
        break;
      case TILE_KEYS.platform:
        // plataforma flotante de un solo sentido
        rect(g, 0, 3, TILE, 5, theme === 'cemetery' ? PAL.wood : '#4a4a55');
        rect(g, 0, 3, TILE, 1, theme === 'cemetery' ? '#7a5840' : '#5c5c68');
        rect(g, 0, 7, TILE, 1, theme === 'cemetery' ? '#3a2a1c' : '#2a2a33');
        px(g, 4, 5, theme === 'cemetery' ? '#5a4030' : '#55555f');
        px(g, 11, 5, theme === 'cemetery' ? '#5a4030' : '#55555f');
        break;
      case TILE_KEYS.crystal:
        // cristal de corrupción (obstáculo puntiagudo)
        rect(g, 0, 0, TILE, TILE, 'rgba(0,0,0,0)');
        px(g, 7, 2, PAL.corruption2);
        px(g, 6, 3, PAL.corruption2); px(g, 8, 3, PAL.corruption2);
        rect(g, 6, 4, 4, 9, PAL.corruption);
        px(g, 7, 13, PAL.corruption);
        px(g, 5, 5, PAL.corruption2); px(g, 10, 5, PAL.corruption2);
        px(g, 6, 8, PAL.corruption2); px(g, 9, 8, PAL.corruption2);
        break;
      case TILE_KEYS.tomb:
        rect(g, 0, 0, TILE, TILE, 'rgba(0,0,0,0)');
        rect(g, 5, 3, 6, 10, '#3a3a46');
        rect(g, 4, 2, 8, 3, '#4a4a58');
        rect(g, 4, 2, 8, 1, '#5c5c6c');
        px(g, 6, 6, '#2a2a34'); px(g, 9, 6, '#2a2a34');
        break;
      case TILE_KEYS.rubble:
        rect(g, 0, 0, TILE, TILE, 'rgba(0,0,0,0)');
        px(g, 4, 11, '#3a3a46'); px(g, 5, 10, '#4a4a58'); px(g, 6, 11, '#2a2a34');
        px(g, 9, 12, '#3a3a46'); px(g, 10, 11, '#4a4a58');
        px(g, 3, 12, '#2a2a34'); px(g, 11, 13, '#3a3a46');
        break;
      default:
        rect(g, 0, 0, TILE, TILE, 'rgba(0,0,0,0)');
    }
  });
}

export function buildTileSet(theme: TileTheme): Record<string, HTMLCanvasElement> {
  const out: Record<string, HTMLCanvasElement> = {};
  for (const k of Object.values(TILE_KEYS)) {
    out[k] = buildTile(theme, k);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Jugador (16x24 px)
// ---------------------------------------------------------------------------

export type PlayerAnim = 'idle' | 'run' | 'jump' | 'crouch' | 'death' | 'hurt';

export interface PlayerSprites {
  idle: HTMLCanvasElement;
  run: HTMLCanvasElement[]; // 2 frames
  jump: HTMLCanvasElement;
  crouch: HTMLCanvasElement;
  death: HTMLCanvasElement;
  hurt: HTMLCanvasElement;
  w: number;
  h: number;
}

function drawCadejoDog(g: Ctx, anim: PlayerAnim, frame: number): void {
  const W = 16;
  const H = 24;
  g.clearRect(0, 0, W, H);

  const coat = '#e8e8f0';
  const shade = '#b0b0cc';
  const skin = '#d8d8e8';
  const amber = '#ffb347';
  const dark = '#14141a';

  if (anim === 'death') {
    // lying on the ground with X eyes
    rect(g, 1, 16, 13, 4, coat);
    rect(g, 1, 19, 13, 1, shade);
    rect(g, 10, 14, 5, 5, coat);
    px(g, 11, 16, dark); px(g, 12, 17, dark);
    px(g, 11, 17, dark); px(g, 12, 16, dark);
    px(g, 13, 15, coat); px(g, 14, 14, coat);
    rect(g, 3, 20, 2, 2, coat);
    rect(g, 10, 20, 2, 2, coat);
    px(g, 0, 17, shade);
    return;
  }

  if (anim === 'crouch') {
    // lower body, short tucked legs
    rect(g, 0, 12, 2, 2, coat);
    px(g, 0, 11, shade);
    rect(g, 2, 13, 12, 6, coat);
    rect(g, 2, 18, 12, 1, shade);
    rect(g, 11, 10, 4, 5, coat);
    px(g, 10, 8, coat); px(g, 11, 9, coat);
    px(g, 13, 8, coat); px(g, 14, 9, coat);
    rect(g, 14, 12, 2, 2, skin);
    px(g, 13, 12, amber);
    px(g, 15, 12, dark);
    px(g, 15, 13, dark);
    rect(g, 3, 19, 2, 3, coat);
    rect(g, 6, 19, 2, 3, coat);
    rect(g, 10, 19, 2, 3, coat);
    rect(g, 13, 19, 2, 3, coat);
    rect(g, 3, 21, 2, 1, shade);
    rect(g, 6, 21, 2, 1, shade);
    rect(g, 10, 21, 2, 1, shade);
    rect(g, 13, 21, 2, 1, shade);
    return;
  }

  const bodyY = 10;
  const legTop = 17;

  // tail
  rect(g, 0, bodyY - 2, 2, 2, coat);
  px(g, 0, bodyY - 1, shade);

  // body
  rect(g, 2, bodyY, 12, 7, coat);
  rect(g, 2, bodyY + 5, 12, 2, shade);
  rect(g, 3, bodyY, 10, 1, skin);

  // head (facing right) with pointed ears
  const headY = bodyY - 4;
  rect(g, 11, headY, 4, 5, coat);
  px(g, 10, headY - 2, coat); px(g, 11, headY - 1, coat);
  px(g, 13, headY - 2, coat); px(g, 14, headY - 1, coat);
  rect(g, 14, headY + 2, 2, 2, skin);
  px(g, 15, headY + 2, dark);
  px(g, 13, headY + 2, amber);
  px(g, 15, headY + 3, dark);

  if (anim === 'hurt') {
    // white flash
    rect(g, 3, bodyY + 1, 10, 3, '#ffffff');
    rect(g, 11, headY, 4, 2, '#ffffff');
  }

  if (anim === 'jump') {
    // legs tucked under the body
    rect(g, 3, legTop, 2, 2, coat);
    rect(g, 6, legTop, 2, 2, coat);
    rect(g, 10, legTop, 2, 2, coat);
    rect(g, 13, legTop, 2, 2, coat);
    px(g, 3, legTop + 2, shade);
    px(g, 13, legTop + 2, shade);
    return;
  }

  if (anim === 'run') {
    // alternate leg pairs per frame
    if (frame === 0) {
      rect(g, 3, legTop - 1, 2, 6, coat);
      rect(g, 6, legTop, 2, 5, coat);
      rect(g, 9, legTop - 1, 2, 4, coat);
      rect(g, 12, legTop, 2, 5, coat);
      rect(g, 3, 21, 2, 1, shade);
      rect(g, 6, 21, 2, 1, shade);
      rect(g, 9, 19, 2, 1, shade);
      rect(g, 12, 21, 2, 1, shade);
    } else {
      rect(g, 3, legTop, 2, 5, coat);
      rect(g, 6, legTop - 1, 2, 6, coat);
      rect(g, 9, legTop, 2, 5, coat);
      rect(g, 12, legTop - 1, 2, 4, coat);
      rect(g, 3, 21, 2, 1, shade);
      rect(g, 6, 21, 2, 1, shade);
      rect(g, 9, 21, 2, 1, shade);
      rect(g, 12, 19, 2, 1, shade);
    }
    return;
  }

  // idle: four planted legs
  rect(g, 3, legTop, 2, 5, coat);
  rect(g, 6, legTop, 2, 5, coat);
  rect(g, 10, legTop, 2, 5, coat);
  rect(g, 13, legTop, 2, 5, coat);
  rect(g, 3, 21, 2, 1, shade);
  rect(g, 6, 21, 2, 1, shade);
  rect(g, 10, 21, 2, 1, shade);
  rect(g, 13, 21, 2, 1, shade);
}

function drawPlayerBody(g: Ctx, ch: CharacterDef, anim: PlayerAnim, frame: number): void {
  if (ch.id === 'cadejo') {
    drawCadejoDog(g, anim, frame);
    return;
  }

  const { coat, trim, skin, hair } = ch;
  const W = 16;
  const H = 24;
  g.clearRect(0, 0, W, H);

  const crouched = anim === 'crouch';
  const headY = crouched ? 2 : 0;
  const bodyTop = crouched ? 6 : 6;
  const legTop = crouched ? 10 : 16;
  const isNayib = ch.id === 'nayib';
  const isTenchis = ch.id === 'tenchis';
  const isCocolito = ch.id === 'cocolito';

  const headX = isCocolito ? 4 : 5;
  const headW = isCocolito ? 8 : 6;
  const torsoX = isCocolito ? 3 : 4;
  const torsoW = isCocolito ? 10 : 8;
  const shoulderW = isCocolito ? 3 : 2;
  const shoulderLX = isCocolito ? 1 : 3;
  const shoulderRX = isCocolito ? 12 : 11;

  // head
  rect(g, headX, headY, headW, 5, skin);
  // hair
  if (isCocolito) {
    rect(g, 3, headY, 10, 2, hair);
    rect(g, 3, headY + 1, 1, 2, hair);
    rect(g, 12, headY + 1, 1, 2, hair);
  } else {
    rect(g, 4, headY, 8, 2, hair);
    rect(g, 4, headY + 1, 1, 2, hair);
    rect(g, 11, headY + 1, 1, 2, hair);
  }
  // long hair trailing behind LA TENCHIS CELIBER
  if (isTenchis) {
    rect(g, 3, headY + 1, 2, 8, hair);
    rect(g, 2, headY + 5, 1, 4, hair);
    rect(g, 4, headY + 6, 2, 3, hair);
  }

  // face: eyes / glasses / mouth
  if (anim === 'death') {
    px(g, 8, headY + 1, '#14141a'); px(g, 9, headY + 2, '#14141a');
    px(g, 8, headY + 2, '#14141a'); px(g, 9, headY + 1, '#14141a');
  } else if (isNayib) {
    // dark sunglasses over the eyes
    rect(g, 5, headY + 2, 6, 1, '#11131a');
    px(g, 6, headY + 2, '#3a4a68');
  } else if (isCocolito) {
    px(g, 7, headY + 2, '#14141a');
    px(g, 10, headY + 2, '#14141a');
  } else {
    px(g, 8, headY + 2, '#14141a');
    px(g, 9, headY + 2, '#14141a');
  }
  // clown nose for COCOLITO
  if (isCocolito) {
    px(g, 8, headY + 3, '#e0405a');
    px(g, 9, headY + 3, '#e0405a');
  }
  px(g, 8, headY + 4, '#14141a');

  if (anim === 'death') {
    // fallen body
    rect(g, 3, 10, 12, 6, coat);
    rect(g, 3, 10, 12, 1, trim);
    rect(g, 4, 16, 4, 4, coat);
    rect(g, 8, 17, 4, 4, '#1a1a22');
    return;
  }

  if (anim === 'hurt') {
    px(g, 8, headY + 1, '#fff');
  }

  // torso
  if (crouched) {
    rect(g, torsoX, bodyTop, torsoW, 6, coat);
    rect(g, torsoX, bodyTop, torsoW, 1, trim);
    rect(g, torsoX + 1, bodyTop + 1, 2, 2, trim);
  } else {
    rect(g, torsoX, bodyTop, torsoW, 10, coat);
    rect(g, torsoX, bodyTop, torsoW, 1, trim);
    rect(g, torsoX, bodyTop + 3, torsoW, 1, trim);
    // shoulder pads (wider for COCOLITO)
    rect(g, shoulderLX, bodyTop + 1, shoulderW, 3, trim);
    rect(g, shoulderRX, bodyTop + 1, shoulderW, 3, trim);
  }

  // long hair lock falling down the back of LA TENCHIS CELIBER
  if (isTenchis && !crouched) {
    rect(g, 3, bodyTop, 2, 5, hair);
    rect(g, 2, bodyTop + 4, 1, 3, hair);
  }

  // legs
  const boot = '#1c1a24';
  if (anim === 'jump') {
    rect(g, 5, legTop, 3, 5, coat);
    rect(g, 9, legTop, 3, 5, coat);
    px(g, 5, legTop + 5, boot); px(g, 9, legTop + 5, boot);
  } else if (anim === 'run') {
    if (frame === 0) {
      rect(g, 4, legTop, 3, 7, coat);
      rect(g, 10, legTop, 3, 5, coat);
      rect(g, 4, legTop + 6, 4, 2, boot);
      rect(g, 10, legTop + 4, 4, 2, boot);
    } else {
      rect(g, 6, legTop, 3, 5, coat);
      rect(g, 9, legTop, 3, 7, coat);
      rect(g, 6, legTop + 4, 4, 2, boot);
      rect(g, 9, legTop + 6, 4, 2, boot);
    }
  } else if (crouched) {
    rect(g, 4, legTop, 8, 4, coat);
    rect(g, 3, legTop + 3, 4, 2, boot);
    rect(g, 9, legTop + 3, 4, 2, boot);
  } else {
    // idle
    rect(g, 5, legTop, 3, 7, coat);
    rect(g, 9, legTop, 3, 7, coat);
    rect(g, 5, legTop + 6, 4, 2, boot);
    rect(g, 9, legTop + 6, 4, 2, boot);
  }
}

export function buildPlayerSprites(ch: CharacterDef): PlayerSprites {
  return {
    idle: make(16, 24, (g) => drawPlayerBody(g, ch, 'idle', 0)),
    run: [
      make(16, 24, (g) => drawPlayerBody(g, ch, 'run', 0)),
      make(16, 24, (g) => drawPlayerBody(g, ch, 'run', 1)),
    ],
    jump: make(16, 24, (g) => drawPlayerBody(g, ch, 'jump', 0)),
    crouch: make(16, 24, (g) => drawPlayerBody(g, ch, 'crouch', 0)),
    death: make(16, 24, (g) => drawPlayerBody(g, ch, 'death', 0)),
    hurt: make(16, 24, (g) => drawPlayerBody(g, ch, 'hurt', 0)),
    w: 16,
    h: 24,
  };
}

// ---------------------------------------------------------------------------
// Cañón direccional (8 direcciones, espacio de sprite mirando a la derecha)
// ---------------------------------------------------------------------------

// índice 0..7 en sentido horario empezando por la derecha
export const AIM_DIRS: { dx: number; dy: number; hx: number; hy: number }[] = [
  { dx: 1, dy: 0, hx: 12, hy: 10 }, // 0 derecha
  { dx: 0.7071, dy: -0.7071, hx: 11, hy: 7 }, // 1 arriba-derecha
  { dx: 0, dy: -1, hx: 8, hy: 3 }, // 2 arriba
  { dx: -0.7071, dy: -0.7071, hx: 5, hy: 7 }, // 3 arriba-izquierda
  { dx: -1, dy: 0, hx: 4, hy: 10 }, // 4 izquierda
  { dx: -0.7071, dy: 0.7071, hx: 5, hy: 13 }, // 5 abajo-izquierda
  { dx: 0, dy: 1, hx: 8, hy: 16 }, // 6 abajo
  { dx: 0.7071, dy: 0.7071, hx: 11, hy: 13 }, // 7 abajo-derecha
];

/** Dibuja el cañón apuntando en dirección dir (0..7). hx,hy = posición de la mano. */
export function drawGunBarrel(
  g: Ctx,
  hx: number,
  hy: number,
  dir: number,
  weapon: WeaponType,
): void {
  const d = AIM_DIRS[dir];
  const barrel = PAL.steel;
  const muzzle = { normal: '#ffd27a', spread: '#ff9d4a', laser: '#7af0ff', flame: '#ff5a2a', rocket: '#c0c8d8' }[weapon];
  // cañón: 3 px desde la mano
  for (let i = 1; i <= 3; i++) {
    const x = Math.round(hx + d.dx * i);
    const y = Math.round(hy + d.dy * i);
    px(g, x, y, barrel);
  }
  // boca
  const mx = Math.round(hx + d.dx * 4);
  const my = Math.round(hy + d.dy * 4);
  px(g, mx, my, muzzle);
}

// ---------------------------------------------------------------------------
// Proyectiles
// ---------------------------------------------------------------------------

export function buildProjectile(weapon: WeaponType): HTMLCanvasElement {
  switch (weapon) {
    case 'laser':
      return make(6, 3, (g) => {
        rect(g, 0, 1, 6, 1, '#7af0ff');
        px(g, 5, 1, '#ffffff');
      });
    case 'flame':
      return make(6, 6, (g) => {
        px(g, 2, 2, '#ff7a2a'); px(g, 3, 1, '#ff9d4a'); px(g, 3, 3, '#ff5a2a');
        px(g, 4, 2, '#ffb347'); px(g, 5, 2, '#ffd27a');
        px(g, 1, 3, '#d0283a');
      });
    case 'rocket':
      return make(8, 4, (g) => {
        rect(g, 2, 1, 4, 2, '#c0c8d8');
        px(g, 0, 1, '#8a93a6'); px(g, 1, 1, '#c0c8d8');
        px(g, 6, 0, '#ff7a2a'); px(g, 6, 3, '#ff7a2a'); px(g, 7, 1, '#ffd27a'); px(g, 7, 2, '#ffd27a');
      });
    case 'spread':
      return make(4, 4, (g) => {
        px(g, 1, 1, '#ff9d4a'); px(g, 2, 1, '#ffb347');
        px(g, 1, 2, '#ffb347'); px(g, 2, 2, '#ffd27a');
      });
    default:
      return make(4, 2, (g) => {
        rect(g, 0, 0, 4, 2, '#ffd27a');
        px(g, 3, 0, '#fff');
      });
  }
}

// ---------------------------------------------------------------------------
// Pickups (cápsulas de arma + potenciadores)
// ---------------------------------------------------------------------------

export type PickupType = WeaponType | 'speed' | 'shield' | 'life' | 'goldpupusa';

export function buildPickup(type: PickupType): HTMLCanvasElement {
  if (type === 'goldpupusa') {
    return make(10, 10, (g) => {
      rect(g, 0, 0, 10, 10, '#0d0a16');
      // golden pupusa with darker rim
      g.fillStyle = '#b8942a';
      g.beginPath();
      g.arc(5, 5, 4.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#e8c860';
      g.beginPath();
      g.arc(5, 5, 3.5, 0, Math.PI * 2);
      g.fill();
      // small white star in the center
      px(g, 5, 3, '#ffffff');
      px(g, 4, 4, '#ffffff'); px(g, 5, 4, '#ffffff'); px(g, 6, 4, '#ffffff');
      px(g, 4, 5, '#ffffff'); px(g, 5, 5, '#ffffff'); px(g, 6, 5, '#ffffff');
      px(g, 5, 6, '#ffffff');
    });
  }
  return make(10, 10, (g) => {
    const letter: Record<string, string> = {
      normal: 'N',
      spread: 'M',
      laser: 'L',
      flame: 'F',
      rocket: 'R',
      speed: 'P',
      shield: 'C',
      life: '♥',
    };
    const color: Record<string, string> = {
      normal: '#ffd27a',
      spread: '#ff9d4a',
      laser: '#7af0ff',
      flame: '#ff5a2a',
      rocket: '#c0c8d8',
      speed: '#7aff9a',
      shield: '#7aa0ff',
      life: '#ff7a9a',
    };
    const c = color[type];
    rect(g, 0, 0, 10, 10, '#0d0a16');
    rect(g, 1, 1, 8, 8, c);
    rect(g, 1, 1, 8, 2, '#ffffff55');
    // letra
    g.fillStyle = '#0d0a16';
    g.font = 'bold 6px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter[type], 5, 6);
  });
}

// ---------------------------------------------------------------------------
// Escena de fondo simple (parallax)
// ---------------------------------------------------------------------------

export function buildBackground(theme: TileTheme, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  // gradiente de cielo
  const sky = g.createLinearGradient(0, 0, 0, h);
  if (theme === 'cemetery') {
    sky.addColorStop(0, '#0a0714');
    sky.addColorStop(0.6, '#151022');
    sky.addColorStop(1, '#1c1530');
  } else {
    sky.addColorStop(0, '#0d0a16');
    sky.addColorStop(0.6, '#1a1430');
    sky.addColorStop(1, '#241834');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // luna
  g.fillStyle = 'rgba(224,220,240,0.9)';
  g.beginPath();
  g.arc(w * 0.8, h * 0.28, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(10,7,20,0.5)';
  g.beginPath();
  g.arc(w * 0.8 + 6, h * 0.28 - 2, 13, 0, Math.PI * 2);
  g.fill();
  // siluetas de árboles/edificios
  const sil = theme === 'cemetery' ? '#0e0a18' : '#14101e';
  g.fillStyle = sil;
  let x = 0;
  while (x < w) {
    const th = 40 + ((x * 7) % 50);
    if (theme === 'cemetery') {
      g.fillRect(x, h - th, 10, th);
      g.fillRect(x - 3, h - th - 8, 16, 8);
    } else {
      g.fillRect(x, h - th, 18, th);
    }
    x += 34;
  }
  return c;
}

// ---------------------------------------------------------------------------
// Enemigos
// ---------------------------------------------------------------------------

export function buildEnemySprite(kind: EnemyKind, frame: number): HTMLCanvasElement {
  switch (kind) {
    case 'runner': {
      // soldado corrupto (12x16)
      return make(12, 16, (g) => {
        rect(g, 4, 1, 4, 3, '#b08a8a'); // cara
        rect(g, 3, 0, 6, 2, '#3a2a4a'); // casco/capucha
        px(g, 5, 2, PAL.corruption); px(g, 6, 2, PAL.corruption); // ojos
        rect(g, 3, 4, 6, 7, '#4a3550'); // torso
        rect(g, 3, 4, 6, 1, PAL.corruption);
        if (frame === 0) {
          rect(g, 3, 11, 2, 4, '#2a2238'); rect(g, 7, 11, 2, 4, '#2a2238');
        } else {
          rect(g, 4, 11, 2, 4, '#2a2238'); rect(g, 6, 11, 2, 4, '#2a2238');
        }
      });
    }
    case 'jumper': {
      // diablillo (10x10)
      return make(10, 10, (g) => {
        rect(g, 3, 1, 4, 3, '#d0283a');
        px(g, 4, 2, '#ffd27a'); px(g, 6, 2, '#ffd27a');
        px(g, 3, 0, '#2a0d12'); px(g, 6, 0, '#2a0d12'); // cuernos
        rect(g, 3, 4, 4, 3, '#8f1f2a');
        if (frame === 0) {
          rect(g, 3, 7, 2, 3, '#2a0d12'); rect(g, 6, 7, 2, 3, '#2a0d12');
        } else {
          rect(g, 2, 7, 2, 2, '#2a0d12'); rect(g, 7, 7, 2, 2, '#2a0d12');
        }
      });
    }
    case 'shooter': {
      // acólito encapuchado (12x16)
      return make(12, 16, (g) => {
        rect(g, 3, 0, 6, 5, '#2a2438'); // capucha
        px(g, 5, 3, PAL.corruption2); px(g, 6, 3, PAL.corruption2);
        rect(g, 3, 5, 6, 7, '#3a2f50');
        rect(g, 4, 6, 4, 1, PAL.corruption);
        rect(g, 2, 6, 1, 6, '#4a3a5c'); // bastón
        if (frame === 0) {
          rect(g, 4, 12, 2, 4, '#221c30'); rect(g, 7, 12, 2, 4, '#221c30');
        } else {
          rect(g, 3, 12, 2, 4, '#221c30'); rect(g, 8, 12, 2, 4, '#221c30');
        }
      });
    }
    case 'flyer': {
      // demonio alado (14x12)
      return make(14, 12, (g) => {
        rect(g, 5, 3, 4, 4, '#3a2a4a'); // cuerpo
        px(g, 6, 4, PAL.corruption); px(g, 7, 4, PAL.corruption);
        // alas
        const wingY = frame === 0 ? 1 : 3;
        rect(g, 1, wingY, 4, 2, '#7a2a3a');
        rect(g, 9, wingY, 4, 2, '#7a2a3a');
        rect(g, 5, 7, 4, 3, '#2a1a30'); // cola
      });
    }
    case 'bat': {
      // murciélago (8x6)
      return make(8, 6, (g) => {
        rect(g, 3, 2, 2, 2, '#2a2a38');
        px(g, 4, 2, PAL.corruption);
        const wy = frame === 0 ? 0 : 2;
        rect(g, 0, wy, 3, 2, '#1c1c28');
        rect(g, 5, wy, 3, 2, '#1c1c28');
      });
    }
    case 'brute': {
      // ogro (18x22)
      return make(18, 22, (g) => {
        rect(g, 5, 1, 8, 6, '#4a4a30'); // cabeza
        px(g, 7, 3, PAL.blood); px(g, 10, 3, PAL.blood);
        rect(g, 7, 5, 4, 1, '#2a2a18'); // boca
        rect(g, 3, 7, 12, 9, '#5a5238'); // torso
        rect(g, 3, 7, 12, 1, '#6a6248');
        // brazos
        rect(g, 1, 7, 3, 6, '#4a4a30');
        rect(g, 14, 7, 3, 6, '#4a4a30');
        if (frame === 0) {
          rect(g, 4, 16, 4, 6, '#3a3a26'); rect(g, 10, 16, 4, 6, '#3a3a26');
        } else {
          rect(g, 5, 16, 4, 6, '#3a3a26'); rect(g, 9, 16, 4, 6, '#3a3a26');
        }
      });
    }
    case 'turret': {
      // torreta de cristal (14x12)
      return make(14, 12, (g) => {
        rect(g, 1, 6, 12, 5, '#2a2a38');
        rect(g, 1, 6, 12, 1, '#3a3a4a');
        // ojo
        rect(g, 5, 1, 4, 5, '#3a2a4a');
        px(g, 6, 2, PAL.corruption); px(g, 8, 2, PAL.corruption);
        px(g, 7, 3, PAL.corruption2);
      });
    }
    default: {
      // crawler: cráneo-araña (14x8)
      return make(14, 8, (g) => {
        rect(g, 4, 1, 6, 4, '#c8c0b0'); // cráneo
        px(g, 5, 3, '#2a2a38'); px(g, 8, 3, '#2a2a38');
        px(g, 6, 5, '#2a2a38'); px(g, 7, 5, '#2a2a38');
        // patas
        const o = frame === 0 ? 0 : 1;
        rect(g, 0 + o, 5, 4, 1, '#5a5040');
        rect(g, 10 - o, 5, 4, 1, '#5a5040');
        rect(g, 1 - o, 6, 4, 1, '#5a5040');
        rect(g, 9 + o, 6, 4, 1, '#5a5040');
      });
    }
  }
}

// sprite del jefe (variante gigante por tema)
export function buildBossSprite(theme: TileTheme, frame: number): HTMLCanvasElement {
  return make(32, 40, (g) => {
    const skin = theme === 'cemetery' ? '#5a4a40' : '#3a3a4a';
    const glow = theme === 'cemetery' ? PAL.ember : PAL.corruption;
    rect(g, 8, 2, 16, 10, skin); // cabeza
    px(g, 12, 6, glow); px(g, 20, 6, glow);
    rect(g, 12, 9, 8, 2, '#1a1a22'); // boca
    rect(g, 4, 12, 24, 16, skin); // torso
    rect(g, 4, 12, 24, 2, glow);
    rect(g, 0, 12, 5, 14, skin); // brazos
    rect(g, 27, 12, 5, 14, skin);
    rect(g, 0, 26, 6, 4, '#1a1a22'); // puños
    rect(g, 26, 26, 6, 4, '#1a1a22');
    const lo = frame === 0 ? 28 : 30;
    rect(g, 7, lo, 8, 40 - lo, skin); // piernas
    rect(g, 17, lo, 8, 40 - lo, skin);
  });
}
