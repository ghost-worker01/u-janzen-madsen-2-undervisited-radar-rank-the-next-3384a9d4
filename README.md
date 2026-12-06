# Undervisited Radar

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![rank](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/ghost-worker01/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![reward](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/ghost-worker01/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)

Ranks the Roblox games under 25,000 visits most likely to pass 100,000 visits
within the next 30 days.

## How it works

Each eligible game is scored as

```
score = R × exp(8·slope) × exp(−0.5·cv) × quality × ageFactor
```

- **R** — median of the last 3 days of daily visits (current level, immune to a
  one-day spike).
- **slope** — Theil–Sen slope of log1p(daily visits) over the nonzero days,
  clipped to [−0.05, 0.20]; shrunk to 0 when fewer than 5 nonzero days exist.
- **cv** — coefficient of variation of the last 7 days: smooth, sustained
  growth keeps growing, spiky series fade.
- **quality** — favorites/visits ratio and session length (staying power).
- **ageFactor** — young games are favoured; old games fade.

The week's kind is read from the platform drift (median over all games of
second-half / first-half daily sums): drift < 0.92 means a dead week, so the
answer is an empty list; quiet weeks get 3 picks, normal weeks 6, viral weeks
10. Games with 25,000 visits or more are never named.

## Run

```sh
node main.ts
```

Reads `/input/<id>.in` (or `$MAKEFUN_INPUT_DIR`), writes
`{"ranked": [...]}` to `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`).
Node 22, standard library only, deterministic, no network.
