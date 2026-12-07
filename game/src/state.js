// Kampung Kickoff — state: the match itself. Teams, score, clock, phases
// (kickoff, play, goal, full-time) and who the human controls.

import { FORMATION, MATCH, PITCH, TEAMS } from './config.js';
import { makeBall, makePlayer, placeAtSpot, resetBall } from './physics.js';

export function createMatch() {
  const match = {
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseTime: 0,
    time: 0,
    clock: MATCH.durationSeconds,
    score: { home: 0, away: 0 },
    lastScorer: null,
    shotBy: null,
    players: [],
    ball: makeBall(),
    controlled: null,
    crowdJump: 0,
    message: '',
  };

  function buildTeams() {
    match.players = [];
    for (const teamKey of ['home', 'away']) {
      FORMATION.forEach((spot, i) => {
        const p = makePlayer(teamKey, spot, i);
        placeAtSpot(p, spot, teamKey);
        p.mates = match.players.filter((q) => q.team === teamKey);
        match.players.push(p);
      });
    }
    // Mates lists were built as players arrived; fill them completely now.
    for (const p of match.players) {
      p.mates = match.players.filter((q) => q.team === p.team);
    }
    match.controlled = match.players.find((p) => p.team === 'home' && p.role === 'striker');
  }

  function kickoff(concededBy) {
    for (const p of match.players) {
      const spot = FORMATION[p.index];
      placeAtSpot(p, spot, p.team);
      p.hasBall = false;
      p.stamina = 100;
      p.kickCooldown = 0;
    }
    resetBall(match.ball, PITCH.width / 2, PITCH.height / 2);
    // The team that conceded kicks off: their striker takes the ball.
    const kickTeam = concededBy ? (concededBy === 'home' ? 'away' : 'home') : 'home';
    const striker = match.players.find((p) => p.team === kickTeam && p.role === 'striker');
    striker.hasBall = true;
    match.ball.lastTouch = kickTeam;
    match.controlled = match.players.find((p) => p.team === 'home' && p.role === 'striker');
    match.phase = 'kickoff';
    match.phaseTime = 0;
  }

  function start() {
    buildTeams();
    kickoff(null);
    match.clock = MATCH.durationSeconds;
    match.score = { home: 0, away: 0 };
    match.time = 0;
    match.lastScorer = null;
  }

  function goal(teamKey) {
    match.score[teamKey] += 1;
    match.lastScorer = teamKey;
    match.phase = 'goal';
    match.phaseTime = 0;
    match.crowdJump = 1;
    match.message = teamKey === 'home' ? 'GOOOL! Elang Merah cetak gol!' : 'Gol Hiu Biru...';
  }

  function endMatch() {
    match.phase = 'fulltime';
    match.phaseTime = 0;
    const { home, away } = match.score;
    match.message =
      home > away
        ? 'PELUIT AKHIR — Elang Merah menang!'
        : away > home
          ? 'PELUIT AKHIR — Hiu Biru menang.'
          : 'PELUIT AKHIR — Imbang!';
  }

  // Pick the red outfielder nearest the ball for the human to drive.
  function autoSwitch() {
    if (match.phase !== 'play') return;
    const outfield = match.players.filter((p) => p.team === 'home' && p.role !== 'keeper');
    let best = match.controlled;
    let bestD = Infinity;
    for (const p of outfield) {
      const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (match.ball.lastTouch === 'away' && best !== match.controlled) {
      match.controlled = best;
    }
  }

  function cycleControl() {
    const outfield = match.players.filter((p) => p.team === 'home' && p.role !== 'keeper');
    const i = outfield.indexOf(match.controlled);
    match.controlled = outfield[(i + 1) % outfield.length];
  }

  return {
    match,
    start,
    kickoff,
    goal,
    endMatch,
    autoSwitch,
    cycleControl,
    TEAMS,
  };
}
