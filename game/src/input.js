// Kampung Kickoff — input: keyboard and mouse, one place for all of it.
// The game reads plain flags from here; nothing else touches the DOM events.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    shootHeld: false,
    shootPressed: false,
    passPressed: false,
    switchPressed: false,
    restartPressed: false,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    anyKeyPressed: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function refreshHeld() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    state.shootHeld = keys.has('Space');
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    state.anyKeyPressed = true;
    if (event.code === 'Space') state.shootPressed = true;
    if (event.code === 'KeyX') state.passPressed = true;
    if (event.code === 'KeyQ' || event.code === 'Tab') state.switchPressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    refreshHeld();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    refreshHeld();
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onMouseMove(event) {
    const p = canvasPoint(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.clicked = true;
    state.mouse.clickX = p.x;
    state.mouse.clickY = p.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  // Edge-triggered flags are consumed once per frame by the game loop.
  state.consumeEdges = () => {
    const edges = {
      shootPressed: state.shootPressed,
      passPressed: state.passPressed,
      switchPressed: state.switchPressed,
      restartPressed: state.restartPressed,
      mouseClicked: state.mouse.clicked,
      clickX: state.mouse.clickX,
      clickY: state.mouse.clickY,
    };
    state.shootPressed = false;
    state.passPressed = false;
    state.switchPressed = false;
    state.restartPressed = false;
    state.mouse.clicked = false;
    return edges;
  };

  return state;
}
