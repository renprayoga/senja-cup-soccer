// Keyboard + mouse for Senja Cup. Input only records intent;
// world.js and ai.js decide what the intent does.
export function createInput(canvas, hooks) {
  const input = {
    move: { x: 0, y: 0 },
    sprint: false,
    actions: [], // { type: 'pass'|'shoot', x?, y? } consumed once per frame
    keys: new Set(),
  };
  const dirs = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
  };

  function recompute() {
    let x = 0; let y = 0;
    for (const k of input.keys) {
      const d = dirs[k];
      if (d) { x += d[0]; y += d[1]; }
    }
    input.move.x = x; input.move.y = y;
    input.sprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    recompute();
    if (e.code === 'KeyZ') input.actions.push({ type: 'pass' });
    if (e.code === 'KeyX' || e.code === 'Space') input.actions.push({ type: 'shoot' });
    if (e.code === 'Enter') hooks.onStart?.();
    if (e.code === 'KeyP') hooks.onPause?.();
    if (e.code === 'KeyM') hooks.onMute?.();
    if (e.code === 'KeyR') hooks.onRestart?.();
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    recompute();
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    recompute();
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    hooks.onFirstGesture?.();
    if (e.button === 2) input.actions.push({ type: 'shoot', x, y });
    else input.actions.push({ type: 'pass', x, y });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
