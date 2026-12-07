// Kampung Kickoff — scenes: fixed, staged states for the screenshots.
// A ?scene= value freezes the match in a readable moment; the game still
// renders through its own code, so every shot is a real render.

import { PITCH } from './config.js';

function place(match, team, role, fx, fy) {
  const p = match.players.find((q) => q.team === team && q.role === role);
  if (!p) return;
  p.x = PITCH.margin + fx * (PITCH.width - PITCH.margin * 2);
  p.y = PITCH.margin + fy * (PITCH.height - PITCH.margin * 2);
}

export function applyScene(match, name) {
  if (!name) return false;
  const ball = match.ball;
  if (name === 'kickoff') {
    match.phase = 'kickoff';
    match.clock = 120;
    match.score = { home: 0, away: 0 };
    return true;
  }
  if (name === 'attack') {
    match.phase = 'play';
    match.clock = 74;
    match.score = { home: 0, away: 0 };
    place(match, 'home', 'striker', 0.72, 0.45);
    place(match, 'home', 'midfield', 0.58, 0.62);
    place(match, 'away', 'defender', 0.82, 0.35);
    place(match, 'away', 'keeper', 0.94, 0.5);
    ball.x = PITCH.margin + 0.72 * (PITCH.width - PITCH.margin * 2) + 18;
    ball.y = PITCH.height / 2 - 12;
    ball.vx = 0;
    ball.vy = 0;
    const striker = match.players.find((p) => p.team === 'home' && p.role === 'striker');
    striker.hasBall = true;
    match.controlled = striker;
    return true;
  }
  if (name === 'goal') {
    match.phase = 'goal';
    match.phaseTime = 1.2;
    match.clock = 58;
    match.score = { home: 1, away: 0 };
    match.lastScorer = 'home';
    match.message = 'GOOOL! Elang Merah cetak gol!';
    match.crowdJump = 1;
    ball.x = PITCH.width - PITCH.margin + 12;
    ball.y = PITCH.height / 2;
    ball.vx = 0;
    ball.vy = 0;
    place(match, 'home', 'striker', 0.78, 0.5);
    place(match, 'home', 'midfield', 0.62, 0.35);
    place(match, 'away', 'keeper', 0.93, 0.62);
    return true;
  }
  if (name === 'fulltime') {
    match.phase = 'fulltime';
    match.phaseTime = 0.5;
    match.clock = 0;
    match.score = { home: 2, away: 1 };
    match.message = 'PELUIT AKHIR — Elang Merah menang!';
    match.crowdJump = 0.4;
    ball.x = PITCH.width / 2;
    ball.y = PITCH.height / 2;
    ball.vx = 0;
    ball.vy = 0;
    return true;
  }
  return false;
}
