// Senja Cup — Dusk Derby: shared tuning for the whole game.
// One place for every number the pitch, the players and the ball use,
// so render.js, world.js and ai.js never disagree about the field.
export const VIEW = { width: 1280, height: 720 };

// The pitch sits between two crowd stands; the scoreboard floats above it.
export const PITCH = { x: 64, y: 118, w: 1152, h: 500 };
export const GOAL = { half: 78, depth: 26 }; // goal-mouth half-height, net depth
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

export const MATCH_SECONDS = 120; // a two-minute Senja Cup final
export const PLAYER_R = 15;
export const BALL_R = 8;

// Teams: Merapi (home, ember red, attacks right) vs Samudra (away, ocean teal).
export const TEAMS = {
  merapi: {
    key: 'merapi', name: 'MERAPI', full: 'Merapi FC', short: 'MER',
    shirt: '#e8491d', shorts: '#7a1f0b', socks: '#ffb347', trim: '#ffd166',
    attacks: 1, // +x
  },
  samudra: {
    key: 'samudra', name: 'SAMUDRA', full: 'Samudra FC', short: 'SAM',
    shirt: '#0e7c86', shorts: '#083b4d', socks: '#7fe3d0', trim: '#b8fff1',
    attacks: -1, // -x
  },
};

// Formation anchors as fractions of the pitch (x along attack, y across).
// Each side fields five: one keeper, two defenders, one midfielder, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.50 },
  { role: 'DF', x: 0.22, y: 0.26 },
  { role: 'DF', x: 0.22, y: 0.74 },
  { role: 'MF', x: 0.46, y: 0.50 },
  { role: 'FW', x: 0.66, y: 0.50 },
];

export const PHYSICS = {
  playerAccel: 0.55,
  playerMax: 3.1, // px per frame at 60 fps
  sprintMult: 1.38,
  tiredMult: 0.82,
  staminaDrain: 0.55, // per frame while sprinting
  staminaRegen: 0.28, // per frame while not sprinting
  staminaMinSprint: 12,
  ballFriction: 0.982,
  ballMax: 15,
  dribbleOffset: 20, // ball sits this far ahead of its carrier
  passSpeed: 9.5,
  shootSpeed: 14.5,
  stealRadius: 18,
  stealCooldown: 45, // frames between steal attempts
  keeperRush: 110, // ball distance that makes the keeper rush out
};

export const SHOT_NAMES = ['1-cover.jpg', '2-pass.jpg', '3-goal.jpg', '4-fulltime.jpg'];
