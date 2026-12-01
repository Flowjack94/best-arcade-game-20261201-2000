// Keyboard + mouse for SPARKDRIFT. Movement is WASD or arrows, the mouse aims,
// hold the left button (or Space) to fire, Shift or right-click dashes.
// Touch: drag to steer, the ship auto-fires while a finger is down.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2 - 120, down: false };
    this.touch = { active: false, x: 0, y: 0 };
    this.pressed = new Set();
    this.onFirstGesture = null;
    this.onPause = null;
    this.onMute = null;
    this.onRestart = null;
    this.onAnyKey = null;
    this._bind();
  }

  _canvasPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  _gesture() {
    if (this.onFirstGesture) this.onFirstGesture();
  }

  _bind() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.pressed.add(event.key.toLowerCase());
        if (this.onAnyKey) this.onAnyKey(event.key.toLowerCase());
        if (event.key.toLowerCase() === 'p' && this.onPause) this.onPause();
        if (event.key.toLowerCase() === 'm' && this.onMute) this.onMute();
        if (event.key.toLowerCase() === 'r' && this.onRestart) this.onRestart();
      }
      this.keys.add(event.key.toLowerCase());
      this._gesture();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.touch.active = false;
    });

    this.canvas.addEventListener('mousemove', (event) => {
      const p = this._canvasPoint(event.clientX, event.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      this._gesture();
      if (event.button === 0) this.mouse.down = true;
      if (event.button === 2) this.pressed.add('dash');
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouse.down = false;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    this.canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      this._gesture();
      const t = event.touches[0];
      const p = this._canvasPoint(t.clientX, t.clientY);
      this.touch.active = true;
      this.touch.x = p.x;
      this.touch.y = p.y;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (event) => {
      event.preventDefault();
      const t = event.touches[0];
      const p = this._canvasPoint(t.clientX, t.clientY);
      this.touch.x = p.x;
      this.touch.y = p.y;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    }, { passive: false });
    this.canvas.addEventListener('touchend', (event) => {
      event.preventDefault();
      if (event.touches.length === 0) this.touch.active = false;
    }, { passive: false });
  }

  // Movement axis in -1..1 on each axis, from keys or touch drag.
  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return { x, y };
  }

  firing() {
    return this.mouse.down || this.keys.has(' ') || this.touch.active;
  }

  // Edge-triggered actions: consumed once by the game loop each frame.
  consumePressed(key) {
    if (this.pressed.has(key)) {
      this.pressed.delete(key);
      return true;
    }
    return false;
  }

  dashQueued() {
    return this.consumePressed('shift') || this.consumePressed('dash');
  }
}
