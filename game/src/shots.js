// Senja Cup — staged screenshot states. Each shot sets a real, reachable
// match state (the same flags live play sets), never hand-posed pixels,
// so the screenshots are honest renders of the game's own code.
import { PITCH, CENTER, GOAL, TEAMS } from './config.js';
import { resetKickoff, teamPlayers } from './world.js';

function place(world, teamKey, role, x, y) {
  const p = teamPlayers(world, teamKey).find((q) => q.role === role);
  if (!p) return null;
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  return p;
}

function scatter(world) {
  // A believable mid-match spread, seeded so every run matches.
  const rng = world.rng;
  for (const p of world.players) {
    p.x = p.homeX + (rng() - 0.5) * 180;
    p.y = p.homeY + (rng() - 0.5) * 150;
    p.x = Math.min(Math.max(p.x, PITCH.x + 30), PITCH.x + PITCH.w - 30);
    p.y = Math.min(Math.max(p.y, PITCH.y + 30), PITCH.y + PITCH.h - 30);
  }
}

export function stageShot(world, name) {
  resetKickoff(world, 'merapi');
  world.phase = 'play';
  world.paused = false;
  if (name === 'cover') {
    // Mid-play: Merapi lead 1-0, the forward carries the ball at the box.
    world.score = { merapi: 1, samudra: 0 };
    world.clock = 72;
    scatter(world);
    const fw = place(world, 'merapi', 'FW', PITCH.x + PITCH.w - 260, CENTER.y - 60);
    const mf = place(world, 'merapi', 'MF', CENTER.x + 120, CENTER.y + 90);
    place(world, 'samudra', 'DF', PITCH.x + PITCH.w - 210, CENTER.y - 10);
    place(world, 'samudra', 'GK', PITCH.x + PITCH.w - 40, CENTER.y - 20);
    if (fw) {
      fw.faceX = 1; fw.faceY = 0.2;
      world.carrier = fw;
      world.controlled = fw;
      world.lastTouch = 'merapi';
    }
    void mf;
  } else if (name === 'pass') {
    // A pass travelling between two Merapi players, Samudra pressing.
    world.score = { merapi: 0, samudra: 0 };
    world.clock = 47;
    scatter(world);
    const mf = place(world, 'merapi', 'MF', CENTER.x - 60, CENTER.y + 40);
    const fw = place(world, 'merapi', 'FW', CENTER.x + 200, CENTER.y - 70);
    place(world, 'samudra', 'MF', CENTER.x + 10, CENTER.y + 90);
    world.carrier = null;
    world.ball = { x: CENTER.x + 60, y: CENTER.y - 10, z: 2, vx: 7.5, vy: -2.5, vz: 0.4 };
    world.lastTouch = 'merapi';
    world.controlled = mf;
    if (fw) { fw.faceX = -1; fw.faceY = 0.3; }
  } else if (name === 'goal') {
    // The ball has just crossed the line: GOAL! banner, crowd roaring.
    world.score = { merapi: 2, samudra: 0 };
    world.clock = 31;
    scatter(world);
    world.phase = 'goal';
    world.goalBanner = 150;
    world.goalText = 'GOAL!';
    world.bannerText = 'GOAL!';
    world.bannerSub = 'Merapi FC scores — 2 : 0';
    world.crowdExcite = 1;
    world.carrier = null;
    world.ball = { x: PITCH.x + PITCH.w + 8, y: CENTER.y - 12, z: 0, vx: 0, vy: 0, vz: 0 };
    const fw = place(world, 'merapi', 'FW', PITCH.x + PITCH.w - 190, CENTER.y - 40);
    if (fw) { fw.faceX = 1; fw.faceY = -0.4; }
    for (let i = 0; i < 70; i += 1) {
      world.confetti.push({
        x: CENTER.x + (world.rng() - 0.5) * 500,
        y: 180 + world.rng() * 160,
        vx: (world.rng() - 0.5) * 4, vy: -world.rng() * 4 - 1,
        color: ['#ffd166', '#e8491d', '#7fe3d0', '#ffffff'][i % 4],
        life: 60 + Math.floor(world.rng() * 40), size: 3 + world.rng() * 4,
      });
    }
  } else if (name === 'end') {
    // Full time: the final score on the panel, Merapi take the cup.
    world.score = { merapi: 2, samudra: 1 };
    world.clock = 0;
    world.phase = 'fulltime';
    world.bannerText = 'FULL TIME';
    world.bannerSub = 'Merapi 2 : 1 Samudra';
    world.winnerText = 'Merapi FC take the Senja Cup!';
    world.crowdExcite = 0.8;
    scatter(world);
    const fw = place(world, 'merapi', 'FW', CENTER.x + 40, CENTER.y - 30);
    if (fw) fw.faceX = 0.6;
  }
  // The frame loop freezes after a few frames in shot mode; the staged
  // state is what the camera captures.
  void TEAMS; void GOAL;
}
