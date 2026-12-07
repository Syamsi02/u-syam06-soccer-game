// Kampung Kickoff — match setup: pitch size, teams, timings, tuning.
// One clear job: every number the rest of the game reads lives here.

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass border around the touchlines
  goalDepth: 26,
  goalMouth: 150,
  lineWidth: 3,
};

export const MATCH = {
  durationSeconds: 120, // a full match lasts two minutes
  goalCelebrationSeconds: 3,
  kickoffPauseSeconds: 1,
  maxGoalsForMercy: 99,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Elang Merah',
    short: 'MERAH',
    shirt: '#e23b3b',
    trim: '#ffffff',
    socks: '#7a1010',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Hiu Biru',
    short: 'BIRU',
    shirt: '#2b6fe3',
    trim: '#cfe4ff',
    socks: '#0d2f6e',
    attacksRight: false,
  },
};

// 5-a-side: keeper + 4 outfielders. Spots are fractions of the pitch
// from the team's own goal, so the same table serves both sides.
export const FORMATION = [
  { role: 'keeper', x: 0.05, y: 0.5 },
  { role: 'defender', x: 0.24, y: 0.28 },
  { role: 'defender', x: 0.24, y: 0.72 },
  { role: 'midfield', x: 0.45, y: 0.5 },
  { role: 'striker', x: 0.62, y: 0.5 },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 205,
  sprintSpeed: 305,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 22,
  kickPower: 560,
  chargedKickPower: 880,
  passPower: 430,
  tackleRadius: 26,
};

export const BALL = {
  radius: 9,
  friction: 0.985, // velocity kept per frame at 60fps
  stopSpeed: 6,
  maxSpeed: 980,
  bounce: 0.62,
};

export const AI = {
  pressDistance: 150, // opponent chases the ball inside this range
  supportDistance: 170, // teammates spread out this far from the ball
  keeperLine: 0.08, // keeper stays this far off its own line
  reactionSeconds: 0.12,
  shootDistance: 320,
  passCooldownSeconds: 1.6,
};
