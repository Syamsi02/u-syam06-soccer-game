// Kampung Kickoff — main: the game loop. Wires input, physics, AI, state
// and render together; the only file that knows about the frame clock.

import { AI, MATCH, PITCH, PLAYER } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createMatch } from './state.js';
import {
  carrierStep,
  keeperStep,
  pressStep,
  supportStep,
} from './ai.js';
import {
  distance,
  dribbleBall,
  kickBall,
  stepBall,
  trapBall,
} from './physics.js';
import { render } from './render.js';
import { applyScene } from './scenes.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
canvas.width = PITCH.width;
canvas.height = PITCH.height;

const input = createInput(canvas);
const audio = createAudio();
const { match, start, kickoff, goal, endMatch, autoSwitch, cycleControl } = createMatch();

const game = { match, time: 0, charge: 0, frozen: false };
let chargeTime = 0;
let lastNow = performance.now();

start();

// A ?scene= value stages a frozen moment for screenshots; live play
// ignores it. The match still renders through the normal renderer.
const sceneName = new URLSearchParams(window.location.search).get('scene');
if (sceneName) {
  game.frozen = applyScene(match, sceneName);
}

function opponentGoalX() {
  return PITCH.width - PITCH.margin;
}

function ownGoalX() {
  return PITCH.margin;
}

function shoot(controlled, power) {
  const gx = opponentGoalX();
  const gy = PITCH.height / 2 + (Math.random() - 0.5) * 60;
  controlled.hasBall = false;
  kickBall(match.ball, controlled.x, controlled.y, gx, gy, power);
  match.ball.lastTouch = 'home';
  match.shotBy = 'home';
  audio.kick(power);
}

function passTo(controlled, tx, ty) {
  let best = null;
  let bestScore = Infinity;
  for (const mate of controlled.mates) {
    if (mate === controlled || mate.role === 'keeper') continue;
    const angle = Math.atan2(ty - controlled.y, tx - controlled.x);
    const mateAngle = Math.atan2(mate.y - controlled.y, mate.x - controlled.x);
    let diff = Math.abs(angle - mateAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const d = distance(controlled.x, controlled.y, mate.x, mate.y);
    const score = diff * 300 + d * 0.2;
    if (score < bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  controlled.hasBall = false;
  kickBall(match.ball, controlled.x, controlled.y, best.x, best.y, PLAYER.passPower);
  match.ball.lastTouch = 'home';
  audio.kick(PLAYER.passPower);
}

function stepHuman(dt, edges) {
  const controlled = match.controlled;
  if (!controlled) return;
  if (edges.switchPressed) cycleControl();
  if (controlled.hasBall) {
    // Charging a shot: hold Space, release to fire.
    if (input.shootHeld) {
      chargeTime += dt;
      game.charge = Math.min(1, chargeTime / 0.9);
    } else if (chargeTime > 0.05) {
      const power = PLAYER.kickPower + (PLAYER.chargedKickPower - PLAYER.kickPower) * game.charge;
      shoot(controlled, power);
      chargeTime = 0;
      game.charge = 0;
    }
    if (edges.passPressed) passTo(controlled, controlled.x + 200, controlled.y);
    if (edges.mouseClicked) passTo(controlled, edges.clickX, edges.clickY);
  } else {
    chargeTime = 0;
    game.charge = 0;
    if (edges.mouseClicked) {
      // Clicking without the ball sends the controlled player there.
      controlled.clickTarget = { x: edges.clickX, y: edges.clickY };
    }
  }
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0 && controlled.clickTarget) {
    const d = distance(controlled.x, controlled.y, controlled.clickTarget.x, controlled.clickTarget.y);
    if (d < 12) controlled.clickTarget = null;
    else {
      dx = controlled.clickTarget.x - controlled.x;
      dy = controlled.clickTarget.y - controlled.y;
    }
  }
  const sprinting = input.sprint && controlled.stamina > 1 && (dx !== 0 || dy !== 0);
  if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - PLAYER.sprintDrainPerSecond * dt);
  else controlled.stamina = Math.min(100, controlled.stamina + PLAYER.staminaRegenPerSecond * dt);
  const len = Math.hypot(dx, dy);
  if (len > 0.01) {
    const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    controlled.x += (dx / len) * speed * dt;
    controlled.y += (dy / len) * speed * dt;
    controlled.x = Math.max(PITCH.margin + PLAYER.radius, Math.min(PITCH.width - PITCH.margin - PLAYER.radius, controlled.x));
    controlled.y = Math.max(PITCH.margin + PLAYER.radius, Math.min(PITCH.height - PITCH.margin - PLAYER.radius, controlled.y));
    controlled.vx = (dx / len) * speed;
    controlled.vy = (dy / len) * speed;
  } else {
    controlled.vx = 0;
    controlled.vy = 0;
  }
  if (controlled.hasBall) dribbleBall(match.ball, controlled);
}

function stepTeam(dt) {
  for (const p of match.players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    if (p === match.controlled) continue;
    if (p.role === 'keeper') {
      keeperStep(p, match.ball, dt);
      continue;
    }
    if (p.hasBall) {
      const mates = p.mates;
      const action = carrierStep(p, match.ball, mates, dt, match);
      if (action === 'shoot') audio.kick(PLAYER.chargedKickPower);
      if (action === 'pass') audio.kick(PLAYER.passPower);
      continue;
    }
    if (p.team === 'away') pressStep(p, match.ball, dt);
    else if (match.ball.lastTouch === 'away') pressStep(p, match.ball, dt);
    else supportStep(p, match.ball, dt);
    if (p.hasBall) dribbleBall(match.ball, p);
  }
}

function step(dt, edges) {
  match.time += dt;
  match.phaseTime += dt;
  if (match.crowdJump > 0) match.crowdJump = Math.max(0, match.crowdJump - dt * 0.35);

  if (match.phase === 'kickoff') {
    if (input.anyKeyPressed || match.phaseTime > MATCH.kickoffPauseSeconds) {
      match.phase = 'play';
      match.phaseTime = 0;
      audio.unlock();
      audio.whistle(false);
    }
    return;
  }
  if (match.phase === 'goal') {
    if (match.phaseTime > MATCH.goalCelebrationSeconds) {
      if (match.clock <= 0) endMatch();
      else kickoff(match.lastScorer);
    }
    return;
  }
  if (match.phase === 'fulltime') {
    if (edges.restartPressed) {
      start();
      audio.whistle(false);
    }
    return;
  }

  // Play phase.
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch();
    audio.whistle(true);
    return;
  }
  autoSwitch();
  stepHuman(dt, edges);
  stepTeam(dt);

  // Ball: carried, trapped, or free.
  const carrier = match.players.find((p) => p.hasBall);
  if (!carrier) {
    const scorer = stepBall(match.ball, dt);
    if (scorer) {
      goal(scorer);
      audio.cheer();
      audio.whistle(false);
      return;
    }
    const trapper = trapBall(match.ball, match.players);
    if (trapper && trapper.team === 'home' && trapper !== match.controlled) {
      match.controlled = trapper;
    }
  } else if (carrier !== match.controlled) {
    dribbleBall(match.ball, carrier);
  }

  // Tackles: a defender close to the carrier steals a fast ball.
  if (carrier) {
    for (const p of match.players) {
      if (p.team === carrier.team || p.kickCooldown > 0) continue;
      if (distance(p.x, p.y, match.ball.x, match.ball.y) < PLAYER.tackleRadius) {
        carrier.hasBall = false;
        p.hasBall = true;
        match.ball.lastTouch = p.team;
        p.kickCooldown = 0.5;
        audio.kick(200);
        break;
      }
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  game.time += dt;
  const edges = input.consumeEdges();
  if (!game.frozen) step(dt, edges);
  render(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
