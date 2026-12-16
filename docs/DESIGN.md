# DIG DEEP

A portrait mining tycoon for a phone browser. You tap the rock yourself. Hired crew and an elevator keep the shaft moving when you look away.

## Core loop

The screen is a side cut of the ground under a surface strip. Tap a block to hit it. Soft dirt breaks in one tap. Harder rock takes more, and it cracks before it goes. Broken ore drops into a bag. SEND UP sells the bag at the surface for cash.

Clearing the bottom floor opens the next one, ten meters at a time. Cash buys a stronger pickaxe, a bigger bag, miners who swing on their own, a faster swing for that crew, and an elevator that hauls the bag up and sells it. Stack those and the mine runs while you still tap the rich blocks and the chests.

## Controls

One thumb. Tap a block to mine it. Drag the shaft to look up toward the surface or down at the face.

SEND UP sells whatever is in the bag. The bag button is the size upgrade. Pickaxe, Hire Miner, Speed, and Elevator buy the next level when the price is lit. Speed stays dim until a miner is hired. LATER means that upgrade waits for the next zone. The little shop on the grass points at something you can afford.

When the next zone is paid for, an unlock button sits on the rock. Tap it. The gear in the corner opens settings, and Reset Progress wipes the save after you confirm.

## Progression

Eight zones. Each one after the surface is a gate: pay the price, get a toast, and the rock changes. LATER on a shop row means the next tier waits for a deeper zone. The gem layer is not the end. Past the alien hive, at 7,800m, the bottom floor refills instead of growing forever.

A real playtest reached 1,510m in about 20 minutes with every old upgrade maxed and about $69,000 unspent. Zones 2 and 3 are tougher now (about 2.6× and 2× the old hit points), the gem gate is **$64,000**, and the shop keeps opening tiers so that pile has somewhere to go. The crystal gate is **$240,000**, so $69,000 cannot skip it.

| Zone | Gate | Price | Ores | Sim time to arrive |
| --- | --- | --- | --- | --- |
| Surface | — | — | dirt, stone, coal, copper | 0 |
| Gold caves | 420m | $3,200 | gold, copper, gems | 5.4 min |
| Gem layer | 920m | $64,000 | gems, gold | 34.5 min |
| Crystal cavern | 1,520m | $240,000 | shard, prism, cluster | 62.9 min |
| Fossil ruins | 2,300m | $2,800,000 | bone, relic, amber | 77.0 min |
| Frozen depths | 3,300m | $9,000,000 | ice, frost, glacier | 94.3 min |
| Magma core | 4,500m | $28,000,000 | lava, obsidian, ember | 118.5 min |
| Alien hive | 6,000m | $55,000,000 | spore, chitin, egg | 144.9 min |

Those times are the eager 3-tap sim, median of 6 seeds. After minute 6 it also banks a mini-game payout every 2.5 minutes (`700 ×` the zone multiplier, about half a Perfect Strike). Chests are already in the rocks. That margin is why the table is meant to be read as real play, not as a pure tap-bot. A thumb is a little slower than the bot in the opening, which is still about 5.4 minutes to gold (about 5.3 to 5.7 across seeds).

First prices: pickaxe **$40**, bag **$70** (8 slots to 16), first miner **$250**, elevator **$420**. Miners swing every 1.2 seconds at about half the pickaxe's power. SPEED shortens that swing: **$2,400** (1.0s), **$6,200** (0.85s), **$13,000** (0.7s), **$26,000** (0.6s), **$50,000** (0.5s), then **$64,000** (0.42s) and further steps down to 0.2s. In the first zone the shop stops at pickaxe 4, two miners, speed 2, elevator 1, and a 28-slot bag. Each deeper zone opens another pickaxe, bag, miner, speed, and elevator tier. The gem layer is where the old caps used to end; it now sells two more of each, starting with an elevator at **$36,000**. A maxed gem-layer save loads onto the crystal gate with those new prices lit. Mini-game cash scales ×1, ×4, ×12, ×28, ×60, ×130, ×280, ×600 by zone. If you reach a gate a little short, the face grows back as a richer seam until you can pay.

Chests and the occasional rare gem are buried in the rock. A chest is one tap, marked TAP!, and pays a big chunk.

The save lives in this browser (`digdeep.v1`). Come back after at least a minute with a miner hired and the crew has kept digging, for up to two hours. A popup says what they earned. A locked gate does not zero that out: while the wallet is short of the unlock, the crew keeps working the same 1.5× seam you would grind in person, and they never buy the gate for you. The bag and the elevator still limit the haul, same as on the phone. Refreshing immediately does not pay that bonus twice. An older save with no speed level counts as the base 1.2 second swing.

An eager simulated player at 3 taps a second buys the first pickaxe in about 7 seconds, hires a miner in about a minute, and reaches the gold caves in about 5.6 minutes (about 5.3 to 5.9 minutes across seeds). A thumb is slower than that bot, which puts the caves in the 5 to 10 minute opening. `npm run sim` reprints the numbers.

## Cut from this version

Hazards (lava, cave-ins, water), dynamite, prestige, a collection book, extra planets, and sound.
