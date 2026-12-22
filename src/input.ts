// InputManager — keyboard, gamepad and touch input.

export type Action =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'shoot'
  | 'dash'
  | 'pause'
  | 'confirm'
  | 'mute'
  | 'help';

const KEYMAP: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyX: 'shoot',
  KeyJ: 'shoot',
  KeyK: 'shoot',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyC: 'dash',
  KeyM: 'mute',
  F1: 'help',
  KeyH: 'help',
  Enter: 'confirm',
  KeyP: 'pause',
  Escape: 'pause',
};

const ALL_ACTIONS: Action[] = [
  'left',
  'right',
  'up',
  'down',
  'jump',
  'shoot',
  'dash',
  'pause',
  'confirm',
  'mute',
  'help',
];

// Actions that fire an edge event (justPressed/queue) on press.
const EDGE_ACTIONS = new Set<Action>(['jump', 'dash', 'pause', 'confirm']);

// Gamepad button indices mapped to actions.
const GP_BUTTON_JUMP = 0; // A / cross
const GP_BUTTON_DASH = 1; // B / circle
const GP_BUTTON_SHOOT_1 = 2; // X / square
const GP_BUTTON_SHOOT_2 = 5; // RB
const GP_BUTTON_PAUSE = 9; // Start

const GP_ACTIONS: Action[] = ['left', 'right', 'up', 'down', 'jump', 'dash', 'shoot', 'pause'];
const GP_STICK_DEADZONE = 0.3;

export class InputManager {
  private down = new Set<Action>();
  private pressed = new Set<Action>();
  private justPressed = new Set<Action>();
  private queue: Action[] = [];
  // Per-source held state so releasing one source does not cancel another.
  private keyDown = new Set<Action>();
  private touchDown = new Set<Action>();
  private gamepadDown = new Set<Action>();
  // Previous gamepad button states (for edge detection).
  private gpPrevButtons: boolean[] = [];

  constructor() {
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const a = KEYMAP[e.code];
      if (a) {
        if (!this.keyDown.has(a)) {
          this.keyDown.add(a);
          this.pressed.add(a);
          this.justPressed.add(a);
          this.queue.push(a);
        }
        this.recompute(a);
        // evitar scroll con espacio/flechas
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const a = KEYMAP[e.code];
      if (a) {
        this.keyDown.delete(a);
        this.recompute(a);
      }
    });
    window.addEventListener('blur', () => {
      this.keyDown.clear();
      this.touchDown.clear();
      for (const a of ALL_ACTIONS) this.recompute(a);
    });
  }

  private recompute(a: Action): void {
    if (this.keyDown.has(a) || this.touchDown.has(a) || this.gamepadDown.has(a)) {
      this.down.add(a);
    } else {
      this.down.delete(a);
    }
  }

  private pushEdge(a: Action): void {
    this.pressed.add(a);
    this.justPressed.add(a);
    this.queue.push(a);
  }

  /**
   * Touch controls: press/release an action. Edge actions trigger the same
   * justPressed/queue events as the keyboard on inactive -> active.
   */
  setTouch(action: Action, active: boolean): void {
    const wasTouch = this.touchDown.has(action);
    if (active) {
      this.touchDown.add(action);
    } else {
      this.touchDown.delete(action);
    }
    this.recompute(action);
    if (active && !wasTouch && EDGE_ACTIONS.has(action)) {
      this.pushEdge(action);
    }
  }

  /** Poll gamepad 0 and sync its state into the action sets. */
  syncGamepad(): void {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    const gp = pads && pads[0];

    if (!gp || !gp.connected) {
      // Release any actions still held by a disconnected gamepad.
      if (this.gamepadDown.size > 0) {
        for (const a of [...this.gamepadDown]) {
          this.gamepadDown.delete(a);
          this.recompute(a);
        }
      }
      this.gpPrevButtons = [];
      return;
    }

    const btn = (i: number): boolean => !!gp.buttons[i]?.pressed;
    const axisX = gp.axes[0] ?? 0;
    const axisY = gp.axes[1] ?? 0;

    // Edge events for jump/dash/pause on button release -> press.
    const edgeButtons: [number, Action][] = [
      [GP_BUTTON_JUMP, 'jump'],
      [GP_BUTTON_DASH, 'dash'],
      [GP_BUTTON_PAUSE, 'pause'],
    ];
    for (const [index, action] of edgeButtons) {
      const now = btn(index);
      if (now && !this.gpPrevButtons[index]) {
        this.pushEdge(action);
      }
    }
    // Store current button states for next frame (cover all indices we read).
    const buttonCount = Math.max(gp.buttons.length, 10);
    for (let i = 0; i < buttonCount; i++) {
      this.gpPrevButtons[i] = btn(i);
    }

    const desired = new Set<Action>();
    // D-pad (12 up, 13 down, 14 left, 15 right) or left stick.
    if (btn(14) || axisX <= -GP_STICK_DEADZONE) desired.add('left');
    if (btn(15) || axisX >= GP_STICK_DEADZONE) desired.add('right');
    if (btn(12) || axisY <= -GP_STICK_DEADZONE) desired.add('up');
    if (btn(13) || axisY >= GP_STICK_DEADZONE) desired.add('down');
    if (btn(GP_BUTTON_JUMP)) desired.add('jump');
    if (btn(GP_BUTTON_DASH)) desired.add('dash');
    if (btn(GP_BUTTON_SHOOT_1) || btn(GP_BUTTON_SHOOT_2)) desired.add('shoot');
    if (btn(GP_BUTTON_PAUSE)) desired.add('pause');

    for (const a of GP_ACTIONS) {
      if (desired.has(a)) {
        this.gamepadDown.add(a);
      } else {
        this.gamepadDown.delete(a);
      }
      this.recompute(a);
    }
  }

  isDown(a: Action): boolean {
    return this.down.has(a);
  }

  // consume un evento "edge" (pulsación única)
  consume(a: Action): boolean {
    if (this.justPressed.has(a)) {
      this.justPressed.delete(a);
      return true;
    }
    return false;
  }

  /** Drena una pulsación de una cola (para menús, no pierde eventos). */
  drain(a: Action): boolean {
    const i = this.queue.indexOf(a);
    if (i >= 0) {
      this.queue.splice(i, 1);
      return true;
    }
    return false;
  }

  anyPressed(): Action | null {
    return this.queue.length ? this.queue[0] : null;
  }

  clearPressed(): void {
    this.queue.length = 0;
    this.justPressed.clear();
  }

  endFrame(): void {
    // limpia los eventos de borde del frame (justPressed y cola de drenado)
    this.justPressed.clear();
    this.queue.length = 0;
  }
}
