// input-controls.js — keyboard and mouse, normalised into one flight input.
// Arrows / A,D steer, arrows climb and dive, W/S work the throttle, and
// the mouse aims the nose relative to the plane on screen.

export function createInputController(canvas, callbacks) {
  const keys = new Set();
  const mouse = { x: 640, y: 360, active: false, down: false };

  function onKeyDown(event) {
    const code = event.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      event.preventDefault();
    }
    if (!event.repeat) callbacks.onKeyPress(code);
    keys.add(code);
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    mouse.active = true;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    callbacks.onPointerPress();
  }
  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);

  return {
    // planeScreen: where the plane is drawn, so mouse aim is relative to it.
    readFlightInput(planeScreen) {
      let steer = 0;
      let climb = 0;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) steer -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) steer += 1;
      if (keys.has("ArrowUp")) climb += 1;
      if (keys.has("ArrowDown")) climb -= 1;
      let throttleDelta = 0;
      if (keys.has("KeyW")) throttleDelta += 1;
      if (keys.has("KeyS")) throttleDelta -= 1;
      if (keys.has("ShiftLeft") || keys.has("ShiftRight")) throttleDelta += 0.6;

      let mouseSteer = 0;
      let mouseClimb = 0;
      if (mouse.active && steer === 0 && climb === 0) {
        const dx = mouse.x - planeScreen.x;
        const dy = planeScreen.y - mouse.y;
        if (Math.abs(dx) > 36) mouseSteer = Math.max(-1, Math.min(1, dx / 260));
        if (Math.abs(dy) > 30) mouseClimb = Math.max(-1, Math.min(1, dy / 220));
      }
      return { steer, climb, throttleDelta, mouseSteer, mouseClimb };
    },
    isKeyDown(code) {
      return keys.has(code);
    },
    mouse,
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
    },
  };
}
