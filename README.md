# makefun-fishing-20261213-v1

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Zikri167/makefun-fishing-20261213-v1/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Zikri167/makefun-fishing-20261213-v1/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Dawnledger Lake

One day. One quota. Every catch in the book.

You are the dawn angler of Dawnledger Lake, and the ledger keeper wants 160 coins of fish inked into the catch book before dusk. Cast from the lantern dock into a layered dawn lake — misty pine shore, god rays, three depth zones of visibly swimming fish — then fight every hook-up on a tension meter: reel inside the green band, ease off when the fish surges, and never let the line snap or go slack.

Nine original species live in the zones, from the Ember Perch in the sunlit shallows to the Gilded Sturgeon and the Ghost Koi of Dawnledger in the cold deep. Every catch is weighed, valued, stamped into the ledger and added to your species collection. Spend the coins in the tackle shop on better rods, lures and line, watch the weather roll through five moods that wake different zones, and chase the quota as the sky runs from first light to golden dusk.

## How to play

- **Mouse aims** — hold mouse or **SPACE** to charge the cast, release to throw. Further casts reach deeper, rarer water.
- **W/S or ↑/↓** raise and sink the lure through the depth zones while you wait.
- Strike with a click or **SPACE** the instant the **!** appears.
- In the fight, **hold** to reel and **release** when tension climbs toward the red. Keep the needle in the green safe band.
- **L** opens the catch ledger and species collection, **B** the tackle shop (click a row or press 1/2/3 to buy), **P** pauses, **M** mutes.
- The day lasts 3 minutes. Earn 160 coins before dusk to meet the quota; the day-end summary stamps the result either way, and a new day is one click away.

All art is drawn with canvas paths at render time and every sound — cast whoosh, lure splash, bite plip, reel clicks, line creak and snap, catch chimes, dawn birdsong — is synthesized live with WebAudio. No image files, no audio files, no network requests: the game plays fully offline from its own folder, with a seeded deterministic lake.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

To produce the hand-in output (game, screenshots and dossier) instead:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
