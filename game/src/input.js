// Keyboard and mouse: the helm, the sails, the guns and the shovel.
// Arrow keys or WASD steer and trim sails; the mouse aims the cannons;
// Space or a click fires; E digs treasure or trades at the port.
export function createInput() {
  return {
    turnLeft: false,
    turnRight: false,
    sailUp: false,
    sailDown: false,
    fire: false,
    firePressed: false,
    interact: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowLeft: 'turnLeft',
  KeyA: 'turnLeft',
  ArrowRight: 'turnRight',
  KeyD: 'turnRight',
};

export function bindInput(input, canvas, callbacks) {
  const down = (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      if (!event.repeat) input.sailUp = true;
      event.preventDefault();
    }
    if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      if (!event.repeat) input.sailDown = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.fire = true;
      if (!event.repeat) input.firePressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyE') {
      if (!event.repeat) input.interact = true;
    }
    if (event.code === 'Enter') callbacks.onEnter?.();
    if (event.code === 'KeyR') callbacks.onRestart?.();
    if (event.code === 'KeyM') callbacks.onMute?.();
    input.anyKey = true;
  };
  const up = (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
    if (event.code === 'Space') input.fire = false;
  };
  const move = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', (event) => {
    move(event);
    input.mouseDown = true;
    input.firePressed = true;
    callbacks.onClick?.();
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function consumeFire(input) {
  const pressed = input.firePressed;
  input.firePressed = false;
  return pressed;
}

export function consumeInteract(input) {
  const pressed = input.interact;
  input.interact = false;
  return pressed;
}
