// Senja Cup — how every player who is not yours decides where to run.
// One job: turn the match state into a target point and a sprint flag.
import { PITCH, CENTER, PHYSICS, TEAMS, GOAL } from './config.js';
import { teamPlayers, goalXFor, ownGoalXFor, nearestOutfield, bestPassTarget, doPass, doShoot } from './world.js';

function steer(p, tx, ty, sprint) {
  const dx = tx - p.x; const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.sprinting = false; return; }
  let max = PHYSICS.playerMax;
  const wantSprint = sprint && p.stamina > PHYSICS.staminaMinSprint;
  if (wantSprint) max *= PHYSICS.sprintMult;
  else if (p.stamina < PHYSICS.staminaMinSprint) max *= PHYSICS.tiredMult;
  p.sprinting = wantSprint;
  const step = Math.min(max, d * 0.25);
  p.vx += (dx / d) * PHYSICS.playerAccel * (wantSprint ? 1.25 : 1);
  p.vy += (dy / d) * PHYSICS.playerAccel * (wantSprint ? 1.25 : 1);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > max) { p.vx = (p.vx / speed) * max; p.vy = (p.vy / speed) * max; }
  if (speed > 0.4) { p.faceX = p.vx / speed; p.faceY = p.vy / speed; }
}

function keeperTarget(world, gk) {
  const b = world.ball;
  const gx = ownGoalXFor(gk.team);
  const dir = TEAMS[gk.team].attacks; // keeper stands just off its own line
  const baseX = gx + dir * 26;
  // Track the ball across the mouth, never leaving the six-yard box — and
  // when a loose ball flies at the goal, read where it will cross the line.
  let trackY = CENTER.y + Math.max(-GOAL.half, Math.min(GOAL.half, (b.y - CENTER.y) * 0.55));
  const movingToward = (gx > b.x && b.vx > 2) || (gx < b.x && b.vx < -2);
  if (!world.carrier && movingToward) {
    const t = (gx - b.x) / b.vx;
    if (t > 0 && t < 40) {
      trackY = CENTER.y + Math.max(-GOAL.half, Math.min(GOAL.half, b.y + b.vy * t - CENTER.y));
    }
  }
  const ballDist = Math.hypot(b.x - gk.x, b.y - gk.y);
  const loose = !world.carrier;
  const rushing = (loose && ballDist < PHYSICS.keeperRush && Math.abs(b.x - gx) < 240)
    || (world.carrier && world.carrier.team !== gk.team && ballDist < 90);
  if (rushing) {
    steer(gk, b.x, b.y, true);
    gk.dive = Math.min(1, gk.dive + 0.2);
  } else {
    steer(gk, baseX, trackY, false);
    gk.dive = Math.max(0, gk.dive - 0.1);
  }
}

function carrierBrain(world, carrier) {
  const b = world.ball;
  const gx = goalXFor(carrier.team);
  const goalDist = Math.hypot(gx - carrier.x, CENTER.y - carrier.y);
  const foes = teamPlayers(world, carrier.team === 'merapi' ? 'samudra' : 'merapi');
  let nearestFoe = Infinity;
  for (const f of foes) nearestFoe = Math.min(nearestFoe, Math.hypot(f.x - carrier.x, f.y - carrier.y));
  // Shoot when close with a lane; pass when pressed; otherwise shape the move.
  if (goalDist < 340 && nearestFoe > 26) {
    doShoot(world, carrier);
    return;
  }
  if (nearestFoe < 46) {
    const mate = bestPassTarget(world, carrier);
    if (mate) { doPass(world, carrier, mate.x, mate.y); return; }
  }
  // Dribble at the goal, bending away from the nearest defender.
  let tx = gx; let ty = CENTER.y + (carrier.y < CENTER.y ? 40 : -40);
  const presser = foes.reduce((a, f) => (Math.hypot(f.x - carrier.x, f.y - carrier.y) < Math.hypot(a.x - carrier.x, a.y - carrier.y) ? f : a), foes[0]);
  if (presser && nearestFoe < 110) {
    const away = carrier.y < presser.y ? -1 : 1;
    ty = carrier.y + away * 90;
    tx = carrier.x + TEAMS[carrier.team].attacks * 60;
  }
  steer(carrier, tx, ty, goalDist < 420);
}

function supportBrain(world, p) {
  const b = world.ball;
  const mine = world.carrier && world.carrier.team === p.team;
  const attack = TEAMS[p.team].attacks;
  // Anchor drifts with the ball so the shape stays compact, never stretched.
  const shiftX = (b.x - CENTER.x) * 0.22;
  const shiftY = (b.y - CENTER.y) * 0.14;
  let tx = p.homeX + shiftX;
  let ty = p.homeY + shiftY;
  if (mine) {
    // Offer a lane: push upfield, stay wide of the carrier.
    tx = p.homeX + attack * 90 + shiftX * 0.5;
    if (p.role === 'FW') tx = Math.min(Math.max(tx, CENTER.x), CENTER.x + attack * 300);
  } else if (!world.carrier || world.carrier.team !== p.team) {
    // Out of possession: the nearest outfield presses, the rest go goal-side.
    const presser = nearestOutfield(world, p.team);
    if (presser === p) {
      const lead = 0.35;
      tx = b.x + b.vx * lead; ty = b.y + b.vy * lead;
      steer(p, tx, ty, true);
      return;
    }
    tx = p.homeX - attack * 50 + shiftX * 0.5;
    ty = CENTER.y + (p.homeY - CENTER.y) * 0.8;
  }
  steer(p, tx, ty, false);
}

export function stepAi(world, input) {
  // The human's player answers the keyboard; everyone else answers the brain.
  const controlled = world.controlled;
  for (const p of world.players) {
    if (p === controlled && world.phase === 'play') {
      const mv = input.move;
      if (mv.x !== 0 || mv.y !== 0) {
        const d = Math.hypot(mv.x, mv.y) || 1;
        let max = PHYSICS.playerMax;
        const wantSprint = input.sprint && p.stamina > PHYSICS.staminaMinSprint;
        if (wantSprint) max *= PHYSICS.sprintMult;
        else if (p.stamina < PHYSICS.staminaMinSprint) max *= PHYSICS.tiredMult;
        p.sprinting = wantSprint;
        p.vx += (mv.x / d) * PHYSICS.playerAccel * (wantSprint ? 1.25 : 1);
        p.vy += (mv.y / d) * PHYSICS.playerAccel * (wantSprint ? 1.25 : 1);
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > max) { p.vx = (p.vx / speed) * max; p.vy = (p.vy / speed) * max; }
        p.faceX = mv.x / d; p.faceY = mv.y / d;
      } else {
        p.sprinting = false;
        // Idle: face the ball so the next pass reads.
        const dx = world.ball.x - p.x; const dy = world.ball.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.faceX = dx / d; p.faceY = dy / d;
      }
      continue;
    }
    if (p.role === 'GK') { keeperTarget(world, p); continue; }
    if (world.carrier === p) { carrierBrain(world, p); continue; }
    supportBrain(world, p);
  }
}
