// Kampung Kickoff — AI: where each computer-controlled player runs and
// when it shoots or passes. The human's team-mates hold shape; the
// blue side presses, shoots when close and passes out of trouble.

import { AI, FORMATION, PITCH, PLAYER } from './config.js';
import { distance, kickBall, movePlayer } from './physics.js';

function goalX(teamKey) {
  return teamKey === 'home'
    ? PITCH.width - PITCH.margin
    : PITCH.margin;
}

function ownGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.margin : PITCH.width - PITCH.margin;
}

function steer(player, tx, ty, dt, sprint) {
  movePlayer(player, tx - player.x, ty - player.y, dt, sprint);
}

function nearestTeammate(player, mates) {
  let best = null;
  let bestD = Infinity;
  for (const m of mates) {
    if (m === player || m.role === 'keeper') continue;
    const d = distance(player.x, player.y, m.x, m.y);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}

// A keeper shuffles along its line, tracking the ball's height.
export function keeperStep(player, ball, dt) {
  const gx = ownGoalX(player.team) + (player.team === 'home' ? 14 : -14);
  const ty = PITCH.height / 2 + (ball.y - PITCH.height / 2) * 0.45;
  const targetY = Math.max(
    PITCH.height / 2 - PITCH.goalMouth / 2 - 10,
    Math.min(PITCH.height / 2 + PITCH.goalMouth / 2 + 10, ty),
  );
  steer(player, gx, targetY, dt, false);
  if (player.hasBall) {
    const mate = nearestTeammate(player, player.mates || []);
    if (mate) {
      player.hasBall = false;
      kickBall(ball, player.x, player.y, mate.x, mate.y, PLAYER.passPower);
    }
  }
}

// Teammates of the human: drift to a spot between their home position
// and the ball, keeping width so a pass always has an outlet.
export function supportStep(player, ball, dt) {
  const spread = AI.supportDistance;
  const dir = player.team === 'home' ? 1 : -1;
  const tx = player.homeX + (ball.x - player.homeX) * 0.35 + dir * spread * 0.25;
  const ty = player.homeY + (ball.y - player.homeY) * 0.35;
  const clampedY = Math.max(
    PITCH.margin + 30,
    Math.min(PITCH.height - PITCH.margin - 30, ty),
  );
  steer(player, tx, clampedY, dt, false);
}

// The blue side, and any red outfielder without the ball when the blue
// side owns it: chase the ball when close, otherwise hold shape.
export function pressStep(player, ball, dt) {
  const d = distance(player.x, player.y, ball.x, ball.y);
  if (d < AI.pressDistance) {
    steer(player, ball.x, ball.y, dt, d > 90);
  } else {
    supportStep(player, ball, dt);
  }
}

// Decisions for the player carrying the ball: shoot when in range of the
// goal the team attacks, otherwise pass to the most open mate.
export function carrierStep(player, ball, mates, dt, state) {
  const gx = goalX(player.team);
  const gy = PITCH.height / 2;
  const dGoal = distance(player.x, player.y, gx, gy);
  if (dGoal < AI.shootDistance) {
    const aimY = gy + (Math.random() - 0.5) * (PITCH.goalMouth * 0.6);
    player.hasBall = false;
    kickBall(ball, player.x, player.y, gx, aimY, PLAYER.chargedKickPower);
    state.shotBy = player.team;
    return 'shoot';
  }
  if (state.time - (player.lastPassAt || -99) > AI.passCooldownSeconds) {
    const mate = nearestTeammate(player, mates);
    if (mate && distance(player.x, player.y, mate.x, mate.y) > 60) {
      player.hasBall = false;
      player.lastPassAt = state.time;
      kickBall(ball, player.x, player.y, mate.x, mate.y, PLAYER.passPower);
      return 'pass';
    }
  }
  // Dribble toward the goal the team attacks, with a little weave.
  const weave = Math.sin(state.time * 2 + player.index) * 40;
  steer(player, gx, gy + weave, dt, dGoal > 200);
  return 'dribble';
}

export { FORMATION };
