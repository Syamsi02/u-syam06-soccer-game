// Kampung Kickoff — render: everything the eye sees. Pitch markings,
// goals, players, ball, crowd, scoreboard, clock and banners.
// All drawing is plain canvas 2D; no images are loaded.

import { BALL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  const m = PITCH.margin;
  const w = PITCH.width - m * 2;
  const h = PITCH.height - m * 2;
  // Grass with mowing stripes.
  ctx.fillStyle = '#2f8f3a';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = '#359e42';
      ctx.fillRect(m + (i * w) / 8, m, w / 8, h);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(m, m, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.width / 2, m);
  ctx.lineTo(PITCH.width / 2, PITCH.height - m);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? m : PITCH.width - m;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? m : PITCH.width - m - 118, PITCH.height / 2 - 118, 118, 236);
    ctx.strokeRect(side === 0 ? m : PITCH.width - m - 52, PITCH.height / 2 - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(x0 + dir * 118, PITCH.height / 2, 52, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [m, PITCH.height - m]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Penalty spots.
  for (const x of [m + 82, PITCH.width - m - 82]) {
    ctx.beginPath();
    ctx.arc(x, PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGoals(ctx) {
  const m = PITCH.margin;
  const top = PITCH.height / 2 - PITCH.goalMouth / 2;
  const h = PITCH.goalMouth;
  ctx.lineWidth = 5;
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? m : PITCH.width - m;
    const gx = side === 'left' ? x - PITCH.goalDepth : x;
    ctx.strokeStyle = '#f5f5f5';
    ctx.strokeRect(gx, top, PITCH.goalDepth, h);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (PITCH.goalDepth * i) / 4, top);
      ctx.lineTo(gx + (PITCH.goalDepth * i) / 4, top + h);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, top + (h * i) / 6);
      ctx.lineTo(gx + PITCH.goalDepth, top + (h * i) / 6);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
  }
}

function drawCrowd(ctx, jump, time) {
  // Stands: two rows of dots above and below the pitch that bounce on goals.
  for (const row of [14, 30]) {
    for (let x = 30; x < PITCH.width - 20; x += 18) {
      const bounce = jump > 0 ? Math.abs(Math.sin(time * 9 + x * 0.35)) * 7 * jump : 0;
      const palette = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c'];
      ctx.fillStyle = palette[(x / 18) % palette.length];
      ctx.beginPath();
      ctx.arc(x, row - bounce, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 30; x < PITCH.width - 20; x += 18) {
      const bounce = jump > 0 ? Math.abs(Math.sin(time * 9 + x * 0.5 + 2)) * 7 * jump : 0;
      const palette = ['#118ab2', '#ffd166', '#ef476f', '#f8f9fa', '#06d6a0'];
      ctx.fillStyle = palette[(x / 18 + 2) % palette.length];
      ctx.beginPath();
      ctx.arc(x, PITCH.height - row + bounce, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius - 2, PLAYER.radius, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ring under the human-controlled player.
  if (controlled === player) {
    ctx.strokeStyle = '#ffe66d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shirt, head and number.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), player.x, player.y + 6);
  // Stamina bar above the controlled player.
  if (controlled === player) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(player.x - w / 2, player.y - PLAYER.radius - 14, w, 6);
    ctx.fillStyle = player.stamina > 30 ? '#7CFC00' : '#ff5a5a';
    ctx.fillRect(player.x - w / 2 + 1, player.y - PLAYER.radius - 13, (w - 2) * (player.stamina / 100), 4);
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius, BALL.radius, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, ball.y - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, ball.y - 3, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 4, ball.y + 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, match) {
  const w = 420;
  const h = 54;
  const x = (PITCH.width - w) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(10,20,12,0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.textAlign = 'right';
  ctx.fillText('MERAH', x + 118, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BIRU', x + w - 118, y + h / 2);
  // Clock chip.
  ctx.fillStyle = '#ffe66d';
  roundRect(ctx, x + w / 2 - 34, y + h - 4, 68, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(clockText(match.clock), x + w / 2, y + h + 7);
}

function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, PITCH.height / 2 - 74, PITCH.width, 148);
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, PITCH.width / 2, PITCH.height / 2 - 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(subtitle, PITCH.width / 2, PITCH.height / 2 + 34);
}

function drawHints(ctx, charge) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 12, PITCH.height - 34, 700, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD gerak · Shift sprint · Spasi: tembak · X umpan · Klik: umpan · Q ganti pemain · R ulang', 22, PITCH.height - 21);
  if (charge > 0) {
    const w = 200;
    const x = PITCH.width - w - 16;
    const y = PITCH.height - 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 8, y, w + 16, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#333333';
    ctx.fillRect(x, y + 6, w, 12);
    ctx.fillStyle = charge > 0.66 ? '#ff5a5a' : '#ffe66d';
    ctx.fillRect(x, y + 6, w * charge, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TENAGA TEMBAKAN', x + w / 2, y + 12);
  }
}

export function render(ctx, game) {
  const { match, time } = game;
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);
  drawPitch(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, match.crowdJump, time);
  for (const p of match.players) drawPlayer(ctx, p, match.controlled, time);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  if (match.phase === 'kickoff') {
    drawBanner(ctx, 'KAMPUNG KICKOFF', 'Elang Merah vs Hiu Biru — tekan tombol apa saja untuk mulai');
  } else if (match.phase === 'goal') {
    drawBanner(ctx, match.lastScorer === 'home' ? 'GOOOL!' : 'GOL BIRU', match.message);
  } else if (match.phase === 'fulltime') {
    const { home, away } = match.score;
    drawBanner(ctx, `${home} - ${away}`, `${match.message} Tekan R untuk main lagi.`);
  }
  drawHints(ctx, game.charge);
}

export { MATCH };
