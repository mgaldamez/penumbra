// Game — orquestador principal de PENUMBRA.
import { AudioManager } from './audio';
import { CHARACTER_ORDER, CHARACTERS, CharacterId, TILE, VIEW_H, VIEW_W, WEAPONS, WeaponType, rectsOverlap } from './config';
import { Boss, Enemy, GameCtx, MovingPlatform, Particle, Pickup, Player, Projectile } from './entities';
import { Action, InputManager } from './input';
import { LEVELS, Level, LevelSpec } from './level';
import { buildBackground, buildPlayerSprites, buildTileSet, TileTheme } from './sprites';

type GameState =
  | 'title'
  | 'story'
  | 'charSelect'
  | 'instructions'
  | 'playing'
  | 'paused'
  | 'gameOver'
  | 'victory'
  | 'ranking'
  | 'help'
  | 'nameEntry';

interface RankEntry {
  score: number;
  name?: string;
  char: string;
  level: number;
  date: string;
}

const RANK_KEY = 'penumbra.ranking';
const NAME_KEY = 'penumbra.playerName';
const UNLOCK_KEY = 'penumbra.unlockedCadejo';
const KONAMI_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

const STORY_PAGES: { title: string; lines: string[] }[] = [
  {
    title: 'LA LEYENDA DEL CADEJO',
    lines: [
      'En las noches del campo anda un perro de ojos de fuego: el Cadejo.',
      'Son dos. El blanco protege a los buenos. El negro corrompe y persigue.',
      'El Cadejo Negro abrió la Grieta del Sol Negro y desató el Yermo sobre Velmarch.',
    ],
  },
  {
    title: 'LA MISIÓN',
    lines: [
      'La Orden del Alba Muerta mandó a sus tres mejores cazadores a cerrar la grieta.',
      'Cruzá el Panteón de la Mara y la Colonia en Ruinas, vencé a los jefes',
      'y llegá al Sol Negro. Esa es la OPERACIÓN CADEJO.',
    ],
  },
  {
    title: 'LOS CAZADORES',
    lines: [
      'NAYIB — El Comandante: el mero mero, recarga rápido.',
      'LA TENCHIS CÉLIBER — La Pupusera del barrio, rápida y directa (Julio Yúdice).',
      'COCOLITO — El Payaso de todos, aguanta todo (Roberto Alfaro).',
    ],
  },
  {
    title: 'LOS ENEMIGOS',
    lines: [
      'El Bicho — vecino corrompido, te persigue.',
      'El Tacuazín — zarigüeya que salta.',
      'El Cuetero — tirador, dispara de lejos.',
      'El Zope — zopilote que vuela y pica.',
      'El Murciélago — rápido y errático.',
      'El Mero Mero — matón lento y duro.',
      'La Torreta — cristal que escupe ráfagas.',
      'La Salamanquesa — se arrastra bajo y rápido.',
    ],
  },
];

export class Game implements GameCtx {
  // --- GameCtx ---
  level: Level;
  input: InputManager;
  audio: AudioManager;
  projectiles: Projectile[] = [];
  particles: Particle[] = [];
  enemies: Enemy[] = [];
  pickups: Pickup[] = [];
  platforms: MovingPlatform[] = [];
  spikes: { x: number; y: number; w: number; h: number }[] = [];
  boss: Boss | null = null;
  cameraX = 0;

  // --- estado ---
  state: GameState = 'title';
  private returnState: GameState = 'title';
  player: Player;
  score = 0;
  levelIndex = 0;
  selectedChar: CharacterId = 'nayib';
  private bossSpawned = false;
  private storyPage = 0;
  private menuIndex = 0;
  private menuRepeatT = 0;
  private respawnPoint = { x: 0, y: 0 };
  private levelClearT = 0;
  private levelClearing = false;
  private bannerT = 0;
  private bannerText = '';
  private toastT = 0;
  private toastText = '';
  private konami = false;
  private konamiIdx = 0;
  private cadejoUnlocked = false;
  private secretsFound = 0;
  private secretsTotal = 0;
  private shakeT = 0;
  private animT = 0;
  private blinkT = 0;
  private tileSets = new Map<TileTheme, Record<string, HTMLCanvasElement>>();
  private backgrounds = new Map<TileTheme, HTMLCanvasElement>();
  private bgImages = new Map<number, HTMLImageElement>();
  private portraits = new Map<CharacterId, HTMLImageElement>();
  private lastTime = 0;
  private acc = 0;
  private readonly step = 1 / 60;
  private isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  private touchOverlay: HTMLElement | null = null;
  private menuOverlay: HTMLElement | null = null;
  private nameOverlay: HTMLElement | null = null;
  private nameInput: HTMLInputElement | null = null;
  private playerName = '';

  constructor(private g: CanvasRenderingContext2D) {
    this.input = new InputManager();
    this.audio = new AudioManager();
    this.level = new Level(LEVELS[0]);
    this.player = new Player('nayib', { x: 0, y: 0 });
    this.respawnPoint = { ...LEVELS[0].spawn };
    // precargar fondos de nivel generados por IA (fallback a procedural si faltan)
    for (let i = 1; i <= LEVELS.length; i++) {
      const img = new Image();
      const id = i;
      img.onload = () => this.bgImages.set(id, img);
      img.src = './levels/nivel-' + i + '.png';
    }
    // precargar retratos de personajes (fallback a sprite procedural si faltan)
    const portraitIds: CharacterId[] = ['nayib', 'tenchis', 'cocolito', 'cadejo'];
    for (const cid of portraitIds) {
      const img = new Image();
      img.onload = () => this.portraits.set(cid, img);
      img.src = './portraits/' + cid + '.png';
    }
    window.addEventListener('keydown', () => this.audio.unlock(), { once: true });
    try {
      this.cadejoUnlocked = localStorage.getItem(UNLOCK_KEY) === '1';
    } catch {
      /* almacenamiento no disponible */
    }
    window.addEventListener('keydown', (e) => {
      if (e.code === KONAMI_SEQ[this.konamiIdx]) {
        this.konamiIdx++;
        if (this.konamiIdx >= KONAMI_SEQ.length) {
          this.konamiIdx = 0;
          if (this.state === 'title') {
            this.konami = true;
            this.audio.unlock();
            this.audio.pickup();
            this.toastText = '¡CÓDIGO CLÁSICO! 30 VIDAS, CHERO.';
            this.toastT = 2.5;
          }
        }
      } else {
        this.konamiIdx = 0;
      }
    });
    this.audio.startMusic('menu');
    try {
      this.playerName = localStorage.getItem(NAME_KEY) ?? '';
    } catch {
      /* almacenamiento no disponible */
    }
    this.setupNameEntry();
    if (this.isTouch) {
      this.setupTouchOverlay();
      // Pedir pantalla completa al primer toque (gesto de usuario requerido).
      const goFullscreen = (): void => {
        const el = document.documentElement;
        const req = (el as unknown as { requestFullscreen?: () => Promise<void> }).requestFullscreen;
        if (!document.fullscreenElement && req) {
          req.call(el).catch(() => {
            /* no soportado o rechazado */
          });
        }
      };
      window.addEventListener('pointerdown', goFullscreen, { once: true });
      window.addEventListener('touchend', goFullscreen, { once: true });
      // En menús, un tap en cualquier lado equivale a confirmar.
      const canvas = this.g.canvas;
      canvas.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          if (this.state !== 'playing') {
            this.input.setTouch('confirm', true);
            this.input.setTouch('confirm', false);
          }
        },
        { passive: false },
      );
    }
    requestAnimationFrame(this.loop);
  }

  // -------------------------------------------------------------------------
  // Touch controls (DOM overlay sobre el canvas)
  // -------------------------------------------------------------------------
  private setupNameEntry(): void {
    const overlay = document.getElementById('name-entry');
    const input = document.getElementById('name-input') as HTMLInputElement | null;
    const ok = document.getElementById('name-ok');
    if (!overlay || !input) return;
    this.nameOverlay = overlay;
    this.nameInput = input;
    input.value = this.playerName;
    ok?.addEventListener('click', () => this.confirmName());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.confirmName();
      }
    });
  }

  private openNameEntry(): void {
    this.state = 'nameEntry';
    if (this.nameOverlay) this.nameOverlay.classList.add('active');
    if (this.nameInput) {
      if (this.playerName) this.nameInput.value = this.playerName;
      // enfocar tras un tick para que abra el teclado en móvil
      window.setTimeout(() => this.nameInput?.focus(), 60);
    }
    this.audio.pickup();
  }

  private confirmName(): void {
    if (this.state !== 'nameEntry') return;
    const raw = this.nameInput?.value ?? '';
    let clean = raw.trim().toUpperCase().slice(0, 10);
    if (!clean) clean = 'CHERO';
    this.playerName = clean;
    try {
      localStorage.setItem(NAME_KEY, clean);
    } catch {
      /* almacenamiento no disponible */
    }
    if (this.nameOverlay) this.nameOverlay.classList.remove('active');
    this.nameInput?.blur();
    this.audio.unlock();
    this.startRun();
  }

  private setupTouchOverlay(): void {
    const wire = (overlay: HTMLElement): void => {
      overlay.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((el) => {
        const action = el.dataset.action as Action;
        const press = (e: PointerEvent): void => {
          e.preventDefault();
          el.classList.add('pressed');
          this.input.setTouch(action, true);
        };
        const release = (e: PointerEvent): void => {
          e.preventDefault();
          el.classList.remove('pressed');
          this.input.setTouch(action, false);
        };
        el.addEventListener('pointerdown', press);
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
        el.addEventListener('pointerleave', release);
        el.addEventListener('contextmenu', (e) => e.preventDefault());
      });
    };
    const overlay = document.getElementById('touch-controls');
    if (overlay) {
      this.touchOverlay = overlay;
      wire(overlay);
    }
    const menuOverlay = document.getElementById('menu-controls');
    if (menuOverlay) {
      this.menuOverlay = menuOverlay;
      wire(menuOverlay);
    }
  }

  // -------------------------------------------------------------------------
  // GameCtx
  // -------------------------------------------------------------------------
  addProjectile(p: Projectile): void {
    this.projectiles.push(p);
  }
  addParticle(p: Particle): void {
    if (this.particles.length < 400) this.particles.push(p);
  }
  addScore(n: number): void {
    this.score += n;
  }
  notify(text: string): void {
    this.toastText = text;
    this.toastT = 1.4;
  }
  screenClear(): void {
    for (const e of this.enemies) {
      if (!e.dead) e.hit(99999, this);
    }
    if (this.boss && !this.boss.dead) {
      this.boss.hit(150, this);
    }
    this.audio.explosion();
    this.shake(14);
    const cx = this.cameraX + VIEW_W / 2;
    const cy = this.level.spec.groundRow * TILE;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 180;
      this.addParticle(
        new Particle(cx, cy, Math.cos(a) * sp, -80 - Math.random() * 200, 0.7, i % 2 ? '#ff7a2a' : '#d0283a', 2),
      );
    }
    this.notify('¡EL VOLCÁN ERUPCIONÓ!');
  }
  addPickup(type: string): void {
    if ((WEAPONS as Record<string, unknown>)[type]) {
      this.toastText = WEAPONS[type as WeaponType].name + '!';
    } else if (type === 'life') this.toastText = '¡Pupusa! +1 vida';
    else if (type === 'speed') this.toastText = '¡El Pum!';
    else if (type === 'shield') this.toastText = '¡La Coraza!';
    else if (type === 'goldpupusa') {
      this.secretsFound++;
      this.addScore(1000);
      this.toastText = '¡PUPUSA DE ORO! Secreto ' + this.secretsFound + '/' + this.secretsTotal;
      this.toastT = 1.8;
      return;
    }
    this.toastT = 1.6;
  }
  shake(amount: number): void {
    this.shakeT = Math.max(this.shakeT, amount);
  }
  onPlayerDeath(): void {
    this.player.lives -= 1;
    if (this.player.lives <= 0) {
      this.player.lives = 0;
      this.saveScore();
      this.audio.stopMusic();
      this.state = 'gameOver';
    }
  }
  onBossDefeated(): void {
    if (this.levelClearing) return;
    this.levelClearing = true;
    this.levelClearT = 2.0;
    this.addScore(1000);
  }
  onLevelComplete(): void {
    // usado por jefe: progresión
  }

  // -------------------------------------------------------------------------
  // Carga de nivel
  // -------------------------------------------------------------------------
  private loadLevel(index: number): void {
    this.levelIndex = index;
    const spec: LevelSpec = LEVELS[index];
    this.level = new Level(spec);
    this.projectiles = [];
    this.enemies = [];
    this.pickups = [];
    this.platforms = (spec.movingPlatforms ?? []).map(
      (mp) => new MovingPlatform(mp.x * TILE, mp.y * TILE, mp.w * TILE, 8, mp.axis, mp.range, mp.speed),
    );
    this.spikes = (spec.spikes ?? []).map((s) => ({
      x: s.x * TILE,
      y: s.y * TILE + TILE / 2,
      w: TILE,
      h: TILE / 2,
    }));
    this.particles = [];
    this.boss = null;
    this.bossSpawned = false;
    this.levelClearing = false;
    this.levelClearT = 0;
    this.secretsFound = 0;
    this.secretsTotal = spec.pickups.filter((p) => p.type === 'goldpupusa').length;
    this.respawnPoint = { ...spec.spawn };
    this.player = new Player(this.selectedChar, { ...spec.spawn });
    this.cameraX = 0;

    // enemigos
    for (const s of spec.enemies) {
      const e = new Enemy(s.kind, s.x * TILE, 0);
      e.y = (s.y !== undefined ? s.y * TILE : spec.groundRow * TILE) - e.h;
      this.enemies.push(e);
    }
    // pickups
    for (const p of spec.pickups) {
      this.pickups.push(new Pickup(p.type, p.x * TILE, p.y * TILE));
    }

    this.bannerText = `NIVEL ${spec.id} — ${spec.name}`;
    this.bannerT = 2.6;
    this.audio.startMusic('level');
  }

  private startRun(): void {
    this.score = 0;
    this.loadLevel(0);
    if (this.konami) this.player.lives = 30;
    this.state = 'playing';
    this.audio.startMusic('level');
    this.toastText = this.player.char.catchphrase;
    this.toastT = 2.0;
  }

  // -------------------------------------------------------------------------
  // Bucle
  // -------------------------------------------------------------------------
  private loop = (t: number): void => {
    const dt = Math.min(0.1, (t - this.lastTime) / 1000 || 0);
    this.lastTime = t;
    this.acc += dt;
    this.input.syncGamepad();
    while (this.acc >= this.step) {
      this.update(this.step);
      // los eventos de borde (jump, confirm) se limpian solo despues de un update:
      // en pantallas de 120Hz+ hay frames de render sin paso fijo y endFrame() los perdería
      this.input.endFrame();
      this.acc -= this.step;
    }
    // Mostrar los controles táctiles solo mientras se juega.
    if (this.touchOverlay) {
      this.touchOverlay.classList.toggle('active', this.state === 'playing');
    }
    if (this.menuOverlay) {
      this.menuOverlay.classList.toggle('active', this.state === 'title' || this.state === 'charSelect');
    }
    if (this.nameOverlay) {
      this.nameOverlay.classList.toggle('active', this.state === 'nameEntry');
    }
    this.render();
    requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.animT += dt;
    this.blinkT += dt;
    this.toastT = Math.max(0, this.toastT - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.shakeT = Math.max(0, this.shakeT - dt * 60);

    // help overlay toggles from any state and pauses gameplay
    const wasHelp = this.state === 'help';
    if (this.input.consume('help')) {
      if (wasHelp) {
        this.state = this.returnState;
      } else {
        this.returnState = this.state;
        this.state = 'help';
      }
    }
    if (this.state === 'help' && (this.input.drain('pause') || this.input.drain('confirm'))) {
      this.state = this.returnState;
    }

    switch (this.state) {
      case 'title':
        this.menuRepeatT = Math.max(0, this.menuRepeatT - dt);
        if (this.menuRepeatT <= 0) {
          if (this.input.isDown('up')) {
            this.menuIndex = (this.menuIndex + 3) % 4;
            this.menuRepeatT = 0.16;
            this.audio.unlock();
            this.audio.pickup();
          } else if (this.input.isDown('down')) {
            this.menuIndex = (this.menuIndex + 1) % 4;
            this.menuRepeatT = 0.16;
            this.audio.unlock();
            this.audio.pickup();
          }
        }
        if (this.input.drain('confirm')) {
          this.audio.unlock();
          this.audio.pickup();
          switch (this.menuIndex) {
            case 0:
              this.storyPage = 0;
              this.state = 'story';
              break;
            case 1:
              this.returnState = 'title';
              this.state = 'help';
              break;
            case 2:
              this.state = 'ranking';
              break;
            case 3:
              this.audio.setMuted(!this.audio.isMuted());
              break;
          }
        }
        break;
      case 'story':
        if (this.input.drain('confirm')) {
          this.storyPage++;
          if (this.storyPage >= STORY_PAGES.length) {
            this.storyPage = 0;
            this.state = 'charSelect';
          }
        }
        if (this.input.drain('pause')) {
          this.storyPage = 0;
          this.state = 'charSelect';
        }
        break;
      case 'charSelect':
        this.menuRepeatT = Math.max(0, this.menuRepeatT - dt);
        if (this.menuRepeatT <= 0) {
          if (this.input.isDown('left')) {
            this.selectedChar = cycleChar(this.selectedChar, -1, this.getSelectableChars());
            this.menuRepeatT = 0.16;
            this.audio.pickup();
          } else if (this.input.isDown('right')) {
            this.selectedChar = cycleChar(this.selectedChar, 1, this.getSelectableChars());
            this.menuRepeatT = 0.16;
            this.audio.pickup();
          }
        }
        if (this.input.drain('confirm')) {
          this.audio.unlock();
          this.audio.pickup();
          this.openNameEntry();
          break;
        }
        if (this.input.drain('down')) {
          this.state = 'instructions';
        }
        break;
      case 'instructions':
        if (this.input.drain('confirm') || this.input.drain('pause')) {
          this.state = 'charSelect';
        }
        break;
      case 'playing':
        this.updatePlaying(dt);
        break;
      case 'paused':
        if (this.input.drain('pause')) this.state = 'playing';
        break;
      case 'gameOver':
      case 'victory':
        if (this.input.drain('confirm')) this.state = 'ranking';
        break;
      case 'ranking':
        if (this.input.drain('confirm')) this.state = 'title';
        break;
    }

    // silencio global (tecla M)
    if (this.input.drain('mute')) {
      this.audio.unlock();
      this.audio.setMuted(!this.audio.isMuted());
    }
  }

  private updatePlaying(dt: number): void {
    if (this.input.drain('pause')) {
      this.state = 'paused';
      return;
    }

    // disparo del jefe al cruzar el trigger
    if (!this.bossSpawned && this.player.x >= this.level.spec.bossTriggerX) {
      this.spawnBoss();
    }

    // checkpoints
    for (const cp of this.level.spec.checkpoints) {
      if (this.player.x >= cp.x && this.respawnPoint.x < cp.x) {
        this.respawnPoint = { ...cp };
        this.toastText = 'Checkpoint: ya estás a salvo, chero.';
        this.toastT = 1.4;
        this.audio.pickup();
      }
    }

    // si el jugador murió, esperar la animación y respawnear
    if (this.player.dead && this.player.deathT <= 0) {
      this.respawn();
    }

    for (const p of this.platforms) p.update(dt);
    this.player.update(dt, this);

    // pinchos: daño al solaparse con el AABB del jugador
    if (!this.player.dead) {
      const pr = this.player.rect;
      for (const s of this.spikes) {
        if (rectsOverlap(pr, { x: s.x + 1, y: s.y + 1, w: s.w - 2, h: s.h - 1 })) {
          this.player.hit(15, this);
        }
      }
    }

    // actualizar entidades
    for (const e of this.enemies) e.update(dt, this);
    if (this.boss) this.boss.update(dt, this);
    for (const p of this.projectiles) p.update(dt, this);
    for (const p of this.pickups) p.update(dt, this);
    for (const p of this.particles) p.update(dt);

    // limpieza
    this.enemies = this.enemies.filter((e) => !(e.dead && e.deathT <= 0));
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.pickups = this.pickups.filter((p) => !p.dead);
    this.particles = this.particles.filter((p) => !p.dead);

    // progresión tras vencer al jefe
    if (this.levelClearing) {
      this.levelClearT -= dt;
      if (this.levelClearT <= 0) {
        if (this.levelIndex < LEVELS.length - 1) {
          this.loadLevel(this.levelIndex + 1);
        } else {
          this.saveScore();
          this.cadejoUnlocked = true;
          try {
            localStorage.setItem(UNLOCK_KEY, '1');
          } catch {
            /* almacenamiento no disponible */
          }
          this.state = 'victory';
          this.audio.stopMusic();
        }
      }
    }

    // cámara
    const target = this.player.x + this.player.w / 2 - VIEW_W / 2;
    const maxCam = this.level.pixelWidth - VIEW_W;
    this.cameraX = Math.max(0, Math.min(maxCam, target));

    // victoria alternativa: llegar al final sin jefe (por si acaso)
    if (this.player.x >= this.level.pixelWidth - 24 && !this.bossSpawned) {
      this.spawnBoss();
    }
  }

  private spawnBoss(): void {
    this.bossSpawned = true;
    const spec = this.level.spec;
    const name = spec.bossName;
    const hp = spec.id === 10 ? 1000 : 260 + spec.id * 80;
    this.boss = new Boss(spec.bossX * TILE, spec.groundRow * TILE - 36, spec.theme, name, hp);
    this.boss.finalBoss = spec.id === 10;
    this.toastText = '¡JEFE! ' + name;
    this.toastT = 2.5;
    this.audio.bossRoar();
    this.audio.startMusic('boss');
  }

  private respawn(): void {
    const lives = this.player.lives;
    const weapon = this.player.weapon;
    this.player = new Player(this.selectedChar, { ...this.respawnPoint });
    this.player.lives = lives;
    this.player.weapon = weapon;
    this.player.invulnT = 2.0;
    this.cameraX = Math.max(0, this.respawnPoint.x - VIEW_W / 2);
  }

  // -------------------------------------------------------------------------
  // Ranking
  // -------------------------------------------------------------------------
  private saveScore(): void {
    try {
      const list = this.loadRanking();
      list.push({
        score: this.score,
        name: this.playerName || 'CHERO',
        char: this.selectedChar,
        level: this.levelIndex + 1,
        date: new Date().toLocaleDateString(),
      });
      list.sort((a, b) => b.score - a.score);
      localStorage.setItem(RANK_KEY, JSON.stringify(list.slice(0, 10)));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  private loadRanking(): RankEntry[] {
    try {
      const raw = localStorage.getItem(RANK_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as RankEntry[];
    } catch {
      return [];
    }
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  private render(): void {
    const g = this.g;
    g.imageSmoothingEnabled = false;
    g.save();
    if (this.shakeT > 0) {
      g.translate((Math.random() - 0.5) * this.shakeT, (Math.random() - 0.5) * this.shakeT);
    }

    switch (this.state) {
      case 'title':
        this.drawTitle();
        break;
      case 'story':
        this.drawStory();
        break;
      case 'charSelect':
      case 'nameEntry':
        this.drawCharSelect();
        break;
      case 'instructions':
        this.drawInstructions();
        break;
      case 'playing':
      case 'paused':
        this.drawWorld();
        if (this.state === 'paused') this.drawPause();
        break;
      case 'gameOver':
        this.drawWorld();
        this.drawGameOver();
        break;
      case 'victory':
        this.drawWorld();
        this.drawVictory();
        break;
      case 'ranking':
        this.drawRanking();
        break;
      case 'help':
        this.drawHelp();
        break;
    }
    g.restore();
  }

  private drawWorld(): void {
    const g = this.g;
    const theme = this.level.spec.theme;

    // fondo: imagen del nivel (IA) si está cargada, si no, procedural
    const bgImg = this.bgImages.get(this.level.spec.id);
    if (bgImg) {
      g.drawImage(bgImg, 0, 0, VIEW_W, VIEW_H);
    } else {
      let bg = this.backgrounds.get(theme);
      if (!bg) {
        bg = buildBackground(theme, VIEW_W, VIEW_H);
        this.backgrounds.set(theme, bg);
      }
      g.drawImage(bg, 0, 0);
    }

    const camX = Math.round(this.cameraX);
    g.save();
    g.translate(-camX, 0);

    // oscurecer los pozos para que se lean como vacío (no el suelo del fondo)
    const groundY = this.level.spec.groundRow * TILE;
    for (const [a, b] of this.level.spec.pits) {
      const px = a * TILE;
      const pw = (b - a + 1) * TILE;
      if (px + pw >= camX && px <= camX + VIEW_W) {
        g.fillStyle = '#030208';
        g.fillRect(px, groundY, pw, VIEW_H - groundY);
      }
    }

    // tiles
    let tiles = this.tileSets.get(theme);
    if (!tiles) {
      tiles = buildTileSet(theme);
      this.tileSets.set(theme, tiles);
    }
    const x0 = Math.max(0, Math.floor(camX / TILE));
    const x1 = Math.min(this.level.width - 1, x0 + Math.ceil(VIEW_W / TILE) + 1);
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = 0; ty < this.level.height; ty++) {
        const c = this.level.grid[ty][tx];
        if (c === '.') continue;
        const spr = tiles[c];
        if (spr) g.drawImage(spr, tx * TILE, ty * TILE);
      }
    }

    // plataformas móviles
    for (const p of this.platforms) {
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      g.fillStyle = '#2c3340';
      g.fillRect(px, py, p.w, p.h);
      g.fillStyle = '#4a5568';
      g.fillRect(px, py, p.w, Math.max(2, p.h - 3));
      g.fillStyle = '#8a93a6';
      g.fillRect(px, py, p.w, 2);
    }

    // pinchos
    for (const s of this.spikes) {
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      g.fillStyle = '#d0283a';
      const half = s.w / 2;
      g.beginPath();
      g.moveTo(sx, sy + s.h);
      g.lineTo(sx + half / 2, sy);
      g.lineTo(sx + half, sy + s.h);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(sx + half, sy + s.h);
      g.lineTo(sx + half + half / 2, sy);
      g.lineTo(sx + s.w, sy + s.h);
      g.closePath();
      g.fill();
    }

    // pickups
    for (const p of this.pickups) p.draw(g);
    // enemigos
    for (const e of this.enemies) e.draw(g);
    // jefe
    if (this.boss) this.boss.draw(g);
    // jugador
    this.player.draw(g);
    // proyectiles
    for (const p of this.projectiles) p.draw(g);
    // partículas
    for (const p of this.particles) p.draw(g);

    g.restore();

    this.drawHUD();
    this.drawBanners();
  }

  private drawHUD(): void {
    const g = this.g;
    const p = this.player;
    g.textBaseline = 'top';

    // vidas (corazones) — hasta 5 corazones, y contador si hay más
    const shown = Math.min(5, Math.max(0, p.lives));
    g.fillStyle = '#e0405a';
    for (let i = 0; i < shown; i++) {
      drawHeart(g, 8 + i * 14, 8, 5);
    }
    if (p.lives > 5) {
      g.fillStyle = '#e0405a';
      g.font = 'bold 9px monospace';
      g.fillText('x' + p.lives, 8 + shown * 14 + 2, 8);
    }

    // barra de HP
    const hpW = 60;
    g.fillStyle = '#0d0a16';
    g.fillRect(8, 18, hpW, 6);
    g.fillStyle = '#e0405a';
    g.fillRect(8, 18, (p.hp / p.maxHp) * hpW, 6);
    g.strokeStyle = '#4a4458';
    g.strokeRect(7.5, 17.5, hpW + 1, 7);

    // escudo activo
    if (p.shieldT > 0) {
      g.fillStyle = '#7aa0ff';
      g.fillRect(8, 26, hpW, 2);
    }

    // arma
    g.fillStyle = WEAPONS[p.weapon].color;
    g.fillRect(8, 33, 8, 8);
    g.fillStyle = '#e8e0d0';
    g.font = '8px monospace';
    g.fillText(WEAPONS[p.weapon].name.toUpperCase(), 20, 33);

    // puntuación y nivel (arriba derecha)
    g.fillStyle = '#e8e0d0';
    g.font = 'bold 10px monospace';
    g.textAlign = 'right';
    g.fillText('PUNTOS ' + String(this.score).padStart(6, '0'), VIEW_W - 8, 8);
    g.fillText('NIVEL ' + this.level.spec.id, VIEW_W - 8, 20);
    g.textAlign = 'left';

    // barra de vida del jefe
    if (this.boss && this.boss.active && !this.boss.dead) {
      const bw = 120;
      const bx = VIEW_W / 2 - bw / 2;
      g.fillStyle = '#0d0a16';
      g.fillRect(bx, 8, bw, 7);
      g.fillStyle = '#d0283a';
      g.fillRect(bx, 8, (this.boss.hp / this.boss.maxHp) * bw, 7);
      g.strokeStyle = '#4a4458';
      g.strokeRect(bx - 0.5, 7.5, bw + 1, 8);
      g.fillStyle = '#e8e0d0';
      g.font = '7px monospace';
      g.textAlign = 'center';
      g.fillText(this.boss.name, VIEW_W / 2, 17);
      g.textAlign = 'left';
    }
  }

  private drawBanners(): void {
    const g = this.g;
    if (this.bannerT > 0) {
      const a = Math.min(1, this.bannerT);
      g.globalAlpha = a;
      g.fillStyle = '#0d0a16';
      g.fillRect(0, VIEW_H / 2 - 20, VIEW_W, 40);
      g.fillStyle = '#ffb347';
      g.font = 'bold 14px monospace';
      g.textAlign = 'center';
      g.fillText(this.bannerText, VIEW_W / 2, VIEW_H / 2 - 7);
      g.fillStyle = '#e8e0d0';
      g.font = '9px monospace';
      g.fillText('¡SOBREVIVE!', VIEW_W / 2, VIEW_H / 2 + 8);
      g.textAlign = 'left';
      g.globalAlpha = 1;
    }
    if (this.toastT > 0) {
      const a = Math.min(1, this.toastT);
      g.globalAlpha = a;
      g.fillStyle = '#e8c860';
      g.font = 'bold 10px monospace';
      g.textAlign = 'center';
      g.fillText(this.toastText, VIEW_W / 2, VIEW_H - 24);
      g.textAlign = 'left';
      g.globalAlpha = 1;
    }
  }

  // -------------------------------------------------------------------------
  // Pantallas
  // -------------------------------------------------------------------------
  private drawBgImage(levelId: number, dim: number): void {
    const g = this.g;
    const img = this.bgImages.get(levelId);
    if (img) {
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, VIEW_W, VIEW_H);
    } else {
      g.fillStyle = '#06050a';
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    g.fillStyle = 'rgba(6,5,10,' + dim + ')';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  private drawTitle(): void {
    const g = this.g;
    this.drawBgImage(1, 0.6);
    // título
    g.textAlign = 'center';
    g.fillStyle = '#7a3cff';
    g.font = 'bold 30px monospace';
    g.fillText('PENUMBRA', VIEW_W / 2, 96);
    g.fillStyle = '#ffb347';
    g.font = 'bold 11px monospace';
    g.fillText('— OPERACIÓN CADEJO —', VIEW_W / 2, 122);
    g.fillStyle = '#8a8a98';
    g.font = '8px monospace';
    g.fillText('Cazá al Cadejo Negro y cerrá la Grieta del Sol Negro.', VIEW_W / 2, 138);

    // menú
    const items = ['JUGAR', 'AYUDA', 'RANKING', 'SONIDO: ' + (this.audio.isMuted() ? 'NO' : 'SÍ')];
    const startY = 168;
    for (let i = 0; i < items.length; i++) {
      const y = startY + i * 20;
      if (i === this.menuIndex) {
        g.fillStyle = '#1a1430';
        g.fillRect(VIEW_W / 2 - 74, y - 12, 148, 18);
        g.strokeStyle = '#ffb347';
        g.strokeRect(VIEW_W / 2 - 74, y - 12, 148, 18);
        g.fillStyle = '#ffd27a';
        g.font = 'bold 12px monospace';
        g.fillText('▶ ' + items[i], VIEW_W / 2, y);
      } else {
        g.fillStyle = '#8a8a98';
        g.font = '12px monospace';
        g.fillText(items[i], VIEW_W / 2, y);
      }
    }

    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillStyle = '#e8e0d0';
      g.font = '9px monospace';
      g.fillText('↑ ↓ para elegir · ENTER para confirmar', VIEW_W / 2, VIEW_H - 24);
    }
    g.textAlign = 'left';
  }

  private drawStory(): void {
    const g = this.g;
    const page = STORY_PAGES[Math.min(this.storyPage, STORY_PAGES.length - 1)];
    const storyBg = [1, 10, 2, 8][Math.min(this.storyPage, 3)];
    this.drawBgImage(storyBg, 0.72);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 14px monospace';
    g.fillText(page.title, VIEW_W / 2, 22);
    g.textAlign = 'left';
    g.fillStyle = '#e8e0d0';
    const bestiary = this.storyPage === 3;
    g.font = `${bestiary ? 8 : 10}px monospace`;
    const lineH = bestiary ? 12 : 16;
    page.lines.forEach((ln, i) => g.fillText(ln, 14, 50 + i * lineH));
    g.textAlign = 'center';
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillStyle = '#e8e0d0';
      g.font = '10px monospace';
      const prompt = this.storyPage >= 3 ? 'ENTER para elegir cazador' : 'ENTER para seguir · ESC para saltar';
      g.fillText(prompt, VIEW_W / 2, VIEW_H - 14);
    }
    g.textAlign = 'left';
  }

  private drawCharSelect(): void {
    const g = this.g;
    this.drawBgImage(1, 0.65);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 14px monospace';
    g.fillText('ELIGE TU CAZADOR', VIEW_W / 2, 20);

    const chs = this.getSelectableChars();
    const boxW = chs.length > 3 ? 90 : 80;
    for (let i = 0; i < chs.length; i++) {
      const cx = VIEW_W / 2 + (i - (chs.length - 1) / 2) * 100;
      const sel = chs[i] === this.selectedChar;
      if (sel) {
        g.fillStyle = '#1a1430';
        g.fillRect(cx - boxW / 2, 30, boxW, 160);
        g.strokeStyle = '#ffb347';
        g.strokeRect(cx - boxW / 2, 30, boxW, 160);
      }
      const char = CHARACTERS[chs[i]];
      // retrato: imagen IA si está cargada, si no, sprite procedural
      const portrait = this.portraits.get(chs[i]);
      g.imageSmoothingEnabled = false;
      if (portrait) {
        g.drawImage(portrait, cx - 24, 38, 48, 64);
      } else {
        const spr = charSprites(chs[i]);
        g.drawImage(spr.idle, cx - 8, 40);
      }
      g.fillStyle = '#e8e0d0';
      g.font = 'bold 10px monospace';
      g.fillText(char.name, cx, 106);
      g.fillStyle = '#a06bff';
      g.font = '8px monospace';
      g.fillText(char.title, cx, 117);
      g.fillStyle = '#8a8a98';
      g.font = '7px monospace';
      // descripción en varias líneas
      const lines = wrapText(char.desc, 12);
      lines.forEach((ln, j) => g.fillText(ln, cx, 128 + j * 9));
      // frase célebre
      g.fillStyle = '#ffd27a';
      g.font = 'bold 7px monospace';
      g.fillText(char.catchphrase, cx, 128 + lines.length * 9 + 4);
    }
    g.fillStyle = '#e8e0d0';
    g.font = '9px monospace';
    g.fillText('← → para elegir · ENTER para empezar · ↓ instrucciones', VIEW_W / 2, VIEW_H - 14);
    g.textAlign = 'left';
  }

  private drawInstructions(): void {
    const g = this.g;
    g.fillStyle = '#06050a';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 14px monospace';
    g.font = 'bold 11px monospace';
    g.fillText('¡Qué ondas, chero! Estos son los controles:', VIEW_W / 2, 14);
    g.textAlign = 'left';
    g.fillStyle = '#e8e0d0';
    g.font = '10px monospace';
    const lines = [
      '← → / A D ....... moverse',
      'ESPACIO / Z ...... saltar',
      '↓ / S ............ agacharse',
      '↑ / W ............ apuntar arriba',
      'X / J / K ........ disparar',
      'SHIFT / C ........ dash (esquiva)',
      'P / ESC .......... pausa',
      'M ................ silenciar sonido',
      'F1 / H ........... ayuda',
      '',
      '5 ARMAS: recógelas en el camino.',
      'ESCUDO absorbe un golpe. VELOCIDAD corre más.',
      '3 VIDAS. No caigas a los pozos.',
    ];
    lines.forEach((ln, i) => g.fillText(ln, 40, 38 + i * 14));
    g.textAlign = 'center';
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillStyle = '#e8e0d0';
      g.fillText('ENTER para volver', VIEW_W / 2, VIEW_H - 14);
    }
    g.textAlign = 'left';
  }

  private drawHelp(): void {
    const g = this.g;
    g.fillStyle = 'rgba(6,5,10,0.9)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 14px monospace';
    g.fillText('¡QUÉ ONDAS, CHERO!', VIEW_W / 2, 16);

    g.textAlign = 'left';
    g.fillStyle = '#ffb347';
    g.font = 'bold 10px monospace';
    g.fillText('CONTROLES', 32, 38);
    g.fillStyle = '#e8e0d0';
    g.font = '10px monospace';
    const controls = [
      '← → / A D ..... moverse',
      'ESPACIO / Z .... saltar',
      '↓ / S .......... agacharse',
      '↑ / W .......... apuntar arriba',
      'X / J / K ...... disparar',
      'SHIFT / C ...... dash (esquiva)',
      'P / ESC ........ pausa',
      'M .............. silenciar',
      'F1 / H ......... esta ayuda',
    ];
    controls.forEach((ln, i) => g.fillText(ln, 32, 52 + i * 12));

    g.fillStyle = '#ffb347';
    g.font = 'bold 10px monospace';
    g.fillText('LA LEYENDA', 32, 170);
    g.fillStyle = '#e8e0d0';
    g.font = '9px monospace';
    g.fillText('El Cadejo Negro abrió la Grieta del Sol Negro y desató el Yermo.', 24, 186);
    g.fillText('La Operación Cadejo: cazalo y cerrá la grieta.', 24, 200);
    g.fillText('— El Cadejo blanco te guía, chero.', 24, 214);

    g.textAlign = 'center';
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillStyle = '#e8e0d0';
      g.font = '10px monospace';
      g.fillText('F1 / H o ENTER para volver', VIEW_W / 2, VIEW_H - 14);
    }
    g.textAlign = 'left';
  }

  private drawPause(): void {
    const g = this.g;
    g.fillStyle = 'rgba(6,5,10,0.7)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#e8e0d0';
    g.font = 'bold 18px monospace';
    g.fillText('PUCHICA, PAUSA.', VIEW_W / 2, VIEW_H / 2 - 30);
    g.font = '10px monospace';
    g.fillText('P / ESC para continuar', VIEW_W / 2, VIEW_H / 2);
    g.fillText('M para ' + (this.audio.isMuted() ? 'activar sonido' : 'silenciar'), VIEW_W / 2, VIEW_H / 2 + 14);
    g.textAlign = 'left';
  }

  private drawGameOver(): void {
    const g = this.g;
    g.fillStyle = 'rgba(6,5,10,0.78)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#d0283a';
    g.font = 'bold 22px monospace';
    g.fillText('¡TE PISARON, CIPOTE!', VIEW_W / 2, VIEW_H / 2 - 34);
    g.fillStyle = '#e8e0d0';
    g.font = '11px monospace';
    g.fillText('PUNTOS: ' + this.score, VIEW_W / 2, VIEW_H / 2 - 6);
    g.fillText('Secretos: ' + this.secretsFound + '/' + this.secretsTotal, VIEW_W / 2, VIEW_H / 2 + 10);
    g.fillText('Perdiste los tres corazones...', VIEW_W / 2, VIEW_H / 2 + 26);
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillText('ENTER para ver el ranking', VIEW_W / 2, VIEW_H / 2 + 46);
    }
    g.textAlign = 'left';
  }

  private drawVictory(): void {
    const g = this.g;
    g.fillStyle = 'rgba(6,5,10,0.8)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 24px monospace';
    g.fillText('¡QUÉ CHIVO!', VIEW_W / 2, VIEW_H / 2 - 50);
    g.fillStyle = '#e8e0d0';
    g.font = '11px monospace';
    g.fillText('Cerraste la Grieta del Sol Negro.', VIEW_W / 2, VIEW_H / 2 - 26);
    g.fillText("El Yermo se echa pa' atrás... por ahora.", VIEW_W / 2, VIEW_H / 2 - 14);
    g.fillText('PUNTOS: ' + this.score, VIEW_W / 2, VIEW_H / 2 + 2);
    g.fillText('Secretos: ' + this.secretsFound + '/' + this.secretsTotal, VIEW_W / 2, VIEW_H / 2 + 16);
    if (this.cadejoUnlocked) {
      g.fillStyle = '#ffb347';
      g.fillText('¡Desbloqueaste a EL CADEJO BLANCO!', VIEW_W / 2, VIEW_H / 2 + 30);
      g.fillStyle = '#e8e0d0';
    }
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillText('ENTER para ver el ranking', VIEW_W / 2, VIEW_H / 2 + 50);
    }
    g.textAlign = 'left';
  }

  private drawRanking(): void {
    const g = this.g;
    g.fillStyle = '#06050a';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffb347';
    g.font = 'bold 16px monospace';
    g.fillText('RANKING LOCAL', VIEW_W / 2, 16);
    g.textAlign = 'left';
    const list = this.loadRanking();
    if (list.length === 0) {
      g.fillStyle = '#8a8a98';
      g.textAlign = 'center';
      g.font = '10px monospace';
      g.fillText('Aún no hay héroes registrados.', VIEW_W / 2, VIEW_H / 2);
    } else {
      g.fillStyle = '#8a8a98';
      g.font = '8px monospace';
      g.fillText('N°', 14, 30);
      g.fillText('NOMBRE', 40, 30);
      g.fillText('PUNTOS', 132, 30);
      g.fillText('CAZADOR', 210, 30);
      g.fillText('NIVEL', 320, 30);
      g.fillText('FECHA', 372, 30);
      g.font = '9px monospace';
      for (let i = 0; i < Math.min(10, list.length); i++) {
        const e = list[i];
        const y = 48 + i * 16;
        g.fillStyle = i === 0 ? '#ffd27a' : '#e8e0d0';
        g.fillText(`${i + 1}.`, 14, y);
        g.fillText((e.name || 'CHERO').padEnd(10).slice(0, 10), 40, y);
        g.fillText(String(e.score).padStart(6, '0'), 132, y);
        g.fillText(e.char.toUpperCase(), 210, y);
        g.fillText('N' + e.level, 320, y);
        g.fillText(e.date, 372, y);
      }
    }
    g.textAlign = 'center';
    if (Math.floor(this.blinkT * 2) % 2 === 0) {
      g.fillStyle = '#e8e0d0';
      g.fillText('ENTER para volver', VIEW_W / 2, VIEW_H - 14);
    }
    g.textAlign = 'left';
  }
  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------
  private getSelectableChars(): CharacterId[] {
    const chs: CharacterId[] = [...CHARACTER_ORDER];
    if (this.cadejoUnlocked) chs.push('cadejo');
    return chs;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function cycleChar(c: CharacterId, dir: number, list: CharacterId[]): CharacterId {
  const i = list.indexOf(c);
  const n = (i + dir + list.length) % list.length;
  return list[n];
}

function drawHeart(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.beginPath();
  g.moveTo(x + s / 2, y + s);
  g.lineTo(x, y + s / 3);
  g.arc(x + s / 4, y + s / 4, s / 4, Math.PI, 0);
  g.arc(x + (3 * s) / 4, y + s / 4, s / 4, Math.PI, 0);
  g.lineTo(x + s, y + s / 3);
  g.lineTo(x + s / 2, y + s);
  g.fill();
}

const charSpriteCache = new Map<CharacterId, ReturnType<typeof buildPlayerSprites>>();
function charSprites(id: CharacterId): ReturnType<typeof buildPlayerSprites> {
  let s = charSpriteCache.get(id);
  if (!s) {
    s = buildPlayerSprites(CHARACTERS[id]);
    charSpriteCache.set(id, s);
  }
  return s;
}

function wrapText(text: string, maxLen: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxLen) {
      lines.push(cur.trim());
      cur = w;
    } else {
      cur += ' ' + w;
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
