// Kampung Kickoff — physics: ball flight, player movement, tackles, goals.
// Pure numbers in, numbers out; no drawing and no DOM here.

import { BALL, PITCH, PLAYER } from './config.js';

export function makeBall() {
  return { x: PITCH.width / 2, y: PITCH.height / 2, vx: 0, vy: 0, lastTouch: null };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
}

export function kickBall(ball, fromX, fromY, targetX, targetY, power) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const speed = Math.min(power, BALL.maxSpeed);
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Advance the ball one step. Returns 'home' or 'away' when it crosses a
// goal line inside the mouth, otherwise null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const top = PITCH.margin;
  const bottom = PITCH.height - PITCH.margin;
  const left = PITCH.margin;
  const right = PITCH.width - PITCH.margin;
  const mouthTop = PITCH.height / 2 - PITCH.goalMouth / 2;
  const mouthBottom = PITCH.height / 2 + PITCH.goalMouth / 2;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;

  if (ball.y < top + BALL.radius) {
    ball.y = top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * BALL.bounce;
  }
  if (ball.y > bottom - BALL.radius) {
    ball.y = bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * BALL.bounce;
  }
  if (ball.x < left - PITCH.goalDepth) return 'away'; // into the left goal
  if (ball.x > right + PITCH.goalDepth) return 'home'; // into the right goal
  if (ball.x < left + BALL.radius && !inMouth) {
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.x > right - BALL.radius && !inMouth) {
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
  }
  return null;
}

export function makePlayer(team, spot, index) {
  return {
    team,
    role: spot.role,
    index,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: 100,
    hasBall: false,
    kickCooldown: 0,
    homeX: 0,
    homeY: 0,
  };
}

// Place a player at its formation spot. Home defends the left goal.
export function placeAtSpot(player, spot, teamKey) {
  const fieldW = PITCH.width - PITCH.margin * 2;
  const fieldH = PITCH.height - PITCH.margin * 2;
  const fx = teamKey === 'home' ? spot.x : 1 - spot.x;
  player.x = PITCH.margin + fx * fieldW;
  player.y = PITCH.margin + spot.y * fieldH;
  player.homeX = player.x;
  player.homeY = player.y;
  player.vx = 0;
  player.vy = 0;
}

export function movePlayer(player, dx, dy, dt, sprinting) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  player.vx = (dx / len) * speed;
  player.vy = (dy / len) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const top = PITCH.margin + PLAYER.radius;
  const bottom = PITCH.height - PITCH.margin - PLAYER.radius;
  const left = PITCH.margin + PLAYER.radius;
  const right = PITCH.width - PITCH.margin - PLAYER.radius;
  player.x = Math.max(left, Math.min(right, player.x));
  player.y = Math.max(top, Math.min(bottom, player.y));
}

// The ball sticks to a dribbling player; returns true while it is carried.
export function dribbleBall(ball, player) {
  if (!player.hasBall) return false;
  const dirX = player.vx;
  const dirY = player.vy;
  const len = Math.hypot(dirX, dirY);
  const nx = len > 1 ? dirX / len : 1;
  const ny = len > 1 ? dirY / len : 0;
  ball.x = player.x + nx * (PLAYER.radius + BALL.radius - 2);
  ball.y = player.y + ny * (PLAYER.radius + BALL.radius - 2);
  ball.vx = player.vx;
  ball.vy = player.vy;
  return true;
}

// A loose ball within reach is trapped by the nearest player.
export function trapBall(ball, players) {
  if (ball.vx !== 0 || ball.vy !== 0) {
    if (Math.hypot(ball.vx, ball.vy) > 320) return null;
  }
  let best = null;
  let bestD = PLAYER.tackleRadius;
  for (const p of players) {
    const d = distance(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    best.hasBall = true;
    ball.lastTouch = best.team;
    dribbleBall(ball, best);
  }
  return best;
}
