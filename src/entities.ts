// Entidades — PENUMBRA.
import {
  CHARACTERS,
  CharacterDef,
  CharacterId,
  ENEMY_INFO,
  EnemyKind,
  GRAVITY,
  MAX_FALL,
  PAL,
  Rect,
  TILE,
  Vec2,
  VIEW_H,
  WEAPONS,
  WeaponType,
  clamp,
  rectsOverlap,
} from './config';
import { AudioManager } from './audio';
import { InputManager } from './input';
import { Level } from './level';
import {
  AIM_DIRS,
  PlayerAnim,
  PlayerSprites,
  buildBossSprite,
  buildEnemySprite,
  buildPickup,
  buildPlayerSprites,
  buildProjectile,
  drawGunBarrel,
  TileTheme,
} from './sprites';

// Movement tuning constants (local player feel; see S11).
const DASH_SPEED = 350;
const DASH_DURATION = 0.15;
const DASH_IFRAMES = 0.25;
const DASH_COOLDOWN = 0.5;
const COYOTE_TIME = 0.1;
const JUMP_BUFFER_TIME = 0.12;
const JUMP_CUT_MULT = 0.4;
const JUMP_MIN_HOLD = 0.12; // tiempo mínimo de salto completo antes de poder cortarlo
const RUN_CYCLE_BASE = 0.08; // seconds per run frame at full speed

let NEXT_ID = 1;
function nextId(): number {
  return NEXT_ID++;
}

// ---------------------------------------------------------------------------
// Contexto compartido
// ---------------------------------------------------------------------------

export interface GameCtx {
  level: Level;
  input: InputManager;
  audio: AudioManager;
  player: Player;
  projectiles: Projectile[];
  particles: Particle[];
  enemies: Enemy[];
  pickups: Pickup[];
  platforms: MovingPlatform[];
  addProjectile(p: Projectile): void;
  addParticle(p: Particle): void;
  addScore(n: number): void;
  notify(text: string): void;
  addPickup(type: string): void;
  screenClear(): void;
  shake(amount: number): void;
  boss: Boss | null;
  cameraX: number;
  onPlayerDeath(): void;
  onBossDefeated(): void;
  onLevelComplete(): void;
}

// ---------------------------------------------------------------------------
// Movimiento con colisión de tiles
// ---------------------------------------------------------------------------

interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

// Colisión horizontal: solo bloquean los tiles sólidos que el rect entra en este movimiento.
// Los que ya solapaba antes de moverse (p.ej. el piso que se deja atrás al caer junto a un borde)
// no actúan como pared; ese solapamiento lo resuelve el eje Y (aterrizar o seguir cayendo).
function hitsSolidEntering(
  level: Level,
  prev: { x: number; y: number; w: number; h: number },
  next: { x: number; y: number; w: number; h: number },
): boolean {
  const nx0 = Math.floor(next.x / TILE);
  const nx1 = Math.floor((next.x + next.w - 1) / TILE);
  const ny0 = Math.floor(next.y / TILE);
  const ny1 = Math.floor((next.y + next.h - 1) / TILE);
  const px0 = Math.floor(prev.x / TILE);
  const px1 = Math.floor((prev.x + prev.w - 1) / TILE);
  const py0 = Math.floor(prev.y / TILE);
  const py1 = Math.floor((prev.y + prev.h - 1) / TILE);
  for (let ty = ny0; ty <= ny1; ty++) {
    for (let tx = nx0; tx <= nx1; tx++) {
      if (!level.isSolidAt(tx, ty)) continue;
      if (tx >= px0 && tx <= px1 && ty >= py0 && ty <= py1) continue;
      return true;
    }
  }
  return false;
}

export function moveEntity(
  e: Body,
  dt: number,
  level: Level,
  opts?: { dropThrough?: boolean; noPlatform?: boolean; noGravity?: boolean; centerSupport?: boolean },
): void {
  const prevFeet = e.y + e.h;

  const gScale = level.spec.gravity ?? 1;
  if (!opts?.noGravity) e.vy = Math.min(e.vy + GRAVITY * gScale * dt, MAX_FALL * gScale);

  // eje X
  const oldRect = { x: e.x, y: e.y, w: e.w, h: e.h };
  e.x += e.vx * dt;
  const rX = { x: e.x, y: e.y, w: e.w, h: e.h };
  if (hitsSolidEntering(level, oldRect, rX)) {
    if (e.vx > 0) {
      e.x = Math.floor((e.x + e.w) / TILE) * TILE - e.w;
    } else if (e.vx < 0) {
      e.x = (Math.floor(e.x / TILE) + 1) * TILE;
    }
    e.vx = 0;
  }

  // eje Y
  e.onGround = false;
  e.y += e.vy * dt;
  const rY = { x: e.x, y: e.y, w: e.w, h: e.h };
  if (level.hitsSolid(rY)) {
    if (e.vy > 0) {
      const top = level.groundTopY(rY, opts?.centerSupport);
      if (top !== null) {
        e.y = top - e.h;
        e.vy = 0;
        e.onGround = true;
      } else if (!opts?.centerSupport) {
        e.vy = 0;
        e.onGround = true;
      }
      // centerSupport && top === null: el centro no está sobre suelo firme -> sigue cayendo
    } else {
      const bottom = level.ceilingBottomY(rY);
      if (bottom !== null) e.y = bottom;
      e.vy = 0;
    }
  } else if (e.vy >= 0 && !opts?.noPlatform && !opts?.dropThrough) {
    const top = level.platformTopY(rY, opts?.centerSupport);
    if (top !== null && prevFeet <= top + 0.5) {
      e.y = top - e.h;
      e.vy = 0;
      e.onGround = true;
    }
  }
}

// ---------------------------------------------------------------------------
// Plataformas móviles
// ---------------------------------------------------------------------------

export class MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  originX: number;
  originY: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  t = 0;
  prevX: number;
  prevY: number;

  constructor(
    x: number,
    y: number,
    w: number,
    h: number,
    axis: 'x' | 'y',
    range: number,
    speed: number,
  ) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.originX = x;
    this.originY = y;
    this.axis = axis;
    this.range = range;
    this.speed = speed;
    this.prevX = x;
    this.prevY = y;
  }

  update(dt: number): void {
    this.prevX = this.x;
    this.prevY = this.y;
    this.t += dt;
    const phase = this.t * (this.speed / Math.max(1, this.range));
    if (this.axis === 'y') {
      this.y = this.originY + Math.sin(phase) * this.range;
    } else {
      this.x = this.originX + Math.sin(phase) * this.range;
    }
  }
}

// ---------------------------------------------------------------------------
// Partículas
// ---------------------------------------------------------------------------

export class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;

  constructor(x: number, y: number, vx: number, vy: number, life: number, color: string, size = 2) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.color = color;
    this.size = size;
  }

  update(dt: number): void {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 400 * dt;
    this.life -= dt;
  }

  get dead(): boolean {
    return this.life <= 0;
  }

  draw(g: CanvasRenderingContext2D): void {
    const a = clamp(this.life / this.maxLife, 0, 1);
    g.globalAlpha = a;
    g.fillStyle = this.color;
    g.fillRect(Math.round(this.x), Math.round(this.y), this.size, this.size);
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// Proyectiles
// ---------------------------------------------------------------------------

export class Projectile {
  id = nextId();
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  weapon: WeaponType;
  damage: number;
  owner: 'player' | 'enemy';
  life: number;
  pierce: boolean;
  explodeOnHit: boolean;
  explodeRadius: number;
  gravity: number;
  sprite: HTMLCanvasElement;
  hitIds = new Set<number>();
  dead = false;

  constructor(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    weapon: WeaponType;
    damage: number;
    owner: 'player' | 'enemy';
    scale?: number;
    life?: number;
    pierce?: boolean;
    explodeOnHit?: boolean;
    explodeRadius?: number;
    gravity?: number;
  }) {
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx;
    this.vy = opts.vy;
    this.weapon = opts.weapon;
    this.damage = opts.damage;
    this.owner = opts.owner;
    const s = opts.scale ?? 1;
    const base = opts.weapon === 'rocket' ? 8 : opts.weapon === 'laser' ? 6 : opts.weapon === 'flame' ? 6 : 4;
    this.w = Math.round(base * s);
    this.h = opts.weapon === 'laser' ? 3 : Math.round((opts.weapon === 'rocket' ? 4 : 4) * s);
    this.life = opts.life ?? 1.6;
    this.pierce = opts.pierce ?? false;
    this.explodeOnHit = opts.explodeOnHit ?? false;
    this.explodeRadius = opts.explodeRadius ?? 28;
    this.gravity = opts.gravity ?? 0;
    this.sprite = buildProjectile(opts.weapon);
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  explode(ctx: GameCtx): void {
    const r = this.explodeRadius;
    ctx.shake(6);
    ctx.audio.explosion();
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      ctx.addParticle(
        new Particle(this.x + this.w / 2, this.y + this.h / 2, Math.cos(a) * sp, Math.sin(a) * sp, 0.4, i % 2 ? '#ff7a2a' : '#ffd27a', 2),
      );
    }
    if (this.owner === 'player') {
      for (const en of ctx.enemies) {
        const d = Math.hypot(en.cx - (this.x + this.w / 2), en.cy - (this.y + this.h / 2));
        if (d < r + en.w / 2) en.hit(this.damage, ctx);
      }
      if (ctx.boss) {
        const d = Math.hypot(ctx.boss.cx - this.x, ctx.boss.cy - this.y);
        if (d < r + ctx.boss.w / 2) ctx.boss.hit(this.damage, ctx);
      }
    }
  }

  update(dt: number, ctx: GameCtx): void {
    this.life -= dt;
    if (this.life <= 0) {
      if (this.explodeOnHit) this.explode(ctx);
      this.dead = true;
      return;
    }
    if (this.gravity) this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const r = this.rect;

    // límites del nivel / pantalla
    if (r.x < -40 || r.x > ctx.level.pixelWidth + 40 || r.y < -40 || r.y > ctx.level.height * TILE + 40) {
      if (this.explodeOnHit) this.explode(ctx);
      this.dead = true;
      return;
    }

    // colisión con tiles
    if (ctx.level.hitsSolid(r)) {
      if (this.explodeOnHit) this.explode(ctx);
      else {
        for (let i = 0; i < 4; i++) {
          ctx.addParticle(new Particle(this.x, this.y, (Math.random() - 0.5) * 80, -60 - Math.random() * 60, 0.25, '#8a93a6', 1));
        }
      }
      this.dead = true;
      return;
    }

    // colisión con objetivos
    if (this.owner === 'player') {
      for (const en of ctx.enemies) {
        if (en.dead) continue;
        if (rectsOverlap(r, en.rect)) {
          if (this.pierce) {
            if (!this.hitIds.has(en.id)) {
              this.hitIds.add(en.id);
              en.hit(this.damage, ctx);
            }
            continue;
          }
          en.hit(this.damage, ctx);
          if (this.explodeOnHit) this.explode(ctx);
          this.dead = true;
          return;
        }
      }
      if (ctx.boss && !ctx.boss.dead && rectsOverlap(r, ctx.boss.rect)) {
        if (!this.pierce || !this.hitIds.has(-1)) {
          this.hitIds.add(-1);
          ctx.boss.hit(this.damage, ctx);
        }
        if (this.explodeOnHit) this.explode(ctx);
        if (!this.pierce) this.dead = true;
        return;
      }
    } else {
      const p = ctx.player;
      if (!p.dead && rectsOverlap(r, p.rect)) {
        p.hit(this.damage, ctx);
        this.dead = true;
        return;
      }
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    const ang = Math.atan2(this.vy, this.vx);
    g.save();
    g.translate(this.x + this.w / 2, this.y + this.h / 2);
    g.rotate(ang);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.sprite, -this.sprite.width / 2, -this.sprite.height / 2);
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Jugador
// ---------------------------------------------------------------------------

const SPRITE_CACHE = new Map<CharacterId, PlayerSprites>();

export class Player implements Body {
  x: number;
  y: number;
  w = 12;
  h = 20;
  vx = 0;
  vy = 0;
  onGround = false;
  facing: 1 | -1 = 1;
  weapon: WeaponType = 'normal';
  cooldown = 0;
  hp: number;
  maxHp: number;
  lives = 3;
  char: CharacterDef;
  dead = false;
  invulnT = 0;
  speedT = 0;
  shieldT = 0;
  crouching = false;
  anim: PlayerAnim = 'idle';
  animT = 0;
  runFrame = 0;
  deathT = 0;
  fellInPit = false;
  aimDx = 1;
  aimDy = 0;
  sprites: PlayerSprites;
  fireFlash = 0;
  private dashT = 0;
  private dashCooldownT = 0;
  private dashDir: 1 | -1 = 1;
  private coyoteT = 0;
  private jumpBufferT = 0;
  private jumpCutT = 0;
  private doubleJumpUsed = false;
  private jumping = false;
  private baseAnim: PlayerAnim = 'idle';

  constructor(charId: CharacterId, spawn: Vec2) {
    this.char = CHARACTERS[charId];
    this.maxHp = this.char.hp;
    this.hp = this.maxHp;
    this.x = spawn.x;
    this.y = spawn.y;
    this.sprites = SPRITE_CACHE.get(charId) ?? buildPlayerSprites(this.char);
    SPRITE_CACHE.set(charId, this.sprites);
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get cx(): number {
    return this.x + this.w / 2;
  }

  get cy(): number {
    return this.y + this.h / 2;
  }

  get speedMult(): number {
    return this.speedT > 0 ? 1.35 : 1;
  }

  get aimDir(): number {
    return aimIndex(this.facing * this.aimDx, this.aimDy);
  }

  hit(dmg: number, ctx: GameCtx): void {
    if (this.invulnT > 0 || this.dead) return;
    if (this.shieldT > 0) {
      // el escudo absorbe un golpe
      this.shieldT = 0;
      this.invulnT = 1.0;
      ctx.audio.pickup();
      ctx.addParticle(new Particle(this.x + this.w / 2, this.y, 0, -60, 0.3, '#7aa0ff', 2));
      return;
    }
    this.hp -= dmg;
    this.invulnT = 1.5;
    ctx.audio.damage();
    ctx.shake(5);
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.deathT = 1.4;
      ctx.audio.explosion();
      ctx.onPlayerDeath();
    }
  }

  update(dt: number, ctx: GameCtx): void {
    const inp = ctx.input;
    this.cooldown = Math.max(0, this.cooldown - dt * 1000);
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.speedT = Math.max(0, this.speedT - dt);
    this.shieldT = Math.max(0, this.shieldT - dt);
    this.fireFlash = Math.max(0, this.fireFlash - dt);
    this.dashT = Math.max(0, this.dashT - dt);
    this.dashCooldownT = Math.max(0, this.dashCooldownT - dt);

    if (this.dead) {
      this.deathT -= dt;
      if (this.fellInPit) {
        // cae visiblemente al pozo durante la animación de muerte
        this.vy = Math.min(this.vy + GRAVITY * dt, MAX_FALL);
        this.y += this.vy * dt;
      }
      this.anim = 'death';
      return;
    }

    // Coyote time: refresh while grounded, then count down after leaving a ledge.
    if (this.onGround) this.coyoteT = COYOTE_TIME;
    else this.coyoteT = Math.max(0, this.coyoteT - dt);
    this.jumpBufferT = Math.max(0, this.jumpBufferT - dt);

    // Crouch (only on the ground)
    this.crouching = inp.isDown('down') && this.onGround;

    // Horizontal movement
    let moveX = 0;
    if (inp.isDown('left')) moveX -= 1;
    if (inp.isDown('right')) moveX += 1;
    const speed = this.char.speed * this.speedMult * (this.crouching ? 0.4 : 1);

    // Dash: short horizontal burst with i-frames and a cooldown.
    if (inp.consume('dash') && this.dashCooldownT <= 0) {
      this.dashDir = moveX !== 0 ? (moveX > 0 ? 1 : -1) : this.facing;
      this.dashT = DASH_DURATION;
      this.dashCooldownT = DASH_COOLDOWN;
      this.invulnT = Math.max(this.invulnT, DASH_IFRAMES);
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 20 + Math.random() * 50;
        ctx.addParticle(
          new Particle(
            this.cx,
            this.cy,
            Math.cos(a) * sp - this.dashDir * 40,
            Math.sin(a) * sp,
            0.22,
            this.char.trim,
            2,
          ),
        );
      }
    }

    if (this.dashT > 0) {
      this.facing = this.dashDir;
      this.vx = this.dashDir * DASH_SPEED;
      // Particle trail behind the dash.
      ctx.addParticle(
        new Particle(
          this.cx - this.dashDir * 4,
          this.y + this.h * 0.65 + (Math.random() - 0.5) * 6,
          -this.dashDir * (25 + Math.random() * 35),
          (Math.random() - 0.5) * 25,
          0.2,
          this.char.trim,
          1,
        ),
      );
    } else if (moveX !== 0) {
      this.vx = moveX * speed;
      this.facing = moveX > 0 ? 1 : -1;
    } else if (this.onGround && ctx.level.spec.ice) {
      // slippery surfaces: slow down gradually instead of stopping dead
      this.vx *= 0.9;
    } else {
      this.vx = 0;
    }

    // Jump buffering + coyote time + doble salto
    if (this.onGround) this.doubleJumpUsed = false;
    if (inp.consume('jump')) {
      if (!this.onGround && this.coyoteT <= 0 && !this.doubleJumpUsed) {
        // Segundo salto en el aire
        this.vy = -this.char.jump * 0.85;
        this.doubleJumpUsed = true;
        this.jumping = true;
        this.jumpCutT = JUMP_MIN_HOLD;
        this.jumpBufferT = 0;
        ctx.audio.jump();
        for (let i = 0; i < 5; i++) {
          ctx.addParticle(new Particle(this.cx, this.y + this.h, (Math.random() - 0.5) * 90, 40 + Math.random() * 40, 0.25, '#e8e0d0', 1));
        }
      } else {
        this.jumpBufferT = JUMP_BUFFER_TIME;
      }
    }
    if (this.jumpBufferT > 0 && (this.onGround || this.coyoteT > 0)) {
      this.vy = -this.char.jump;
      this.onGround = false;
      this.coyoteT = 0;
      this.jumpBufferT = 0;
      this.jumping = true;
      this.jumpCutT = JUMP_MIN_HOLD;
      ctx.audio.jump();
    }

    // Variable jump height: releasing jump before the apex cuts upward speed.
    if (this.jumping) {
      this.jumpCutT = Math.max(0, this.jumpCutT - dt);
      if (this.vy >= 0) {
        this.jumping = false;
      } else if (this.jumpCutT <= 0 && !inp.isDown('jump')) {
        this.vy *= JUMP_CUT_MULT;
        this.jumping = false;
      }
    }

    // Drop through platforms with down + jump
    const dropThrough = inp.isDown('down') && this.onGround && inp.isDown('jump');

    // resolver dirección de apuntado
    let dx = 0;
    let dy = 0;
    if (inp.isDown('right')) dx += 1;
    if (inp.isDown('left')) dx -= 1;
    if (inp.isDown('up')) dy -= 1;
    if (inp.isDown('down')) dy += 1;
    if (dx === 0 && dy === 0) {
      dx = this.facing;
    }
    if (dx !== 0 || dy !== 0) {
      this.aimDx = dx;
      this.aimDy = dy;
    }

    // disparo
    if (inp.isDown('shoot') && this.cooldown <= 0) {
      this.shoot(ctx);
    }

    // Animation state and smooth run cycle
    let nextAnim: PlayerAnim;
    if (this.crouching) nextAnim = 'crouch';
    else if (!this.onGround) nextAnim = 'jump';
    else if (moveX !== 0) nextAnim = 'run';
    else nextAnim = 'idle';

    if (nextAnim !== this.baseAnim) {
      this.baseAnim = nextAnim;
      this.animT = 0;
      if (nextAnim === 'run') this.runFrame = 0;
    }
    this.anim = nextAnim;
    this.animT += dt;

    if (this.anim === 'run') {
      // Advance the run cycle based on actual horizontal speed, preserving phase.
      const speedRatio = clamp(Math.abs(this.vx) / (this.char.speed * this.speedMult), 0, 1.4);
      const frameInterval = RUN_CYCLE_BASE / Math.max(0.35, speedRatio);
      while (this.animT >= frameInterval) {
        this.animT -= frameInterval;
        this.runFrame = (this.runFrame + 1) % 4;
      }
    }

    if (this.invulnT > 0 && Math.floor(this.invulnT * 12) % 2 === 0) {
      this.anim = 'hurt';
    }

    const prevFeet = this.y + this.h;
    moveEntity(this, dt, ctx.level, { dropThrough, centerSupport: true });

    this.resolveMovingPlatforms(prevFeet, dropThrough, ctx);

    // conveyor belts: push the player while standing on the ground row
    if (this.onGround) {
      const groundTop = ctx.level.spec.groundRow * TILE;
      if (Math.abs(this.y + this.h - groundTop) <= TILE) {
        const cxTile = this.cx / TILE;
        for (const c of ctx.level.spec.conveyors ?? []) {
          if (cxTile >= c.x && cxTile < c.x + c.w) {
            this.x += c.dir * 45 * dt;
            break;
          }
        }
      }
    }

    // límite del nivel
    if (this.x < 0) this.x = 0;
    if (this.x + this.w > ctx.level.pixelWidth) this.x = ctx.level.pixelWidth - this.w;

    // caer a un pozo: muere siempre (ignora invulnerabilidad) y se ve caer
    if (this.y > VIEW_H - 30) {
      this.fellInPit = true;
      this.dead = true;
      this.deathT = 1.2;
      this.hp = 0;
      ctx.audio.damage();
      ctx.onPlayerDeath();
    }
  }

  private resolveMovingPlatforms(prevFeet: number, dropThrough: boolean, ctx: GameCtx): void {
    if (dropThrough) return;
    const platforms = ctx.platforms;
    if (!platforms || platforms.length === 0) return;
    const feet = this.y + this.h;
    if (this.vy < 0) return;

    // ride a platform we were standing on at the start of this tick
    for (const p of platforms) {
      const overlapX = this.x + this.w > p.x && this.x < p.x + p.w;
      if (!overlapX) continue;
      if (Math.abs(prevFeet - p.prevY) <= 2) {
        this.x += p.x - p.prevX;
        this.y = p.y - this.h;
        this.vy = 0;
        this.onGround = true;
        return;
      }
    }

    // one-way landing from above
    for (const p of platforms) {
      const overlapX = this.x + this.w > p.x && this.x < p.x + p.w;
      if (!overlapX) continue;
      if (prevFeet <= p.y + 0.5 && feet >= p.y) {
        this.y = p.y - this.h;
        this.vy = 0;
        this.onGround = true;
        return;
      }
    }
  }

  shoot(ctx: GameCtx): void {
    const w = WEAPONS[this.weapon];
    this.cooldown = w.cooldown * this.char.cooldownMult;
    this.fireFlash = 0.08;
    ctx.audio.shoot(this.weapon);

    const idx = this.aimDir;
    const d = AIM_DIRS[idx];
    const crouchOff = this.crouching ? 5 : 0;
    const spriteY = this.y + this.h - this.sprites.h;
    const handX = this.x - 2 + (this.facing === 1 ? d.hx : 16 - d.hx);
    const handY = spriteY + d.hy + crouchOff;

    const fire = (aimIdx: number): void => {
      const dd = AIM_DIRS[aimIdx];
      const vx = this.facing * dd.dx * w.speed;
      const vy = dd.dy * w.speed;
      const mx = handX + this.facing * dd.dx * 6;
      const my = handY + dd.dy * 6;
      ctx.addProjectile(
        new Projectile({
          x: mx - 2,
          y: my - 1,
          vx,
          vy,
          weapon: this.weapon,
          damage: w.damage * this.char.damageMult,
          owner: 'player',
          scale: this.char.projectileScale,
          pierce: this.weapon === 'laser',
          explodeOnHit: this.weapon === 'rocket',
          life: this.weapon === 'flame' ? 0.5 : this.weapon === 'rocket' ? 2.2 : 1.6,
        }),
      );
    };

    if (this.weapon === 'spread') {
      for (const off of [-1, 0, 1]) fire((((idx + off) % 8) + 8) % 8);
    } else if (this.weapon === 'flame') {
      fire(idx);
      fire((((idx + 1) % 8) + 8) % 8);
    } else if (this.weapon === 'grenade') {
      const dd = AIM_DIRS[idx];
      const mx = handX + this.facing * dd.dx * 6;
      const my = handY + dd.dy * 6;
      ctx.addProjectile(
        new Projectile({
          x: mx - 2,
          y: my - 1,
          vx: this.facing * dd.dx * w.speed,
          vy: -200,
          weapon: this.weapon,
          damage: 50 * this.char.damageMult,
          owner: 'player',
          scale: this.char.projectileScale,
          explodeOnHit: true,
          explodeRadius: 60,
          life: 2.5,
          gravity: 900,
        }),
      );
    } else {
      fire(idx);
    }

    ctx.shake(this.weapon === 'rocket' ? 3 : 0.8);
  }

  draw(g: CanvasRenderingContext2D): void {
    const sx = this.x - 2;
    const sy = this.y + this.h - this.sprites.h;
    const spr = this.anim === 'run' ? this.sprites.run[this.runFrame] : this.sprites[this.anim];
    g.save();
    if (this.facing === -1) {
      g.translate(sx + this.sprites.w / 2, sy);
      g.scale(-1, 1);
      g.translate(-this.sprites.w / 2, 0);
    } else {
      g.translate(sx, sy);
    }
    g.imageSmoothingEnabled = false;
    // parpadeo de invulnerabilidad
    if (this.invulnT > 0 && Math.floor(this.invulnT * 14) % 2 === 0 && !this.dead) {
      g.globalAlpha = 0.35;
    }
    g.drawImage(spr, 0, 0);
    g.globalAlpha = 1;
    g.restore();

    // cañón
    if (!this.dead) {
      const crouchOff = this.crouching ? 5 : 0;
      const handX = this.x - 2 + (this.facing === 1 ? AIM_DIRS[this.aimDir].hx : 16 - AIM_DIRS[this.aimDir].hx);
      const handY = sy + AIM_DIRS[this.aimDir].hy + crouchOff;
      g.save();
      drawGunBarrel(g, handX, handY, this.aimDir, this.weapon);
      if (this.fireFlash > 0) {
        const d = AIM_DIRS[this.aimDir];
        const mx = handX + this.facing * d.dx * 6;
        const my = handY + d.dy * 6;
        g.fillStyle = '#ffffff';
        g.fillRect(Math.round(mx - 1), Math.round(my - 1), 2, 2);
      }
      g.restore();
    }
  }
}

function aimIndex(sx: number, sy: number): number {
  let best = 0;
  let bestDot = -Infinity;
  for (let i = 0; i < 8; i++) {
    const d = AIM_DIRS[i];
    const dot = d.dx * sx + d.dy * sy;
    if (dot > bestDot) {
      bestDot = dot;
      best = i;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Enemigos
// ---------------------------------------------------------------------------

interface EnemyStats {
  hp: number;
  w: number;
  h: number;
  contact: number;
  score: number;
  speed: number;
  jump?: number;
}

const ENEMY_STATS: Record<EnemyKind, EnemyStats> = {
  runner: { hp: 20, w: 10, h: 14, contact: 12, score: 100, speed: 55 },
  jumper: { hp: 14, w: 8, h: 8, contact: 10, score: 120, speed: 80, jump: 300 },
  shooter: { hp: 26, w: 10, h: 14, contact: 10, score: 150, speed: 0 },
  flyer: { hp: 16, w: 12, h: 10, contact: 12, score: 140, speed: 70 },
  bat: { hp: 8, w: 8, h: 6, contact: 8, score: 90, speed: 130 },
  brute: { hp: 70, w: 16, h: 20, contact: 20, score: 300, speed: 30 },
  turret: { hp: 40, w: 12, h: 10, contact: 12, score: 250, speed: 0 },
  crawler: { hp: 12, w: 12, h: 7, contact: 10, score: 110, speed: 130 },
  vehicle: { hp: 40, w: 16, h: 10, contact: 16, score: 200, speed: 150 },
  mutant: { hp: 30, w: 12, h: 14, contact: 14, score: 180, speed: 120, jump: 320 },
};

export class Enemy implements Body {
  id = nextId();
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx = 0;
  vy = 0;
  onGround = false;
  hp: number;
  maxHp: number;
  stats: EnemyStats;
  dead = false;
  facing: 1 | -1 = -1;
  t = Math.random() * 2;
  active = false;
  fireT = 0;
  phase = 0;
  spawnX: number;
  spawnY: number;
  deathT = 0;

  constructor(kind: EnemyKind, x: number, y: number) {
    this.kind = kind;
    this.stats = ENEMY_STATS[kind];
    this.w = this.stats.w;
    this.h = this.stats.h;
    this.maxHp = this.stats.hp;
    this.hp = this.maxHp;
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get cx(): number {
    return this.x + this.w / 2;
  }

  get cy(): number {
    return this.y + this.h / 2;
  }

  hit(dmg: number, ctx: GameCtx): void {
    if (this.dead) return;
    this.hp -= dmg;
    for (let i = 0; i < 3; i++) {
      ctx.addParticle(new Particle(this.cx, this.cy, (Math.random() - 0.5) * 100, -40 - Math.random() * 60, 0.2, PAL.blood, 1));
    }
    if (this.hp <= 0) {
      this.dead = true;
      this.deathT = 0.35;
      ctx.addScore(this.stats.score);
      ctx.notify(ENEMY_INFO[this.kind].name + ' eliminado');
      ctx.audio.explosion();
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 100;
        ctx.addParticle(new Particle(this.cx, this.cy, Math.cos(a) * sp, Math.sin(a) * sp, 0.4, i % 2 ? PAL.corruption : '#2a2a38', 2));
      }
    }
  }

  update(dt: number, ctx: GameCtx): void {
    this.t += dt;
    if (this.dead) {
      this.deathT -= dt;
      return;
    }
    // activación por proximidad
    if (!this.active) {
      if (ctx.cameraX + 560 > this.x) this.active = true;
      else return;
    }

    const p = ctx.player;
    const dirToPlayer = p.cx > this.cx ? 1 : -1;

    switch (this.kind) {
      case 'runner':
      case 'brute':
        this.facing = dirToPlayer;
        this.vx = dirToPlayer * this.stats.speed;
        this.move(dt, ctx);
        break;
      case 'crawler':
        this.facing = dirToPlayer;
        this.vx = dirToPlayer * this.stats.speed;
        this.move(dt, ctx, { noPlatform: true });
        break;
      case 'vehicle': {
        this.facing = dirToPlayer;
        this.vx = this.facing * this.stats.speed;
        // turn away if there is a wall right ahead
        const probeX = this.facing === 1 ? this.x + this.w + 1 : this.x - 6;
        if (ctx.level.hitsSolid({ x: probeX, y: this.y, w: 5, h: this.h })) {
          this.facing = this.facing === 1 ? -1 : 1;
          this.vx = this.facing * this.stats.speed;
        }
        this.move(dt, ctx);
        break;
      }
      case 'mutant':
        this.facing = dirToPlayer;
        this.vx = dirToPlayer * this.stats.speed;
        if (this.onGround && this.t % 1.2 < 0.05) {
          this.vy = -(this.stats.jump ?? 320);
        }
        this.move(dt, ctx);
        break;
      case 'jumper':
        this.facing = dirToPlayer;
        this.vx = dirToPlayer * this.stats.speed;
        if (this.onGround && this.t % 1.2 < 0.05) {
          this.vy = -(this.stats.jump ?? 300);
        }
        this.move(dt, ctx);
        break;
      case 'shooter':
        this.facing = dirToPlayer;
        this.vx = 0;
        this.fireT -= dt;
        if (this.fireT <= 0) {
          this.fireT = 1.6;
          this.fireAtPlayer(ctx, 180, 1);
        }
        this.move(dt, ctx);
        break;
      case 'turret':
        this.vx = 0;
        this.fireT -= dt;
        if (this.fireT <= 0) {
          this.fireT = 2.0;
          this.fireAtPlayer(ctx, 220, 3);
        }
        break;
      case 'flyer': {
        // vuela en onda seno hacia el jugador
        this.vx = dirToPlayer * this.stats.speed;
        this.vy = Math.sin(this.t * 3) * 60;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        break;
      }
      case 'bat': {
        // errático
        this.vx = dirToPlayer * this.stats.speed;
        this.vy = Math.sin(this.t * 6) * 90;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        break;
      }
    }

    // contacto con el jugador
    if (!p.dead && rectsOverlap(this.rect, p.rect)) {
      p.hit(this.stats.contact, ctx);
    }

    // fuera de rango: se desactiva
    if (this.x < ctx.cameraX - 200 || this.x > ctx.cameraX + 800) {
      if (this.x < ctx.cameraX - 200) this.active = false;
    }
  }

  private move(dt: number, ctx: GameCtx, opts?: { noPlatform?: boolean }): void {
    // girar en bordes/pozos
    const aheadX = this.facing === 1 ? this.x + this.w + 2 : this.x - 2;
    const feetY = this.y + this.h + 2;
    const aheadTile = ctx.level.tileAt(Math.floor(aheadX / TILE), Math.floor(feetY / TILE));
    if (this.onGround && !ctx.level.isSolidTile(aheadTile) && !ctx.level.isPlatformTile(aheadTile)) {
      this.facing = this.facing === 1 ? -1 : 1;
      this.vx = this.facing * this.stats.speed;
    }
    moveEntity(this, dt, ctx.level, opts);
  }

  private fireAtPlayer(ctx: GameCtx, speed: number, count: number): void {
    const p = ctx.player;
    const ang = Math.atan2(p.cy - this.cy, p.cx - this.cx);
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.18 : 0;
      const a = ang + spread;
      ctx.addProjectile(
        new Projectile({
          x: this.cx - 2,
          y: this.cy - 1,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          weapon: 'normal',
          damage: 10,
          owner: 'enemy',
          life: 3,
        }),
      );
    }
    ctx.audio.shoot('normal');
  }

  draw(g: CanvasRenderingContext2D): void {
    if (!this.active && this.x > this.spawnX + 400) return;
    const frame = Math.floor(this.t * 6) % 2;
    const spr = buildEnemySprite(this.kind, frame);
    g.save();
    g.imageSmoothingEnabled = false;
    if (this.facing === -1) {
      g.translate(this.x + this.w / 2, this.y);
      g.scale(-1, 1);
      g.translate(-this.w / 2, 0);
      g.drawImage(spr, 0, 0, this.w, this.h);
    } else {
      g.drawImage(spr, this.x, this.y, this.w, this.h);
    }
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Jefe
// ---------------------------------------------------------------------------

export class Boss implements Body {
  id = nextId();
  x: number;
  y: number;
  w = 28;
  h = 36;
  vx = 0;
  vy = 0;
  onGround = false;
  hp: number;
  maxHp: number;
  dead = false;
  facing: 1 | -1 = -1;
  t = 0;
  phase = 1;
  fireT = 2;
  active = false;
  finalBoss = false;
  theme: TileTheme;
  name: string;
  deathT = 0;

  constructor(x: number, y: number, theme: TileTheme, name: string, hp: number) {
    this.x = x;
    this.y = y;
    this.theme = theme;
    this.name = name;
    this.maxHp = hp;
    this.hp = hp;
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get cx(): number {
    return this.x + this.w / 2;
  }

  get cy(): number {
    return this.y + this.h / 2;
  }

  hit(dmg: number, ctx: GameCtx): void {
    if (this.dead) return;
    this.hp -= dmg;
    for (let i = 0; i < 3; i++) {
      ctx.addParticle(new Particle(this.cx, this.cy, (Math.random() - 0.5) * 120, -60 - Math.random() * 60, 0.25, PAL.ember, 2));
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.deathT = 1.6;
      ctx.addScore(1000);
      ctx.audio.explosion();
      ctx.shake(10);
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 180;
        ctx.addParticle(new Particle(this.cx, this.cy, Math.cos(a) * sp, Math.sin(a) * sp, 0.8, i % 3 ? PAL.ember : PAL.blood, 2));
      }
      ctx.onBossDefeated();
    }
  }

  update(dt: number, ctx: GameCtx): void {
    this.t += dt;
    if (this.dead) {
      this.deathT -= dt;
      return;
    }
    if (!this.active) {
      if (ctx.cameraX + 560 > this.x) {
        this.active = true;
        ctx.audio.bossRoar();
        ctx.audio.startMusic('boss');
      } else return;
    }

    // fases según vida
    const ratio = this.hp / this.maxHp;
    this.phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;

    const p = ctx.player;
    const dirToPlayer = p.cx > this.cx ? 1 : -1;
    this.facing = dirToPlayer;
    this.vx = dirToPlayer * (28 + this.phase * 8);
    this.fireT -= dt;

    // final boss: occasional leap during phase 2
    if (this.finalBoss && this.phase === 2 && this.onGround && this.t % 3 < 0.1) {
      this.vy = -300;
    }

    moveEntity(this, dt, ctx.level);

    // patrón de ataque por fase
    if (this.fireT <= 0) {
      if (this.finalBoss) {
        if (this.phase === 1) {
          this.fireT = 1.6;
          this.fireFan(ctx, 3, 200);
        } else if (this.phase === 2) {
          this.fireT = 1.2;
          this.fireFan(ctx, 6, 230);
        } else {
          this.fireT = 0.6;
          this.fireFan(ctx, 9, 260);
        }
      } else if (this.phase === 1) {
        this.fireT = 1.4;
        this.fireFan(ctx, 3, 200);
      } else if (this.phase === 2) {
        this.fireT = 1.2;
        this.fireFan(ctx, 5, 230);
      } else {
        this.fireT = 0.8;
        this.fireFan(ctx, 8, 260);
      }
    }

    if (!p.dead && rectsOverlap(this.rect, p.rect)) {
      p.hit(22, ctx);
    }
  }

  private fireFan(ctx: GameCtx, count: number, speed: number): void {
    const p = ctx.player;
    const base = Math.atan2(p.cy - this.cy, p.cx - this.cx);
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * (Math.PI / 10);
      const a = base + spread;
      ctx.addProjectile(
        new Projectile({
          x: this.cx,
          y: this.cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          weapon: 'normal',
          damage: 12,
          owner: 'enemy',
          life: 3,
        }),
      );
    }
    ctx.audio.shoot('spread');
  }

  draw(g: CanvasRenderingContext2D): void {
    const frame = Math.floor(this.t * 3) % 2;
    const spr = buildBossSprite(this.theme, frame);
    g.save();
    g.imageSmoothingEnabled = false;
    if (this.facing === -1) {
      g.translate(this.x + this.w / 2, this.y);
      g.scale(-1, 1);
      g.translate(-this.w / 2, 0);
      g.drawImage(spr, 0, 0, this.w, this.h);
    } else {
      g.drawImage(spr, this.x, this.y, this.w, this.h);
    }
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Pickups
// ---------------------------------------------------------------------------

export class Pickup {
  x: number;
  y: number;
  type: WeaponType | 'speed' | 'shield' | 'life' | 'goldpupusa' | 'bomb';
  t = 0;
  dead = false;
  w = 10;
  h = 10;
  sprite: HTMLCanvasElement;

  constructor(type: Pickup['type'], x: number, y: number) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.sprite = buildPickup(type);
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt: number, ctx: GameCtx): void {
    this.t += dt;
    if (!ctx.player.dead && rectsOverlap(this.rect, ctx.player.rect)) {
      this.apply(ctx);
      this.dead = true;
    }
  }

  apply(ctx: GameCtx): void {
    const p = ctx.player;
    ctx.audio.pickup();
    if (this.type === 'goldpupusa') {
      // score and secret counter are handled by game.ts
      ctx.addPickup('goldpupusa');
    } else if (this.type === 'bomb') {
      ctx.screenClear();
    } else {
      if (this.type === 'life') {
        p.lives = Math.min(5, p.lives + 1);
        ctx.audio.lifeUp();
        ctx.addScore(500);
      } else if (this.type === 'speed') {
        p.speedT = 10;
        ctx.addScore(200);
      } else if (this.type === 'shield') {
        p.shieldT = 12;
        ctx.addScore(200);
      } else {
        p.weapon = this.type;
        ctx.addScore(150);
      }
      ctx.addPickup(this.type);
    }
    for (let i = 0; i < 8; i++) {
      ctx.addParticle(new Particle(this.x + 5, this.y + 5, (Math.random() - 0.5) * 120, -60 - Math.random() * 80, 0.3, '#ffd27a', 1));
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    const bob = Math.sin(this.t * 4) * 2;
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(this.sprite, this.x, this.y + bob);
    g.restore();
  }
}
