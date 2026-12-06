// Undervisited Radar — rank the Roblox games most likely to break 100k visits.
// Reads /input/<id>.in (or MAKEFUN_INPUT_DIR), writes {"ranked": [...]} to
// /output/<id>.out (or MAKEFUN_OUTPUT_DIR). Node 22, stdlib only, no network.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { join, basename } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return 0;
  return n % 2 === 1 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

function mean(values) {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function std(values) {
  const m = mean(values);
  return Math.sqrt(mean(values.map((x) => (x - m) * (x - m))));
}

// Theil-Sen slope of log1p(daily visits) over the nonzero days; 0 when the
// history is too short to trust (fewer than 5 nonzero days), clipped to
// [-0.05, 0.20] so one wild swing cannot dominate the ranking.
function growthSlope(daily) {
  const pts = [];
  for (let i = 0; i < daily.length; i++) {
    if (daily[i] > 0) pts.push([i, Math.log1p(daily[i])]);
  }
  if (pts.length < 5) return 0;
  const slopes = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      slopes.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
    }
  }
  const s = median(slopes);
  return Math.max(-0.05, Math.min(0.2, s));
}

function gameScore(g) {
  const daily = g.daily_visits;
  const level = median(daily.slice(-3));
  const slope = growthSlope(daily);
  const last7 = daily.slice(-7);
  const m7 = mean(last7);
  const cv = m7 > 0 ? std(last7) / m7 : 0;
  const favShare = g.visits > 0 ? Math.min(g.favorites / g.visits, 0.15) : 0;
  const quality = (0.75 + 2 * favShare) * (0.85 + Math.min(g.avg_session_min, 25) / 50);
  const ageFactor = Math.exp(-Math.max(0, g.days_since_release - 40) / 80);
  return level * Math.exp(8 * slope) * Math.exp(-0.5 * cv) * quality * ageFactor;
}

// A game with no visits in the first half has no ratio to take: a game that
// only started in the second half counts as strongly growing (2), a game
// with no visits at all counts as flat (1). The median over hundreds of
// games makes either choice nearly invisible, but a guard keeps the
// division safe.
function weekPicks(games) {
  const ratios = games.map((g) => {
    const d = g.daily_visits;
    const half = Math.floor(d.length / 2);
    const first = d.slice(0, half).reduce((a, b) => a + b, 0);
    const second = d.slice(d.length - half).reduce((a, b) => a + b, 0);
    if (first > 0) return second / first;
    return second > 0 ? 2 : 1;
  });
  const drift = median(ratios);
  if (drift < 0.92) return 0;
  if (drift < 1.01) return 3;
  if (drift < 1.12) return 6;
  return 10;
}

const inFile = readdirSync(inputDir).filter((f) => f.endsWith(".in")).sort()[0];
const caseId = basename(inFile, ".in");
const snapshot = JSON.parse(readFileSync(join(inputDir, inFile), "utf8"));
const games = snapshot.games || [];

const count = weekPicks(games);
const ranked = games
  .filter((g) => g.visits < 25000)
  .map((g) => ({ id: g.id, score: gameScore(g) }))
  .sort((a, b) => (b.score - a.score) || (a.id < b.id ? -1 : 1))
  .slice(0, count)
  .map((x) => x.id);

mkdirSync(outputDir, { recursive: true });
const outPath = join(outputDir, caseId + ".out");
writeFileSync(outPath, JSON.stringify({ ranked: ranked }) + "\n", "utf8");
chmodSync(outPath, 0o644);
