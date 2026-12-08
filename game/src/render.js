// Senja Cup — everything the eye sees: dusk stands, floodlit pitch,
// readable kits, a ball that reads at speed, and the scoreboard.
// render.js never decides; it only paints world.js.
import { VIEW, PITCH, GOAL, CENTER, TEAMS, BALL_R } from './config.js';
import { mulberry32 } from './random.js';

const CROWD = (() => {
  const rng = mulberry32(77);
  const dots = [];
  const palette = ['#ffd166', '#ff8fa3', '#7fe3d0', '#f4f1de', '#e07a5f', '#90be6d', '#f9c74f'];
  for (let i = 0; i < 520; i += 1) {
    const top = i < 260;
    dots.push({
      x: 24 + rng() * (VIEW.width - 48),
      y: top ? 54 + rng() * 48 : 646 + rng() * 58,
      r: 2.5 + rng() * 2.5,
      color: palette[Math.floor(rng() * palette.length)],
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.6,
    });
  }
  return dots;
})();

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, frame) {
  // The dusk band stays visible above the top stand: low sun, floodlights.
  const sky = ctx.createLinearGradient(0, 0, 0, 130);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.55, '#7597de');
  sky.addColorStop(1, '#ff9e5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 130);
  // Low sun over the far stand.
  const sun = ctx.createRadialGradient(1050, 26, 4, 1050, 26, 70);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(1, 'rgba(255, 158, 94, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(960, 0, 180, 110);
  // Floodlight glow.
  for (const fx of [150, 1130]) {
    const glow = ctx.createRadialGradient(fx, 26, 2, fx, 26, 90);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 110, 0, 220, 120);
    ctx.fillStyle = '#fff8dc';
    ctx.fillRect(fx - 26, 18, 52, 10);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(fx - 2, 28, 4, 20);
  }
  void frame;
}

function drawStands(ctx, world) {
  // The top stand starts below the dusk band so the sky stays visible.
  for (const strip of [{ y: 48, h: 62 }, { y: 640, h: 80 }]) {
    ctx.fillStyle = '#1d2a4a';
    ctx.fillRect(0, strip.y, VIEW.width, strip.h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let row = 0; row < 2; row += 1) {
      ctx.fillRect(0, strip.y + 10 + row * 28, VIEW.width, 2);
    }
  }
  const excite = world.crowdExcite;
  for (const d of CROWD) {
    const jump = excite > 0.6 ? Math.abs(Math.sin(world.frame * 0.12 * d.speed + d.phase)) * 10 * excite : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoards(ctx) {
  // Ad boards between the pitch and the bottom stand, painted after the
  // pitch so the pitch surround never clips them.
  const boards = ['SENJA CUP', 'KOPI TUBRUK • WARUNG NEK SARI', 'MERAPI COLA', 'SAMUDRA AIR', 'MAKE.FUN'];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  boards.forEach((text, i) => {
    const x = 120 + i * 220;
    ctx.fillStyle = i % 2 ? '#f4f1de' : '#ffd166';
    roundRect(ctx, x, 622, 180, 16, 4); ctx.fill();
    ctx.fillStyle = '#1d2a4a';
    ctx.fillText(text, x + 90, 630);
  });
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(x - 14, y - 14, w + 28, h + 28);
  // Mowing stripes.
  for (let i = 0; i < 12; i += 1) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + (i * w) / 12, y, w / 12, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(CENTER.x, y); ctx.lineTo(CENTER.x, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2); ctx.fill();
  // Boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), CENTER.y - 130, 150, 260);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), CENTER.y - 78, 62, 156);
    ctx.beginPath(); ctx.arc(bx + dir * 108, CENTER.y, 30, side === 0 ? -Math.PI / 2.6 : Math.PI - Math.PI / 2.6, side === 0 ? Math.PI / 2.6 : Math.PI + Math.PI / 2.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx + dir * 108, CENTER.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Goals with nets.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), CENTER.y - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, CENTER.y - GOAL.half); ctx.lineTo(gx, CENTER.y + GOAL.half);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const ny = CENTER.y - GOAL.half + (i * GOAL.half * 2) / 5;
      ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + dir * GOAL.depth, ny); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(gx + dir * GOAL.depth, CENTER.y - GOAL.half); ctx.lineTo(gx + dir * GOAL.depth, CENTER.y + GOAL.half); ctx.stroke();
  }
}

function drawPlayer(ctx, p, controlled) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 13, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Control ring for the human's player.
  if (controlled) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.stroke();
  }
  // Kit: shirt circle, shorts, socks, number.
  ctx.fillStyle = team.shorts;
  ctx.beginPath(); ctx.arc(p.x, p.y + 8, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * 12, p.y + p.faceY * 12);
  ctx.lineTo(p.x + p.faceX * 20, p.y + p.faceY * 20);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Stamina arc under the controlled player.
  if (controlled) {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = p.stamina > 30 ? '#7fe3d0' : '#ff6b6b';
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2); ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 90;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 6, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, by, BALL_R * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222222'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ball.x, by, BALL_R * scale, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath(); ctx.arc(ball.x, by, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x - 5 * scale, by - 3 * scale, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 5 * scale, by - 3 * scale, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x, by + 5 * scale, 1.4, 0, Math.PI * 2); ctx.fill();
  // Motion streak when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 2.2, by - ball.vy * 2.2);
    ctx.lineTo(ball.x - ball.vx * 0.6, by - ball.vy * 0.6);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, world) {
  const w = 460; const h = 52;
  const x = (VIEW.width - w) / 2; const y = 8;
  ctx.fillStyle = 'rgba(10, 16, 36, 0.88)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ff8a5c';
  ctx.fillText('MERAPI', x + 78, y + 26);
  ctx.fillStyle = '#7fe3d0';
  ctx.fillText('SAMUDRA', x + w - 82, y + 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${world.score.merapi}  :  ${world.score.samudra}`, x + w / 2, y + 25);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  // A dark chip behind the clock + label so the crowd dots never fight the text.
  ctx.fillStyle = 'rgba(10, 16, 36, 0.72)';
  roundRect(ctx, x + w / 2 - 105, y + h + 2, 210, 44, 8); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillText(fmtClock(world.clock), x + w / 2, y + h + 13);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('SENJA CUP  •  FINAL', x + w / 2, y + h + 33);
}

function drawHud(ctx, world, muted) {
  const p = world.controlled;
  // Stamina bar, bottom left.
  ctx.fillStyle = 'rgba(10, 16, 36, 0.8)';
  roundRect(ctx, 18, 676, 210, 30, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', 30, 691);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 96, 685, 118, 10, 5); ctx.fill();
  ctx.fillStyle = p && p.stamina > 30 ? '#7fe3d0' : '#ff6b6b';
  if (p) { roundRect(ctx, 96, 685, Math.max(6, 118 * (p.stamina / 100)), 10, 5); ctx.fill(); }
  // Controls hint, bottom right.
  ctx.fillStyle = 'rgba(10, 16, 36, 0.8)';
  roundRect(ctx, VIEW.width - 452, 676, 434, 30, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move  •  SHIFT sprint  •  Z pass  •  X shoot  •  click pass  •  P pause', VIEW.width - 235, 691);
  if (muted) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('MUTED', VIEW.width - 40, 26);
  }
}

function drawBanner(ctx, world) {
  if (world.phase === 'goal' && world.goalBanner > 0) {
    const pop = Math.min(1, (170 - world.goalBanner) / 12);
    ctx.save();
    ctx.translate(CENTER.x, 300);
    ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(10, 16, 36, 0.85)';
    roundRect(ctx, -230, -52, 460, 104, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    roundRect(ctx, -230, -52, 460, 104, 16); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('GOAL!', 0, -12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(world.bannerSub, 0, 30);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(12, 10, 38, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SENJA CUP', CENTER.x, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Dusk Derby  —  Merapi FC vs Samudra FC', CENTER.x, 268);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Five-a-side under the floodlights. Two minutes. One cup.', CENTER.x, 312);
  ctx.fillText('You play Merapi, in ember red — the ringed player is yours.', CENTER.x, 342);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', CENTER.x, 420);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move  •  SHIFT to sprint  •  Z to pass  •  X to shoot  •  click to pass', CENTER.x, 470);
  ctx.fillText('Stamina drains when you sprint — a tired winger cannot chase.', CENTER.x, 498);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(12, 10, 38, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CENTER.x, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`Merapi ${world.score.merapi}  :  ${world.score.samudra} Samudra`, CENTER.x, 300);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(world.winnerText, CENTER.x, 356);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', CENTER.x, 420);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 10, 38, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', CENTER.x, CENTER.y);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Press P to resume', CENTER.x, CENTER.y + 44);
}

export function renderWorld(ctx, world, muted) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world.frame);
  drawStands(ctx, world);
  drawPitch(ctx);
  drawBoards(ctx);
  // Confetti behind the players so the pitch still reads.
  for (const c of world.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x - c.size / 2, c.y - c.size / 2, c.size, c.size);
  }
  // Keepers first, then outfield by y so nearer players overlap correctly.
  const sorted = world.players.slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === world.controlled && world.phase === 'play');
  drawBall(ctx, world.ball);
  drawScoreboard(ctx, world);
  drawHud(ctx, world, muted);
  drawBanner(ctx, world);
  if (world.paused) drawPaused(ctx);
  else if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'fulltime') drawFullTime(ctx, world);
}
