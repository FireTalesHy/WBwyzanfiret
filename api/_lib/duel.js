// Règles des duels ONE PIXEL : mêmes chances pour tout le monde, 10 tirages, deux jokers.
// Un duel est un journal d'événements (une liste Redis) ; l'état se recalcule toujours en le relisant dans l'ordre,
// donc deux joueurs qui agissent en même temps ne peuvent rien casser et un joker ne sert jamais deux fois.
// Le jeu a la même table et les mêmes règles dans play/src/core/duel.js (dépôt OnePixel).
const crypto = require("crypto");

// sur 10 000 tirages, de Commun à AU-DELÀ : AU-DELÀ sort 10 fois, soit 1 sur 1 000
const WEIGHTS = [3002, 2000, 1400, 1000, 720, 500, 360, 260, 190, 140, 105, 80, 60, 48, 38, 30, 24, 19, 14, 10];
const POINTS = [1, 2, 4, 7, 12, 20, 30, 45, 65, 90, 120, 160, 210, 270, 340, 420, 520, 640, 800, 1000];
const DRAWS = 10, MAX = 4, IDLE = 45000;

function roll(rand = (n) => crypto.randomInt(n)) {
  let r = rand(10000), t = 0;
  while (t < WEIGHTS.length - 1 && r >= WEIGHTS[t]) r -= WEIGHTS[t++];
  return { t, s: rand(1000000) };
}

/** Score : le joker double un tirage, et deux raretés identiques de suite comptent double (« doublé »). */
function score(draws) {
  let sum = 0;
  draws.forEach((d, i) => { sum += POINTS[d.t] * (d.x ? 2 : 1) * (i && draws[i - 1].t === d.t ? 2 : 1); });
  return sum;
}

/** Relit le journal. Événements : c créer · j rejoindre · s lancer · d tirer · r relancer · f terminer · g fantôme · a tirages automatiques · q partir */
function replay(events) {
  const st = { mode: null, host: null, created: 0, start: 0, players: [], over: false, dead: false };
  const by = (i) => st.players.find((p) => p.i === i);
  const add = (ev, extra = {}) => { st.players.push({ i: ev.i, n: ev.n, draws: [], re: false, x2: false, done: false, last: ev.at, ...extra }); };
  const check = (p) => { if (p.draws.length >= DRAWS && (p.re || p.end)) p.done = true; };
  for (const ev of events) {
    if (ev.e === "c" && !st.mode) { st.mode = ev.m; st.host = ev.i; st.created = ev.at; add(ev); if (ev.m === "daily") st.start = ev.at; continue; }
    if (!st.mode) continue;
    if (ev.e === "j" || ev.e === "c") {
      if (st.start || by(ev.i) || st.mode === "daily" || st.players.length >= (st.mode === "quick" ? 2 : MAX)) continue;
      add(ev); if (st.mode === "quick") st.start = ev.at;
    } else if (ev.e === "q") {
      if (st.start) continue;
      st.players = st.players.filter((p) => p.i !== ev.i);
      if (!st.players.length) st.dead = true; else if (st.host === ev.i) st.host = st.players[0].i;
    } else if (ev.e === "s") {
      if (!st.start && ev.i === st.host && st.players.length > 1) st.start = ev.at;
    } else if (ev.e === "g") {
      if (st.start || st.mode !== "quick") continue;
      st.start = ev.at; add({ ...ev, i: "ghost" }, { ghost: true, robot: !!ev.b, draws: ev.l.slice(0, DRAWS), re: ev.l.some((d) => d.re), x2: ev.l.some((d) => d.x), done: true });
    } else {
      const p = by(ev.i); if (!p || !st.start || p.done || p.ghost) continue;
      if (ev.e === "d" && p.draws.length < DRAWS) { const x = !!ev.x && !p.x2; if (x) p.x2 = true; p.draws.push({ t: ev.t, s: ev.s, ...(x ? { x: 1 } : {}) }); p.last = ev.at; }
      else if (ev.e === "r" && !p.re && p.draws.length) { p.re = true; const d = p.draws[p.draws.length - 1]; d.t = ev.t; d.s = ev.s; d.re = 1; p.last = ev.at; }
      else if (ev.e === "f" && p.draws.length >= DRAWS) p.end = true;
      else if (ev.e === "a") { for (const d of ev.l) if (p.draws.length < DRAWS) p.draws.push({ t: d.t, s: d.s }); p.end = true; p.auto = true; }
      check(p);
    }
  }
  if (st.start) st.over = st.players.every((p) => p.done);
  return st;
}

/** Joueurs partis en plein duel : leurs tirages se font tout seuls au bout de 45 s sans rien faire. */
const idle = (st, now) => (st.start && !st.over && st.mode !== "daily" ? st.players.filter((p) => !p.done && now - Math.max(p.last, st.start) > IDLE) : []);

/** Points gagnés (on n'en perd jamais) : humains 30 / 12 / 8 / 5, égalité en tête 18 ; fantôme 15 / 4 / 8 ; AU-DELÀ : +20. */
function awards(st) {
  const sc = st.players.map((p) => score(p.draws)), out = {}, ghost = st.players.some((p) => p.ghost), best = Math.max(...sc), tie = sc.filter((v) => v === best).length > 1;
  st.players.forEach((p, k) => {
    if (p.ghost) return;
    const rank = sc.filter((v) => v > sc[k]).length, bonus = p.draws.some((d) => d.t === 19) ? 20 : 0;
    let pts;
    if (st.mode === "daily") pts = 10; else if (ghost) pts = rank ? 4 : tie ? 8 : 15; else pts = rank === 0 ? (tie ? 18 : 30) : [0, st.players.length === 2 ? 8 : 12, 8, 5][rank];
    out[p.i] = { rank, pts: pts + bonus, win: st.mode !== "daily" && rank === 0 && !tie };
  });
  return out;
}

/** Ce que voit le jeu. Les tirages du fantôme ne se dévoilent qu'au rythme du joueur. */
function view(code, st, now) {
  const seen = Math.max(0, ...st.players.filter((p) => !p.ghost).map((p) => p.draws.length)), all = st.over || st.players.every((p) => p.ghost || p.done);
  return { code, mode: st.mode, host: st.host, start: st.start, over: st.over, now, players: st.players.map((p) => {
    const draws = p.ghost && !all ? p.draws.slice(0, seen) : p.draws;
    return { i: p.i, n: p.n, ghost: !!p.ghost, robot: !!p.robot, draws, re: p.ghost && !all ? draws.some((d) => d.re) : p.re, x2: p.ghost && !all ? draws.some((d) => d.x) : p.x2, done: p.ghost ? all : p.done, auto: !!p.auto, score: score(draws) };
  }) };
}
module.exports = { WEIGHTS, POINTS, DRAWS, MAX, IDLE, roll, score, replay, idle, awards, view };
