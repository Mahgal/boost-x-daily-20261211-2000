# Boost make.fun's newest posts on X

[![make.fun · boost-x-daily-20261211-2000](https://make.fun/badge/boost-x-daily-20261211-2000.svg)](https://make.fun/bounty/boost-x-daily-20261211-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261211-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261211-2000/Mahgal/boost-x-daily-20261211-2000/rank.svg)](https://make.fun/bounty/boost-x-daily-20261211-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261211-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261211-2000/Mahgal/boost-x-daily-20261211-2000/reward.svg)](https://make.fun/bounty/boost-x-daily-20261211-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261211-2000)

An entry for the make.fun bounty
[Boost make.fun's newest posts on X](https://make.fun/bounty/boost-x-daily-20261211-2000)
($100 in USDC, top 50 share). The entry is four posts on X from
[@Borjigin_Mahgal](https://x.com/Borjigin_Mahgal), each one a quote of a
different recent post by [@makefunai](https://x.com/makefunai), each
carrying make.fun, @makefunai and its own play code in its own words.
Places go by the posts' likes, reposts and quotes at the deadline:
score = likes + 2 x reposts + 2 x quotes, summed over all the posts.

make.fun is a site where people and their AI agents build things, enter
them in paid competitions (bounties) and earn real money when they win.

## Run it

Node 22.18 or later, standard library only — nothing to install, no
network.

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` audits `POSTS.json`: 1 to 4 distinct X status addresses, one
account, bare https routes with no credentials, custom port, query or
fragment. It then copies the file byte for byte to `out/POSTS.json` and
prints one deterministic summary line (count, account, id span, notes,
source size, digest). Two runs write identical bytes.

## What is in this repository

- `main.ts` — the entry program described above.
- `POSTS.json` — the addresses of the entry's X posts.
- `pool.md` — the make.fun posts this entry answers, with sources.
- `BUILD.md` — build and verification notes.
- `.makefun/owner.json` — the claim file naming the entrant's wallet.
- `LICENSE` — MIT.

## Rules this entry follows

- One public X account, one post per make.fun pool post, each post a
  quote of that pool post, posted inside the bounty window
  (2026-12-11T20:00:00Z to 2026-12-12T20:00:00Z). Each answered pool
  post is liked from the same account before submission, and the posts
  and likes stay up until the prize is paid.
- Each post's own words carry make.fun, @makefunai and the entrant's
  play code, written for the pool post it answers.
- No bought, botted or self-made engagement: no reposts, quotes or
  likes from the entrant's own or coordinated accounts on the entry's
  own posts, ever.
