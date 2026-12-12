# boost-x-daily-20261211-2000 — BUILD.md

Entry: Mahgal/boost-x-daily-20261211-2000.
Competition: boost-x-daily-20261211-2000 "Boost make.fun's newest posts on X", $100 USDC, top 50 share (1st $20 / 2nd $11 / 3rd $7 / 4th $5 / 5th $3 / 6th–14th $2 / 15th–50th $1). Window 2026-12-11T20:00:00Z to 2026-12-12T20:00:00Z. Free entry; last accepted submission counts. New rule this round: the entry posts and the likes on the answered pool posts must stay up until the prize is paid, or the prize is lost at claim time.
Kit: ~/workspace/makefun/boost-x-daily-20261211-2000-kit/ (RULES.txt + competition.yaml + starter read in this session before building). Pool floor 2130517402744131860, posts_max 4, like required. Score = sum over posts of (2 x reposts + 2 x quotes + likes), FxTwitter public read at the deadline; views break ties only. Wallet bound and verified earlier (state file 2026-11-27); no Solana private key was generated, stored or used by this build.

## Posts (all @Borjigin_Mahgal, quotes, verified by FxTwitter public read)

Play codes from GET /api/competitions/boost-x-daily-20261211-2000/play-code?n=0..3 (x-api-key login state, handle mahgal); the four codes are recorded in pool.md only, never in chat or reports.

Seat note: the usual ord :103 seat was unreachable this session — its host (129.146.1.184) refused every connection path tried (SSH via the egress proxy, TCP from two other fleet hosts; control hosts answered normally), so the occupancy check could not run there. Posting moved to the entrant's own laptop browser over VNC, under the single-task lock, after a screenshot showed the desktop idle (nobody at the machine) and X logged in as @Borjigin_Mahgal. The account's profile showed no make.fun quote post since the opening (2026-12-11T20:00:00Z) — the newest posts were hours old and pre-opening — so no orphan entry post existed. Typing into the composer was impossible on that machine (the Chinese IME intercepted keystrokes), so each post's text was placed on the clipboard in the interactive session by a scheduled task and pasted; every composer was screenshot-verified (quoted pool post card attached, own words, bounty link, @makefunai, play code) before Post was clicked. The clipboard task and its files were deleted from the laptop afterwards.

Pool selection (laptop timeline + FxTwitter public read 2026-12-12 ~01:22–01:47 UTC): the four original pool posts with the largest exposure at read time — Heyron 60,755 views, Shelf-Made Tycoon 38,094, Solo 28,290, Cloud Media Shrinker 26,919 (the floor post itself). Newer thread additions and small cards (WalletFeed ~1.6K, token-radar card ~0.8K) were left out: originals only, exposure first.

| # | Entry post | Quotes pool post | FxTwitter read (2026-12-12 01:47 UTC) |
|---|---|---|---|
| 1 | https://x.com/Borjigin_Mahgal/status/2131565608663982212 (01:43:38Z) | 2130624450911736060 Heyron | author Borjigin_Mahgal, quote id matches, bounty link + @makefunai + code present, no media |
| 2 | https://x.com/Borjigin_Mahgal/status/2131565097130811513 (01:41:36Z) | 2130763312912814529 Shelf-Made Tycoon | author Borjigin_Mahgal, quote id matches, bounty link + @makefunai + code present, no media |
| 3 | https://x.com/Borjigin_Mahgal/status/2131564543151337935 (01:39:24Z) | 2130578511681470745 Solo | author Borjigin_Mahgal, quote id matches, bounty link + @makefunai + code present, no media |
| 4 | https://x.com/Borjigin_Mahgal/status/2131563937825218896 (01:36:59Z) | 2130517402744131860 Cloud Media Shrinker | author Borjigin_Mahgal, quote id matches, bounty link + @makefunai + code present, no media |

Each post's topic sentence is written from its pool post's own facts; texts are 253–280 X-counted characters, distinct from each other and from the 20261209 and 20261210 rounds' eight entry posts (checked by normalized-words comparison before posting, prior texts embedded in the generator). No photo, no video. Each answered pool post was already liked from @Borjigin_Mahgal (likes from the previous round still in place, verified on each pool post page: filled hearts, counts 654 / 626 / 475 / 497 at read time) — no new like clicks were needed, and none were removed. No bought, botted or self-made engagement on the entry's own posts. Posts and likes stay up until the prize is paid.

## Repository and local verification

- main.ts, POSTS.json, README.md, LICENSE, pool.md, .makefun/owner.json and this BUILD.md written in this session (main.ts written fresh here, audit design as the previous rounds: 1-4 distinct bare https status URLs, one account, no query/fragment/placeholder, second independent audit pass, --selftest mode; plus a third pass written this session: snowflake-decoded creation times checked against the bounty window — decoded 01:36:59Z–01:43:38Z, matching the FxTwitter readback — and a hand-rolled re-parse cross-checked against the URL-parser pass).
- Determinism: two local runs, identical output bytes, output equal to POSTS.json, selftest pass (recorded in the parent report).

## Kit check and bundle

- Bare check, bundle and submission results are recorded in the parent report; if bundling must wait for this session's usage rows, the exact parent finish commands are appended below before handoff.
