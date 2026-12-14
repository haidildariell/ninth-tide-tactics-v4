# The Ninth Tide — Reef Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/haidildariell/ninth-tide-tactics-v4/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/haidildariell/ninth-tide-tactics-v4/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Bounty: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

A complete turn-based tactics game for the make.fun bounty "Make the best
turn-based tactics game". Three battles on one reef chain: six heroes,
eight unit classes with combining abilities (pierce, splash, drag, mend,
bulwark, high shot), terrain cover and height bonuses, a combat forecast
with damage, hit chance and HP-before/after before every strike, enemy AI
that climbs to safety — and the ninth tide, which rises over the low
ground at the end of every third round and deals damage to anyone still
standing in it. Tiles about to take water pulse blue with a wave marker,
units carry name pills and HP bars, and big event banners announce tide
rises and kills mid-battle. Height is a weapon.

Play: `node serve.ts`, then open http://localhost:8080 — click a hero,
click a lit tile to move, click a red-ringed foe to attack, Space ends
the turn, R restarts, N advances after a win. Runs offline from static
files, no network requests, no libraries; sounds are synthesized with
WebAudio.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
game/ and screenshots/ and writes dossier.json via vendor/makefun-game.ts.
