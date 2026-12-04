// STARWARDEN — input.js
// Keyboard + mouse. Arrow keys / WASD fly, Space scans, E surveys,
// Shift boosts, M mutes, Enter starts / restarts, click sets a nav target.

export function createInput(canvas) {
  const input = {
    left: false, right: false, thrust: false, brake: false, boost: false,
    survey: false, muted: false,
    // Edge-triggered actions, consumed once per frame by main.js.
    scanPressed: false, enterPressed: false, mutePressed: false,
    click: null, // { x, y } in canvas pixels, or null
  };

  const down = (e) => {
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': input.left = true; break;
      case 'ArrowRight': case 'KeyD': input.right = true; break;
      case 'ArrowUp': case 'KeyW': input.thrust = true; break;
      case 'ArrowDown': case 'KeyS': input.brake = true; break;
      case 'ShiftLeft': case 'ShiftRight': input.boost = true; break;
      case 'KeyE': input.survey = true; break;
      case 'Space': input.scanPressed = true; e.preventDefault(); break;
      case 'Enter': input.enterPressed = true; break;
      case 'KeyM': input.mutePressed = true; break;
      default: return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  };
  const up = (e) => {
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': input.left = false; break;
      case 'ArrowRight': case 'KeyD': input.right = false; break;
      case 'ArrowUp': case 'KeyW': input.thrust = false; break;
      case 'ArrowDown': case 'KeyS': input.brake = false; break;
      case 'ShiftLeft': case 'ShiftRight': input.boost = false; break;
      case 'KeyE': input.survey = false; break;
      default: return;
    }
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  input.clearEdges = () => {
    input.scanPressed = false;
    input.enterPressed = false;
    input.mutePressed = false;
    input.click = null;
  };
  return input;
}
