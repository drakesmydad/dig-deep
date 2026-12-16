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

Three zones, each with its own rock color and ore.

1. Dirt and stone, from the surface to 410m. Coal and copper. The gold caves are the first big save: **$3,200 at 420m**.
2. Gold caves. Ore pays more. The next save is the gem layer, **$18,000 at 920m**.
3. Gem layer. Past 1,500m the bottom floor refills instead of the mine growing without limit.

First prices: pickaxe **$40**, bag **$70** (8 slots to 16), first miner **$250**, elevator **$420**. Miners swing every 1.2 seconds at about half the pickaxe's power, so tapping is still the fast way through a floor. SPEED, under the miner row, shortens that swing for the whole crew: **$2,400** (1.0s), **$6,200** (0.85s), **$13,000** (0.7s), **$26,000** (0.6s), then **$50,000** (0.5s). In the first zone the shop stops at pickaxe 4, two miners, speed 2, elevator 1, and a 28-slot bag, so a spending spree cannot empty the wallet before the gold gate. The gold caves open speed 4, and the gem layer opens the last step. If you reach a gate a little short, the face grows back as a richer seam until you can pay.

Chests and the occasional rare gem are buried in the rock. A chest is one tap, marked TAP!, and pays a big chunk.

The save lives in this browser (`digdeep.v1`). Come back after at least a minute with a miner hired and the crew has kept digging, for up to two hours. A popup says what they earned. A locked gate does not zero that out: while the wallet is short of the unlock, the crew keeps working the same 1.5× seam you would grind in person, and they never buy the gate for you. The bag and the elevator still limit the haul, same as on the phone. Refreshing immediately does not pay that bonus twice. An older save with no speed level counts as the base 1.2 second swing.

An eager simulated player at 3 taps a second buys the first pickaxe in about 7 seconds, hires a miner in about a minute, and reaches the gold caves in about 5.6 minutes (about 5.3 to 5.9 minutes across seeds). A thumb is slower than that bot, which puts the caves in the 5 to 10 minute opening. `npm run sim` reprints the numbers.

## Cut from this version

Hazards (lava, cave-ins, water), dynamite, prestige, a collection book, extra planets, and sound.
