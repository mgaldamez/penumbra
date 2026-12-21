// InputManager — teclado (y gamepad opcional).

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

export class InputManager {
  private down = new Set<Action>();
  private pressed = new Set<Action>();
  private justPressed = new Set<Action>();
  private queue: Action[] = [];

  constructor() {
    window.addEventListener('keydown', (e) => {
      const a = KEYMAP[e.code];
      if (a) {
        if (!this.down.has(a)) {
          this.pressed.add(a);
          this.justPressed.add(a);
          this.queue.push(a);
        }
        this.down.add(a);
        // evitar scroll con espacio/flechas
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      const a = KEYMAP[e.code];
      if (a) this.down.delete(a);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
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
