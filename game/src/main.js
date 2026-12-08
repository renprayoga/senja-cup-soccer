// Senja Cup — entry point: frame loop, action dispatch, sound wiring.
// The game is plain ES modules with no build step and no network.
import { VIEW } from './config.js';
import { createWorld, updateWorld, consumeEvents, doPass, doShoot, bestPassTarget, startMatch, teamPlayers } from './world.js';
import { renderWorld } from './render.js';
import { createInput } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 20261207) || 20261207;
const shotName = params.get('shot');

let world = createWorld(seed);
const sounds = new SoundBank();
let muted = false;
let shotFrames = 0;
let shotStaged = false;

function playEvent(ev) {
  if (ev === 'kick') sounds.kick(1);
  else if (ev === 'bounce') sounds.bounce();
  else if (ev === 'whistle') sounds.whistle(1);
  else if (ev === 'cheer') sounds.cheer(false);
  else if (ev === 'goal') sounds.goalHorn();
}

function handleAction(action) {
  sounds.ensure();
  if (world.phase === 'title') { startMatch(world); return; }
  if (world.phase !== 'play' || world.paused) return;
  const me = world.controlled;
  if (!me || world.carrier !== me) return;
  if (action.type === 'shoot') {
    doShoot(world, me);
    return;
  }
  // Pass: toward the teammate nearest the click, or the best lane on Z.
  if (action.x !== undefined) {
    let best = null; let bd = Infinity;
    for (const mate of teamPlayers(world, 'merapi')) {
      if (mate === me || mate.role === 'GK') continue;
      const d = (mate.x - action.x) ** 2 + (mate.y - action.y) ** 2;
      if (d < bd) { bd = d; best = mate; }
    }
    if (best && bd < 260 * 260) {
      doPass(world, me, best.x + best.vx * 6, best.y + best.vy * 6);
    } else {
      doShoot(world, me);
    }
  } else {
    const mate = bestPassTarget(world, me);
    if (mate) doPass(world, me, mate.x, mate.y);
  }
}

const input = createInput(canvas, {
  onStart: () => {
    sounds.ensure();
    if (world.phase === 'title') { sounds.click(); startMatch(world); }
  },
  onPause: () => {
    if (world.phase === 'play') { world.paused = !world.paused; sounds.click(); }
  },
  onMute: () => { muted = sounds.toggleMute(); },
  onRestart: () => {
    if (world.phase === 'fulltime' || world.phase === 'title') {
      world = createWorld(seed);
      startMatch(world);
      sounds.click();
    }
  },
  onFirstGesture: () => sounds.ensure(),
});

function frame() {
  if (shotName && !shotStaged) {
    stageShot(world, shotName);
    shotStaged = true;
  }
  // In shot mode the match freezes after a few frames so the capture is stable.
  const frozen = shotName && shotFrames >= 45;
  if (!frozen) {
    for (const action of input.actions) handleAction(action);
    input.actions.length = 0;
    updateWorld(world, input);
    shotFrames += 1;
  }
  for (const ev of consumeEvents(world)) playEvent(ev);
  renderWorld(ctx, world, muted);
  if (shotName && shotFrames >= 45 && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Exposed for the headless play-tests, not for play.
window.__world = world;
window.__shotReady = false;
requestAnimationFrame(frame);
