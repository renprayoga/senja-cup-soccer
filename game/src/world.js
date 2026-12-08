// Senja Cup — the match itself: state, physics, possession, goals, clock.
// world.js decides; render.js only paints; ai.js only steers players.
import { PITCH, GOAL, CENTER, MATCH_SECONDS, PLAYER_R, BALL_R, PHYSICS, TEAMS, FORMATION } from './config.js';
import { mulberry32 } from './random.js';
import { stepAi } from './ai.js';

const GOAL_LINE_L = PITCH.x;
const GOAL_LINE_R = PITCH.x + PITCH.w;

function anchorFor(team, slot) {
  const f = FORMATION[slot];
  const x = team.attacks === 1
    ? PITCH.x + f.x * PITCH.w
    : PITCH.x + (1 - f.x) * PITCH.w;
  return { x, y: PITCH.y + f.y * PITCH.h };
}

export function makePlayer(team, slot, num) {
  const a = anchorFor(team, slot);
  return {
    id: `${team.key}-${slot}`, team: team.key, role: FORMATION[slot].role, num,
    x: a.x, y: a.y, homeX: a.x, homeY: a.y,
    vx: 0, vy: 0, faceX: team.attacks, faceY: 0,
    stamina: 100, stealCd: 0, dive: 0,
  };
}

export function createWorld(seed = 20261207) {
  const rng = mulberry32(seed);
  const world = {
    seed, rng,
    phase: 'title', // title | play | goal | fulltime
    paused: false,
    clock: MATCH_SECONDS,
    score: { merapi: 0, samudra: 0 },
    players: [],
    ball: { x: CENTER.x, y: CENTER.y, z: 0, vx: 0, vy: 0, vz: 0 },
    carrier: null,
    lastTouch: null,
    controlled: null,
    goalBanner: 0, // frames left showing GOAL!
    goalText: '',
    bannerText: '',
    bannerSub: '',
    crowdExcite: 0.25,
    confetti: [],
    deadBall: 0, // frames of whistle pause after a goal kick
    events: [], // sound cues for main.js: kick, bounce, whistle, cheer, goal
    frame: 0,
    winnerText: '',
  };
  for (const key of ['merapi', 'samudra']) {
    const team = TEAMS[key];
    for (let s = 0; s < 5; s += 1) world.players.push(makePlayer(team, s, s === 0 ? 1 : s + 1));
  }
  resetKickoff(world, 'merapi');
  return world;
}

export function teamPlayers(world, key) {
  return world.players.filter((p) => p.team === key);
}

export function goalXFor(teamKey) {
  // The goal the team attacks.
  return TEAMS[teamKey].attacks === 1 ? GOAL_LINE_R : GOAL_LINE_L;
}

export function ownGoalXFor(teamKey) {
  return TEAMS[teamKey].attacks === 1 ? GOAL_LINE_L : GOAL_LINE_R;
}

export function resetKickoff(world, kickoffTeam) {
  for (const p of world.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.faceX = TEAMS[p.team].attacks; p.faceY = 0;
    p.stamina = Math.max(p.stamina, 60);
  }
  world.ball = { x: CENTER.x, y: CENTER.y, z: 0, vx: 0, vy: 0, vz: 0 };
  const kickers = teamPlayers(world, kickoffTeam);
  const mf = kickers.find((p) => p.role === 'MF');
  const fw = kickers.find((p) => p.role === 'FW');
  if (mf) { mf.x = CENTER.x - 26 * TEAMS[kickoffTeam].attacks; mf.y = CENTER.y; }
  if (fw) { fw.x = CENTER.x - 10 * TEAMS[kickoffTeam].attacks; fw.y = CENTER.y + 34; }
  world.carrier = mf ?? null;
  world.lastTouch = kickoffTeam;
  world.controlled = kickoffTeam === 'merapi' ? mf : nearestOutfield(world, 'merapi');
  world.goalBanner = 0;
  world.deadBall = 0;
}

export function nearestOutfield(world, teamKey, x = world.ball.x, y = world.ball.y) {
  let best = null; let bd = Infinity;
  for (const p of teamPlayers(world, teamKey)) {
    if (p.role === 'GK') continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function switchControl(world) {
  if (world.carrier && world.carrier.team === 'merapi' && world.carrier.role !== 'GK') {
    world.controlled = world.carrier;
  } else if (!world.carrier || world.carrier.team !== 'merapi') {
    world.controlled = nearestOutfield(world, 'merapi');
  }
}

function spawnConfetti(world, x, y, n = 90) {
  const colors = ['#ffd166', '#e8491d', '#7fe3d0', '#ffffff', '#ff8fa3'];
  for (let i = 0; i < n; i += 1) {
    world.confetti.push({
      x, y,
      vx: (world.rng() - 0.5) * 7, vy: -world.rng() * 7 - 2,
      color: colors[Math.floor(world.rng() * colors.length)],
      life: 70 + Math.floor(world.rng() * 50), size: 3 + world.rng() * 4,
    });
  }
}

function awardGoal(world, teamKey) {
  world.score[teamKey] += 1;
  world.phase = 'goal';
  world.goalBanner = 170; // ~2.8 s of celebration
  world.goalText = 'GOAL!';
  world.bannerText = 'GOAL!';
  world.bannerSub = `${TEAMS[teamKey].full} scores — ${world.score.merapi} : ${world.score.samudra}`;
  world.crowdExcite = 1;
  world.carrier = null;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.vz = 0;
  spawnConfetti(world, world.ball.x, world.ball.y - 30);
  spawnConfetti(world, CENTER.x, CENTER.y - 60, 60);
  world.events.push('goal');
}

function goalKick(world, defendingTeam) {
  // Ball crossed a goal line outside the posts: keeper restarts.
  const gx = ownGoalXFor(defendingTeam);
  const gk = teamPlayers(world, defendingTeam).find((p) => p.role === 'GK');
  world.ball = {
    x: gx + (defendingTeam === 'merapi' ? 70 : -70),
    y: CENTER.y + (world.rng() - 0.5) * 120,
    z: 0, vx: 0, vy: 0, vz: 0,
  };
  world.carrier = gk ?? null;
  world.lastTouch = defendingTeam;
  world.deadBall = 40;
  world.events.push('whistle');
  switchControl(world);
}

function tryKeeperSave(world) {
  // A fast ball on target is parried when it passes close to the keeper:
  // a clean save inside 18px, a scrambling one out to 32px.
  const b = world.ball;
  if (world.carrier || b.z > 20) return;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed < 5) return;
  for (const gk of world.players.filter((p) => p.role === 'GK')) {
    const gx = ownGoalXFor(gk.team);
    const towardGoal = (gx < CENTER.x && b.vx < 0) || (gx > CENTER.x && b.vx > 0);
    if (!towardGoal) continue;
    const d = Math.hypot(gk.x - b.x, gk.y - b.y);
    const save = d < 18 || (d < 32 && world.rng() < 0.6);
    if (!save) continue;
    const dir = TEAMS[gk.team].attacks; // parry back up the pitch
    b.vx = dir * (4 + world.rng() * 3);
    b.vy = (world.rng() - 0.5) * 9;
    b.vz = 3 + world.rng() * 2;
    gk.dive = 1;
    world.events.push('bounce');
    return;
  }
}

function checkGoalAndBounds(world) {
  const b = world.ball;
  const inMouth = Math.abs(b.y - CENTER.y) < GOAL.half;
  if (b.x < GOAL_LINE_L - 4) {
    if (inMouth && b.z < 26) { awardGoal(world, 'samudra'); return; }
    goalKick(world, 'merapi');
    return;
  }
  if (b.x > GOAL_LINE_R + 4) {
    if (inMouth && b.z < 26) { awardGoal(world, 'merapi'); return; }
    goalKick(world, 'samudra');
    return;
  }
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.45; world.events.push('bounce'); }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.45; world.events.push('bounce'); }
}

function trySteal(world) {
  if (!world.carrier || world.ball.z > 4) return;
  const carrier = world.carrier;
  const foes = teamPlayers(world, carrier.team === 'merapi' ? 'samudra' : 'merapi');
  for (const f of foes) {
    if (f.stealCd > 0) continue;
    const d = Math.hypot(f.x - carrier.x, f.y - carrier.y);
    if (d < PHYSICS.stealRadius) {
      f.stealCd = PHYSICS.stealCooldown;
      // A standing tackle wins the ball cleanly about a third of the time.
      if (world.rng() < 0.32) {
        world.carrier = f;
        world.lastTouch = f.team;
        world.ball.vx = 0; world.ball.vy = 0;
        world.events.push('kick');
        switchControl(world);
      }
      return;
    }
  }
}

function updateCarrierBall(world) {
  const c = world.carrier;
  if (!c) return;
  const b = world.ball;
  b.x = c.x + c.faceX * PHYSICS.dribbleOffset;
  b.y = c.y + c.faceY * PHYSICS.dribbleOffset;
  b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
  // Keep the dribble inside the pitch.
  b.x = Math.min(Math.max(b.x, PITCH.x + 6), PITCH.x + PITCH.w - 6);
  b.y = Math.min(Math.max(b.y, PITCH.y + 6), PITCH.y + PITCH.h - 6);
}

function updateLooseBall(world) {
  const b = world.ball;
  b.x += b.vx; b.y += b.vy; b.z += b.vz;
  b.vx *= PHYSICS.ballFriction; b.vy *= PHYSICS.ballFriction;
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 0.55; // gravity pulls the rising shot back down
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -2.5) world.events.push('bounce');
      b.vz = -b.vz * 0.42;
      if (Math.abs(b.vz) < 1) b.vz = 0;
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > PHYSICS.ballMax) {
    b.vx = (b.vx / speed) * PHYSICS.ballMax;
    b.vy = (b.vy / speed) * PHYSICS.ballMax;
  }
  // A slow rolling ball is trapped by the first player who reaches it.
  if (speed < 2.2 && b.z === 0) {
    for (const p of world.players) {
      if (Math.hypot(p.x - b.x, p.y - b.y) < PLAYER_R + BALL_R + 2) {
        world.carrier = p;
        world.lastTouch = p.team;
        switchControl(world);
        break;
      }
    }
  }
}

function endMatch(world) {
  world.phase = 'fulltime';
  world.clock = 0;
  const { merapi, samudra } = world.score;
  world.winnerText = merapi === samudra
    ? 'It ends level — a draw under the Senja lights.'
    : `${TEAMS[merapi > samudra ? 'merapi' : 'samudra'].full} take the Senja Cup!`;
  world.bannerText = 'FULL TIME';
  world.bannerSub = `Merapi ${merapi} : ${samudra} Samudra`;
  world.events.push('whistle'); world.events.push('whistle'); world.events.push('whistle');
  world.events.push('cheer');
  world.crowdExcite = 0.8;
}

// --- Player actions (called from input / ai) ---

export function doPass(world, passer, tx, ty) {
  if (world.carrier !== passer) return false;
  const dx = tx - passer.x; const dy = ty - passer.y;
  const d = Math.hypot(dx, dy) || 1;
  const b = world.ball;
  b.vx = (dx / d) * PHYSICS.passSpeed;
  b.vy = (dy / d) * PHYSICS.passSpeed;
  b.vz = 1.2; // a pass travels, slightly lifted
  world.carrier = null;
  world.lastTouch = passer.team;
  world.events.push('kick');
  return true;
}

export function bestPassTarget(world, passer) {
  // The most open teammate roughly in the direction the passer faces.
  let best = null; let bestScore = -Infinity;
  for (const mate of teamPlayers(world, passer.team)) {
    if (mate === passer || mate.role === 'GK') continue;
    const dx = mate.x - passer.x; const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const align = (dx * passer.faceX + dy * passer.faceY) / dist; // -1..1
    const goalward = (mate.x - passer.x) * TEAMS[passer.team].attacks;
    let pressure = 0;
    for (const foe of teamPlayers(world, passer.team === 'merapi' ? 'samudra' : 'merapi')) {
      if (Math.hypot(foe.x - mate.x, foe.y - mate.y) < 70) pressure += 1;
    }
    const score = align * 2 + goalward / 120 - pressure * 1.4 - Math.abs(dist - 220) / 400;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function doShoot(world, shooter) {
  if (world.carrier !== shooter) return false;
  const gx = goalXFor(shooter.team);
  // Aim at the far corner from the shooter's lane, rising over the keeper.
  const aimY = CENTER.y + (shooter.y < CENTER.y ? GOAL.half * 0.72 : -GOAL.half * 0.72);
  const dx = gx - shooter.x; const dy = aimY - shooter.y;
  const d = Math.hypot(dx, dy) || 1;
  const b = world.ball;
  const dist = Math.min(1, d / 420);
  b.vx = (dx / d) * PHYSICS.shootSpeed;
  b.vy = (dy / d) * PHYSICS.shootSpeed;
  b.vz = 3.2 + dist * 2.4; // the shot rises
  world.carrier = null;
  world.lastTouch = shooter.team;
  world.events.push('kick');
  return true;
}

export function startMatch(world) {
  if (world.phase !== 'title') return;
  world.phase = 'play';
  world.events.push('whistle');
}

export function updateWorld(world, input) {
  world.frame += 1;
  // Confetti and crowd always animate, even on the title screen.
  world.confetti = world.confetti.filter((c) => c.life > 0);
  for (const c of world.confetti) {
    c.x += c.vx; c.y += c.vy; c.vy += 0.22; c.life -= 1;
  }
  world.crowdExcite = Math.max(0.25, world.crowdExcite - 0.002);

  if (world.paused) return;
  if (world.phase === 'goal') {
    world.goalBanner -= 1;
    updateLooseBall(world);
    if (world.goalBanner <= 0) {
      world.phase = 'play';
      resetKickoff(world, world.lastTouch === 'merapi' ? 'samudra' : 'merapi');
    }
    return;
  }
  if (world.phase !== 'play') return;
  if (world.deadBall > 0) { world.deadBall -= 1; return; }

  world.clock -= 1 / 60;
  if (world.clock <= 0) { endMatch(world); return; }

  stepAi(world, input);
  for (const p of world.players) {
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.72; p.vy *= 0.72;
    p.x = Math.min(Math.max(p.x, PITCH.x - 10), PITCH.x + PITCH.w + 10);
    p.y = Math.min(Math.max(p.y, PITCH.y - 6), PITCH.y + PITCH.h + 6);
    if (p.stealCd > 0) p.stealCd -= 1;
    // Stamina: sprinting drains, everything else recovers.
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - PHYSICS.staminaDrain);
    else p.stamina = Math.min(100, p.stamina + PHYSICS.staminaRegen);
  }
  if (world.carrier) updateCarrierBall(world);
  else updateLooseBall(world);
  if (!world.carrier) {
    tryKeeperSave(world);
    checkGoalAndBounds(world);
  } else {
    // A carried ball can still cross the line in the carrier's hands — no.
    // Goals only count from a loose ball, so check the line anyway for safety.
    checkGoalAndBounds(world);
  }
  trySteal(world);
}

export function consumeEvents(world) {
  const evs = world.events.slice();
  world.events.length = 0;
  return evs;
}
