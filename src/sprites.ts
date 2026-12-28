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

export type TileTheme =
  | 'cemetery'
  | 'city'
  | 'caverns'
  | 'military'
  | 'desert'
  | 'snow'
  | 'factory'
  | 'lab'
  | 'spaceship'
  | 'fortress';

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
    rect(g, 0, 0, TILE, 3, PAL.grass); // grass
    rect(g, 0, 3, TILE, 2, PAL.grassDark);
    rect(g, 0, 5, TILE, TILE - 5, '#2a2018'); // dark soil
    // specks
    px(g, 3, 8, '#3a2c20'); px(g, 10, 11, '#3a2c20'); px(g, 6, 13, '#1e1610');
    return;
  }
  if (theme === 'city') {
    rect(g, 0, 0, TILE, 3, '#4a4a55'); // concrete
    rect(g, 0, 3, TILE, 2, '#3a3a45');
    rect(g, 0, 5, TILE, TILE - 5, '#23232c');
    px(g, 2, 9, '#2e2e38'); px(g, 11, 12, '#2e2e38'); px(g, 7, 6, '#55555f');
    return;
  }
  switch (theme) {
    case 'caverns': {
      // dark rock ledge with hanging stalactites
      rect(g, 0, 0, TILE, 3, '#5e5048');
      rect(g, 0, 3, TILE, 2, '#4a3f38');
      rect(g, 0, 5, TILE, TILE - 5, '#241d1a');
      rect(g, 0, 5, 3, 4, '#4a3f38'); // stalactite
      rect(g, 7, 5, 2, 6, '#4a3f38');
      rect(g, 12, 5, 2, 3, '#4a3f38');
      px(g, 3, 10, '#3a322e'); px(g, 9, 12, '#3a322e'); px(g, 13, 13, '#1a1412');
      break;
    }
    case 'military': {
      // green military metal panels with rivets
      rect(g, 0, 0, TILE, 3, '#647550');
      rect(g, 0, 3, TILE, 2, '#4a5a3a');
      rect(g, 0, 5, TILE, TILE - 5, '#2e3a24');
      rect(g, 5, 6, 1, 9, '#3a4a2e'); // panel seam
      rect(g, 11, 6, 1, 9, '#3a4a2e');
      px(g, 2, 7, '#8a9a6a'); px(g, 8, 7, '#8a9a6a'); px(g, 14, 7, '#8a9a6a'); // rivets
      px(g, 2, 13, '#8a9a6a'); px(g, 8, 13, '#8a9a6a'); px(g, 14, 13, '#8a9a6a');
      break;
    }
    case 'desert': {
      // warm sand with dune highlights
      rect(g, 0, 0, TILE, 3, '#e0b868');
      rect(g, 0, 3, TILE, 2, '#c89848');
      rect(g, 0, 5, TILE, TILE - 5, '#9a7438');
      px(g, 2, 5, '#c89848'); px(g, 4, 6, '#c89848'); px(g, 3, 7, '#b08040');
      px(g, 10, 5, '#c89848'); px(g, 12, 6, '#b08040');
      px(g, 5, 11, '#c89848'); px(g, 9, 13, '#8a6a30');
      break;
    }
    case 'snow': {
      // white snow cap over blue-tinted ice
      rect(g, 0, 0, TILE, 3, '#f0f8ff');
      rect(g, 0, 3, TILE, 2, '#d8e6f4');
      rect(g, 0, 5, TILE, TILE - 5, '#a8c0d8');
      px(g, 2, 6, '#c0d4e8'); px(g, 6, 7, '#c0d4e8'); px(g, 11, 6, '#c0d4e8');
      rect(g, 9, 9, 2, 4, '#e0f0ff'); // ice glint
      px(g, 3, 11, '#8aa8c8'); px(g, 12, 13, '#8aa8c8');
      break;
    }
    case 'factory': {
      // grey metal grid with rivets
      rect(g, 0, 0, TILE, 3, '#7a7a88');
      rect(g, 0, 3, TILE, 2, '#5a5a66');
      rect(g, 0, 5, TILE, TILE - 5, '#33333c');
      rect(g, 0, 5, TILE, 1, '#44444f');
      rect(g, 4, 5, 1, TILE - 5, '#44444f');
      rect(g, 11, 5, 1, TILE - 5, '#44444f');
      px(g, 2, 7, '#8a8a98'); px(g, 8, 7, '#8a8a98'); px(g, 14, 7, '#8a8a98');
      px(g, 8, 13, '#8a8a98');
      break;
    }
    case 'lab': {
      // clean white/grey tiles with a bright shine
      rect(g, 0, 0, TILE, 3, '#f4f4fa');
      rect(g, 0, 3, TILE, 2, '#d8d8e0');
      rect(g, 0, 5, TILE, TILE - 5, '#b8b8c4');
      rect(g, 8, 5, 1, TILE - 5, '#a8a8b8'); // tile seam
      px(g, 2, 6, '#ffffff'); px(g, 3, 6, '#ffffff'); // shine
      px(g, 12, 10, '#ffffff'); px(g, 13, 10, '#ffffff');
      px(g, 5, 13, '#a8a8b8');
      break;
    }
    case 'spaceship': {
      // dark blue metal hull with glowing lights
      rect(g, 0, 0, TILE, 3, '#3e4e6a');
      rect(g, 0, 3, TILE, 2, '#2a3448');
      rect(g, 0, 5, TILE, TILE - 5, '#161c28');
      rect(g, 5, 6, 1, 9, '#2a3448');
      rect(g, 10, 6, 1, 9, '#2a3448');
      px(g, 2, 7, '#7af0ff'); px(g, 13, 7, '#7af0ff'); // lights
      px(g, 7, 12, '#7af0ff'); px(g, 8, 12, '#4a9ab8');
      px(g, 3, 10, '#232d3e');
      break;
    }
    case 'fortress': {
      // dark red/black stone with cracks
      rect(g, 0, 0, TILE, 3, '#5a242e');
      rect(g, 0, 3, TILE, 2, '#401820');
      rect(g, 0, 5, TILE, TILE - 5, '#1e0a10');
      px(g, 5, 5, '#2a1018'); px(g, 6, 6, '#2a1018'); px(g, 6, 7, '#2a1018'); // crack
      px(g, 11, 5, '#2a1018'); px(g, 12, 6, '#2a1018'); px(g, 12, 7, '#2a1018');
      px(g, 12, 8, '#2a1018'); px(g, 11, 9, '#2a1018'); px(g, 10, 10, '#2a1018');
      px(g, 3, 12, '#401820'); px(g, 8, 13, '#401820');
      break;
    }
    default:
      break;
  }
}

const PLATFORM_COLORS: Record<TileTheme, { base: string; top: string; bottom: string; detail: string }> = {
  cemetery: { base: PAL.wood, top: '#7a5840', bottom: '#3a2a1c', detail: '#5a4030' },
  city: { base: '#4a4a55', top: '#5c5c68', bottom: '#2a2a33', detail: '#55555f' },
  caverns: { base: '#4a3f38', top: '#5e5048', bottom: '#2a221e', detail: '#3a2f2a' },
  military: { base: '#4a5a3a', top: '#647550', bottom: '#2e3a24', detail: '#8a9a6a' },
  desert: { base: '#c89848', top: '#e0b868', bottom: '#8a6a30', detail: '#b08040' },
  snow: { base: '#d8e6f4', top: '#f0f8ff', bottom: '#a8c0d8', detail: '#c0d4e8' },
  factory: { base: '#5a5a66', top: '#7a7a88', bottom: '#33333c', detail: '#8a8a98' },
  lab: { base: '#d8d8e0', top: '#f4f4fa', bottom: '#a8a8b8', detail: '#ffffff' },
  spaceship: { base: '#2a3448', top: '#3e4e6a', bottom: '#161c28', detail: '#7af0ff' },
  fortress: { base: '#401820', top: '#5a242e', bottom: '#1e0a10', detail: '#2a1018' },
};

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
      case TILE_KEYS.platform: {
        // floating one-way platform, themed per level (aligned with tile top y=0)
        const c = PLATFORM_COLORS[theme];
        rect(g, 0, 0, TILE, 5, c.base);
        rect(g, 0, 0, TILE, 1, c.top);
        rect(g, 0, 4, TILE, 1, c.bottom);
        px(g, 4, 2, c.detail);
        px(g, 11, 2, c.detail);
        break;
      }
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
  run: HTMLCanvasElement[]; // 4 frames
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
  const headY = crouched ? 1 : 0;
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

  // hair / wig (leave the forehead clear for the eyebrows)
  if (isCocolito) {
    rect(g, 3, headY, 10, 1, hair);
    rect(g, 3, headY + 1, 2, 1, hair);
    rect(g, 11, headY + 1, 2, 1, hair);
    px(g, 3, headY + 2, hair);
    px(g, 12, headY + 2, hair);
  } else {
    rect(g, 4, headY, 8, 1, hair);
    rect(g, 4, headY + 1, 1, 2, hair);
    rect(g, 11, headY + 1, 1, 2, hair);
  }

  // long hair trailing behind LA TENCHIS CELIBER
  if (isTenchis) {
    rect(g, 3, headY + 1, 2, 8, hair);
    rect(g, 2, headY + 5, 1, 4, hair);
    rect(g, 4, headY + 6, 2, 3, hair);
  }

  // face: eyebrows, eyes with a white glint, and character-specific mouths
  if (anim === 'death') {
    px(g, 8, headY + 1, '#14141a'); px(g, 9, headY + 2, '#14141a');
    px(g, 8, headY + 2, '#14141a'); px(g, 9, headY + 1, '#14141a');
    px(g, 8, headY + 4, '#14141a');
  } else {
    if (isCocolito) {
      // raised brows framing the wide face
      rect(g, 5, headY + 1, 2, 1, '#14141a');
      rect(g, 9, headY + 1, 2, 1, '#14141a');
    } else if (isTenchis) {
      // soft, thin brows
      px(g, 6, headY + 1, '#14141a');
      px(g, 9, headY + 1, '#14141a');
    } else {
      // NAYIB: flat, firm brows
      rect(g, 5, headY + 1, 2, 1, '#14141a');
      rect(g, 9, headY + 1, 2, 1, '#14141a');
    }

    // 2x2 eyes with a white shine; NAYIB keeps his dark shades
    if (isNayib) {
      rect(g, 5, headY + 2, 6, 2, '#11131a');
      px(g, 6, headY + 2, '#3a4a68');
    } else {
      rect(g, 5, headY + 2, 2, 2, '#14141a');
      px(g, 5, headY + 2, '#ffffff');
      rect(g, 9, headY + 2, 2, 2, '#14141a');
      px(g, 9, headY + 2, '#ffffff');
    }

    // red clown nose between COCOLITO's eyes
    if (isCocolito) {
      rect(g, 7, headY + 2, 2, 2, '#e0405a');
      px(g, 7, headY + 2, '#ff8a9a');
    }

    if (isCocolito) {
      // huge toothy smile
      rect(g, 5, headY + 4, 6, 1, '#14141a');
      for (let x = 6; x <= 9; x++) px(g, x, headY + 4, '#ffffff');
    } else if (isTenchis) {
      // warm, wide smile
      rect(g, 6, headY + 4, 4, 1, '#14141a');
    } else {
      // NAYIB: firm, straight mouth
      rect(g, 7, headY + 4, 2, 1, '#14141a');
    }
  }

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

  // character-specific torso details
  if (isNayib) {
    if (crouched) {
      // belt with buckle
      rect(g, torsoX, bodyTop + 5, torsoW, 1, '#14161e');
      rect(g, 7, bodyTop + 5, 2, 1, trim);
    } else {
      // diagonal rifle strap across the chest (trim)
      for (let i = 0; i < 8; i++) {
        const x = 5 + Math.round((i * 5) / 7);
        px(g, x, bodyTop + 1 + i, trim);
      }
      // belt with buckle
      rect(g, torsoX, bodyTop + 9, torsoW, 1, '#14161e');
      rect(g, 7, bodyTop + 9, 2, 1, trim);
    }
  }

  if (isTenchis) {
    if (!crouched) {
      // dress silhouette: the coat widens toward the hem
      rect(g, 3, bodyTop + 6, 10, 4, coat);
      rect(g, 2, bodyTop + 8, 12, 2, coat);
      // apron (trim) with shoulder straps
      rect(g, 6, bodyTop + 2, 1, 2, trim);
      rect(g, 9, bodyTop + 2, 1, 2, trim);
      rect(g, 6, bodyTop + 4, 4, 5, trim);
    } else {
      // apron while crouched
      rect(g, 6, bodyTop + 2, 4, 4, trim);
    }
  }

  if (isCocolito) {
    // ruffled collar (trim) just below the neck stripe
    px(g, 4, bodyTop + 1, trim);
    px(g, 6, bodyTop + 1, trim);
    px(g, 8, bodyTop + 1, trim);
    px(g, 10, bodyTop + 1, trim);
    // buttons down the front
    rect(g, 7, bodyTop + 4, 2, 1, trim);
    rect(g, 7, bodyTop + 6, 2, 1, trim);
    rect(g, 7, bodyTop + 8, 2, 1, trim);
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
    const f = ((frame % 4) + 4) % 4;
    if (f === 0) {
      // left leg planted back, right leg lifted forward
      rect(g, 4, legTop, 3, 7, coat);
      rect(g, 4, legTop + 6, 4, 2, boot);
      rect(g, 10, legTop, 3, 5, coat);
      rect(g, 10, legTop + 4, 4, 2, boot);
    } else if (f === 1) {
      // passing stride: left leg planted, right descending
      rect(g, 5, legTop, 3, 7, coat);
      rect(g, 5, legTop + 6, 4, 2, boot);
      rect(g, 8, legTop, 3, 6, coat);
      rect(g, 8, legTop + 5, 4, 2, boot);
    } else if (f === 2) {
      // right leg planted forward, left leg lifted back
      rect(g, 5, legTop, 3, 5, coat);
      rect(g, 5, legTop + 4, 4, 2, boot);
      rect(g, 9, legTop, 3, 7, coat);
      rect(g, 9, legTop + 6, 4, 2, boot);
    } else {
      // passing stride: right leg planted, left descending
      rect(g, 5, legTop, 3, 6, coat);
      rect(g, 5, legTop + 5, 4, 2, boot);
      rect(g, 8, legTop, 3, 7, coat);
      rect(g, 8, legTop + 6, 4, 2, boot);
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
      make(16, 24, (g) => drawPlayerBody(g, ch, 'run', 2)),
      make(16, 24, (g) => drawPlayerBody(g, ch, 'run', 3)),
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
  const muzzle = { normal: '#ffd27a', spread: '#ff9d4a', laser: '#7af0ff', flame: '#ff5a2a', rocket: '#c0c8d8', grenade: '#ff9d4a' }[weapon];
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
    case 'grenade':
      return make(4, 4, (g) => {
        rect(g, 1, 1, 2, 2, '#5a6a3a');
        px(g, 0, 2, '#8a93a6');
        px(g, 2, 0, '#ff9d4a');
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

export type PickupType = WeaponType | 'speed' | 'shield' | 'life' | 'goldpupusa' | 'bomb';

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
      grenade: 'G',
      bomb: 'V',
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
      grenade: '#ff9d4a',
      bomb: '#ff7a2a',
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
  // sky gradient
  const sky = g.createLinearGradient(0, 0, 0, h);
  let sil = '#14101e';
  let hasMoon = true;
  let moonColor = 'rgba(224,220,240,0.9)';
  let moonCut: string | null = 'rgba(10,7,20,0.5)';
  switch (theme) {
    case 'cemetery':
      sky.addColorStop(0, '#0a0714');
      sky.addColorStop(0.6, '#151022');
      sky.addColorStop(1, '#1c1530');
      sil = '#0e0a18';
      break;
    case 'city':
      sky.addColorStop(0, '#0d0a16');
      sky.addColorStop(0.6, '#1a1430');
      sky.addColorStop(1, '#241834');
      sil = '#14101e';
      break;
    case 'caverns':
      // dark cave interior, browns
      sky.addColorStop(0, '#140e0a');
      sky.addColorStop(0.6, '#241812');
      sky.addColorStop(1, '#3a281c');
      hasMoon = false;
      sil = '#1a120e';
      break;
    case 'military':
      // base interior, green/grey
      sky.addColorStop(0, '#1a2418');
      sky.addColorStop(0.6, '#2a3428');
      sky.addColorStop(1, '#3a4434');
      hasMoon = false;
      sil = '#141c12';
      break;
    case 'desert':
      // orange sunset sky
      sky.addColorStop(0, '#5a2410');
      sky.addColorStop(0.55, '#c05a20');
      sky.addColorStop(1, '#e8a048');
      moonColor = 'rgba(255,210,122,0.95)';
      moonCut = null; // full sun disc
      sil = '#5a3018';
      break;
    case 'snow':
      // pale blue/white winter sky
      sky.addColorStop(0, '#8ab0d8');
      sky.addColorStop(0.6, '#d0e4f4');
      sky.addColorStop(1, '#f0f8ff');
      moonColor = 'rgba(255,255,255,0.85)';
      moonCut = 'rgba(180,205,230,0.5)';
      sil = '#4a6a88';
      break;
    case 'factory':
      // smoky grey industrial sky
      sky.addColorStop(0, '#1c1c20');
      sky.addColorStop(0.6, '#3a3a40');
      sky.addColorStop(1, '#55555c');
      hasMoon = false;
      sil = '#26262c';
      break;
    case 'lab':
      // bright toxic green interior
      sky.addColorStop(0, '#06281e');
      sky.addColorStop(0.6, '#0a5a3a');
      sky.addColorStop(1, '#2a9a5a');
      hasMoon = false;
      sil = '#0e3a28';
      break;
    case 'spaceship':
      // black starfield, no moon
      sky.addColorStop(0, '#000006');
      sky.addColorStop(0.6, '#05050e');
      sky.addColorStop(1, '#0a0a18');
      hasMoon = false;
      sil = '#ffffff';
      break;
    case 'fortress':
      // dark red/black sky
      sky.addColorStop(0, '#1a0608');
      sky.addColorStop(0.6, '#3a0c12');
      sky.addColorStop(1, '#5a141c');
      moonColor = 'rgba(220,80,80,0.8)';
      moonCut = 'rgba(40,8,12,0.6)';
      sil = '#120408';
      break;
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // optional moon/sun
  if (hasMoon) {
    g.fillStyle = moonColor;
    g.beginPath();
    g.arc(w * 0.8, h * 0.28, 16, 0, Math.PI * 2);
    g.fill();
    if (moonCut) {
      g.fillStyle = moonCut;
      g.beginPath();
      g.arc(w * 0.8 + 6, h * 0.28 - 2, 13, 0, Math.PI * 2);
      g.fill();
    }
  }
  // silhouettes loop
  let x = 0;
  while (x < w) {
    if (theme === 'cemetery' || theme === 'city') {
      g.fillStyle = sil;
      const th = 40 + ((x * 7) % 50);
      if (theme === 'cemetery') {
        g.fillRect(x, h - th, 10, th);
        g.fillRect(x - 3, h - th - 8, 16, 8);
      } else {
        g.fillRect(x, h - th, 18, th);
      }
      x += 34;
      continue;
    }
    if (theme === 'caverns') {
      // stalactites from the ceiling and stalagmites from the floor
      g.fillStyle = sil;
      const st = 18 + ((x * 3) % 30);
      g.fillRect(x, 0, 7, st);
      g.fillRect(x + 2, st, 3, 8);
      const sg = 22 + ((x * 5) % 34);
      g.fillRect(x + 12, h - sg, 9, sg);
      g.fillRect(x + 14, h - sg - 8, 5, 8);
      x += 38;
      continue;
    }
    if (theme === 'military') {
      // guard towers and fences inside the base
      g.fillStyle = sil;
      const th = 50 + ((x * 7) % 40);
      g.fillRect(x, h - th, 16, th);
      g.fillRect(x + 3, h - th - 10, 10, 10);
      g.fillRect(x + 16, h - 22, 18, 3); // fence rails
      g.fillRect(x + 16, h - 12, 18, 2);
      x += 40;
      continue;
    }
    if (theme === 'desert') {
      // rolling dunes
      g.fillStyle = sil;
      const r = 55 + ((x * 7) % 40);
      g.beginPath();
      g.arc(x + 30, h, r, Math.PI, Math.PI * 2);
      g.fill();
      x += 60;
      continue;
    }
    if (theme === 'snow') {
      // snowy mountain range with white caps
      const mh = 70 + ((x * 7) % 60);
      g.fillStyle = sil;
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 32, h - mh);
      g.lineTo(x + 64, h);
      g.closePath();
      g.fill();
      g.fillStyle = '#e8f4ff';
      g.beginPath();
      g.moveTo(x + 32, h - mh);
      g.lineTo(x + 22, h - mh + 22);
      g.lineTo(x + 42, h - mh + 22);
      g.closePath();
      g.fill();
      x += 56;
      continue;
    }
    if (theme === 'factory') {
      // chimneys with drifting smoke
      g.fillStyle = sil;
      const ch = 60 + ((x * 7) % 50);
      g.fillRect(x, h - ch, 16, ch);
      g.fillRect(x + 2, h - ch + 6, 12, 4);
      g.fillStyle = 'rgba(110,110,120,0.35)';
      g.beginPath();
      g.arc(x + 8, h - ch - 10, 10, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x + 16, h - ch - 24, 13, 0, Math.PI * 2);
      g.fill();
      x += 46;
      continue;
    }
    if (theme === 'lab') {
      // glowing specimen tanks and flasks
      g.fillStyle = sil;
      const th = 55 + ((x * 7) % 35);
      g.fillRect(x, h - th, 18, th);
      g.beginPath();
      g.arc(x + 9, h - th, 9, Math.PI, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(122,255,154,0.35)';
      g.fillRect(x + 4, h - th + 6, 3, th - 14);
      x += 44;
      continue;
    }
    if (theme === 'spaceship') {
      // stars as white dots
      g.fillStyle = sil;
      const sy = (x * 13) % h;
      g.fillRect(x % w, sy, 1, 1);
      g.fillRect((x + 17) % w, (sy + 53) % h, 2, 2);
      x += 23;
      continue;
    }
    if (theme === 'fortress') {
      // dark towers with battlements
      g.fillStyle = sil;
      const th = 65 + ((x * 7) % 45);
      g.fillRect(x, h - th, 24, th);
      for (let i = 0; i < 4; i++) {
        g.fillRect(x + i * 7, h - th - 8, 4, 8);
      }
      x += 42;
      continue;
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
    case 'vehicle': {
      // camión blindado / buggy (16x10)
      return make(16, 10, (g) => {
        rect(g, 1, 3, 14, 5, '#4a5a3a'); // chasis
        rect(g, 1, 3, 14, 1, '#647550');
        rect(g, 6, 0, 7, 4, '#3a4a2e'); // cabina
        rect(g, 7, 1, 3, 2, '#a8d06a'); // parabrisas
        px(g, 12, 2, '#2a2a38'); // cañón
        rect(g, 13, 1, 3, 2, '#3a3a4a');
        // ruedas
        rect(g, 2, 7, 4, 3, '#1c1c24');
        rect(g, 10, 7, 4, 3, '#1c1c24');
        const hub = frame === 0 ? 3 : 4;
        px(g, hub, 8, '#8a8a98'); px(g, hub + 9, 8, '#8a8a98');
        px(g, 0, 5, '#ff7a2a'); // luces
        px(g, 1, 4, '#ffb347');
      });
    }
    case 'mutant': {
      // humanoide verde baboso (12x14)
      return make(12, 14, (g) => {
        rect(g, 3, 0, 6, 4, '#5a8a4a'); // cabeza
        rect(g, 4, 1, 4, 1, '#7ab06a');
        px(g, 4, 2, '#ffd27a'); px(g, 7, 2, '#ffd27a'); // ojos
        px(g, 5, 3, '#2a3a1e'); px(g, 6, 3, '#2a3a1e');
        rect(g, 2, 4, 8, 5, '#4a7a3a'); // torso
        rect(g, 3, 5, 6, 2, '#7aff9a'); // baba
        rect(g, 0, 4, 2, 4, '#3a6a2a'); // brazos
        rect(g, 10, 4, 2, 4, '#3a6a2a');
        if (frame === 0) {
          rect(g, 2, 9, 3, 5, '#355a26');
          rect(g, 7, 9, 3, 5, '#355a26');
        } else {
          rect(g, 1, 9, 3, 4, '#355a26');
          rect(g, 8, 9, 3, 4, '#355a26');
        }
        px(g, 4, 11, '#7aff9a'); // goteo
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

// boss sprite (giant variant per theme)
export function buildBossSprite(theme: TileTheme, frame: number): HTMLCanvasElement {
  return make(32, 40, (g) => {
    const BOSS_COLORS: Record<TileTheme, { skin: string; glow: string }> = {
      cemetery: { skin: '#5a4a40', glow: PAL.ember },
      city: { skin: '#3a3a4a', glow: PAL.corruption },
      caverns: { skin: '#4a3a30', glow: '#c87a4a' },
      military: { skin: '#3a4a34', glow: '#a8d06a' },
      desert: { skin: '#a8844a', glow: '#ffd27a' },
      snow: { skin: '#8aa8c8', glow: '#7af0ff' },
      factory: { skin: '#4a4a52', glow: '#ffb347' },
      lab: { skin: '#5a7a6a', glow: '#7aff9a' },
      spaceship: { skin: '#2a3a5a', glow: '#7af0ff' },
      fortress: { skin: '#4a1a22', glow: '#ff5a4a' },
    };
    const { skin, glow } = BOSS_COLORS[theme];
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
