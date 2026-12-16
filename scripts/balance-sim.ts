import {
  bagCapacity,
  elevInterval,
  makeFloor,
  minerDamage,
  minerSwingMs,
  mulberry32,
  zoneMul,
  nextBagCost,
  nextElevCost,
  nextMinerCost,
  nextPickCost,
  nextSpeedCost,
  type GameState,
} from '../src/balance'
import {
  applyOffline,
  assignMiners,
  bagValue,
  gateButtonText,
  gateInfo,
  grantCash,
  grindSeam,
  loadGame,
  newGame,
  sellBag,
  setRng,
  shownDepth,
  swingAt,
  tryBuyBag,
  tryBuyElevator,
  tryBuyMiner,
  tryBuyPick,
  tryBuySpeed,
  tryUnlock,
} from '../src/logic'

function cheapest(state: GameState): boolean {
  const options: { cost: number; buy: () => boolean }[] = []
  const pick = nextPickCost(state.pickaxe, state.zone)
  if (pick != null) options.push({ cost: pick, buy: () => tryBuyPick(state) })
  const bag = nextBagCost(state.bagLevel, state.zone)
  if (bag != null) options.push({ cost: bag, buy: () => tryBuyBag(state) })
  const miner = nextMinerCost(state.miners, state.zone)
  if (miner != null) options.push({ cost: miner, buy: () => tryBuyMiner(state) })
  const elev = nextElevCost(state.elevator, state.zone)
  if (elev != null) options.push({ cost: elev, buy: () => tryBuyElevator(state) })
  const speed = nextSpeedCost(state.minerSpeed, state.miners, state.zone)
  if (speed != null) options.push({ cost: speed, buy: () => tryBuySpeed(state) })
  options.sort((a, b) => a.cost - b.cost)
  if (options.length > 0 && state.cash >= options[0].cost) return options[0].buy()
  return false
}

function deepest(state: GameState): { floor: number; block: number } | null {
  for (let f = state.floors.length - 1; f >= 0; f--) {
    const floor = state.floors[f]
    for (let i = 0; i < floor.blocks.length; i++) {
      if (floor.blocks[i].hp > 0) return { floor: floor.index, block: i }
    }
  }
  return null
}

function advance(state: GameState, acc: { miner: number; elev: number }, ms: number): void {
  acc.miner += ms
  acc.elev += ms
  const swing = minerSwingMs(state.minerSpeed)
  while (acc.miner >= swing) {
    acc.miner -= swing
    for (const tgt of assignMiners(state)) {
      if (tgt) swingAt(state, tgt.floor, tgt.block, minerDamage(state.pickaxe))
    }
  }
  const every = elevInterval(state.elevator)
  if (every > 0 && acc.elev >= every) {
    acc.elev -= every
    if (state.bag.length > 0) sellBag(state)
  }
}

interface Marks {
  pick: number
  miner: number
  elev: number
  gate: number
  gold: number
  grinds: number
  reached: Record<number, number>
}

function run(seed: number, tapsPerSec: number, stopAt = 2): { t: number; marks: Marks; state: GameState } {
  setRng(mulberry32(seed))
  const state = newGame(0)
  const acc = { miner: 0, elev: 0 }
  const marks: Marks = { pick: -1, miner: -1, elev: -1, gate: -1, gold: -1, grinds: 0, reached: {} }
  let t = 0
  let lastBonus = 0
  const limit = (stopAt <= 2 ? 20 : 240) * 60 * 1000
  const stamp = () => {
    if (marks.pick < 0 && state.pickaxe >= 2) marks.pick = t
    if (marks.miner < 0 && state.miners >= 1) marks.miner = t
    if (marks.elev < 0 && state.elevator >= 1) marks.elev = t
    if (marks.reached[state.zone] == null) marks.reached[state.zone] = t
  }
  while (t < limit && state.zone < stopAt) {
    stamp()
    if (t >= 6 * 60 * 1000 && t - lastBonus >= 150_000) {
      lastBonus = t
      grantCash(state, Math.round(zoneMul(state.zone) * 700))
    }
    const gate = gateInfo(state)
    if (gate && marks.gate < 0) marks.gate = t
    if (gate && state.cash >= gate.cost) {
      const entering = gate.zone
      tryUnlock(state)
      marks.reached[entering] = t
      if (entering === 2 && marks.gold < 0) marks.gold = t
      if (state.zone >= stopAt) break
      continue
    }
    if (cheapest(state)) {
      t += 350
      advance(state, acc, 350)
      continue
    }
    if (state.bag.length >= bagCapacity(state.bagLevel)) {
      sellBag(state)
      t += 450
      advance(state, acc, 450)
      continue
    }
    const tgt = deepest(state)
    if (!tgt) {
      if (gate && state.bag.length > 0 && state.cash < gate.cost && state.cash + bagValue(state) >= gate.cost) {
        sellBag(state)
        t += 450
        advance(state, acc, 450)
        continue
      }
      if (gate) {
        if (grindSeam(state)) marks.grinds += 1
        t += 200
        advance(state, acc, 200)
        continue
      }
      break
    }
    swingAt(state, tgt.floor, tgt.block)
    const dt = 1000 / tapsPerSec
    t += dt
    advance(state, acc, dt)
  }
  stamp()
  return { t, marks, state }
}

function sec(ms: number): string {
  if (ms < 0) return '—'
  return `${(ms / 1000).toFixed(1)}s`
}

function summarize(label: string, taps: number, seeds: number[]): void {
  const runs = seeds.map((seed) => run(seed, taps))
  const avg = (pick: (m: Marks) => number) => {
    const vals = runs.map((r) => pick(r.marks)).filter((n) => n >= 0)
    if (!vals.length) return -1
    vals.sort((a, b) => a - b)
    return vals[Math.floor(vals.length / 2)]
  }
  const cash = runs.map((r) => (r.marks.gold >= 0 ? r.state.cash : -1)).filter((n) => n >= 0)
  cash.sort((a, b) => a - b)
  const times = runs.map((r) => r.marks.gold).filter((n) => n >= 0)
  times.sort((a, b) => a - b)
  const grinds = runs.reduce((s, r) => s + r.marks.grinds, 0)
  const mid = Math.floor(cash.length / 2)
  console.log(
    `${label} taps=${taps}  pick ${sec(avg((m) => m.pick))}  miner ${sec(avg((m) => m.miner))}  elev ${sec(avg((m) => m.elev))}  gate ${sec(avg((m) => m.gate))}  gold ${sec(avg((m) => m.gold))} (${sec(times[0] ?? -1)}–${sec(times[times.length - 1] ?? -1)})  cash $${cash[0] ?? '—'}-$${cash[mid] ?? '—'}-$${cash[cash.length - 1] ?? '—'}  grinds ${grinds}  kit pick${runs[0].state.pickaxe} miners${runs[0].state.miners} spd${runs[0].state.minerSpeed} elev${runs[0].state.elevator} bag${runs[0].state.bagLevel} earned $${runs[0].state.totalEarned}`,
  )
  const sample = runs[0]
  if (sample.state.miners > 0) {
    const snap = structuredClone(sample.state)
    snap.lastTick = 0
    const away = applyOffline(snap, 30 * 60 * 1000)
    console.log(
      `  offline 30m from seed ${seeds[0]} end-state: +$${away.cashGained} bag $${away.bagGained} blocks ${away.blocks} show ${away.show} depth ${shownDepth(snap)}`,
    )
  }
}

function park(cash: number, ore: number) {
  setRng(mulberry32(11))
  const state = newGame(0)
  state.floors = []
  for (let i = 0; i <= 40; i++) {
    const floor = makeFloor(i, 1, mulberry32(i + 9))
    for (const block of floor.blocks) block.hp = 0
    state.floors.push(floor)
  }
  state.cash = cash
  state.bag = ore > 0 ? [{ kind: 'gold', value: ore }] : []
  state.zone = 1
  state.totalDug = 80
  return state
}

function gateChecks(): void {
  const covered = park(800, 3000)
  if (gateButtonText(covered) !== 'SEND UP ORE') throw new Error(`bag covers: ${gateButtonText(covered)}`)
  if (tryUnlock(covered) !== 'poor' || covered.zone !== 1 || covered.cash !== 800) {
    throw new Error('unlock spent or opened while cash was short')
  }
  if (covered.floors[40].blocks.some((block) => block.hp > 0)) throw new Error('seam regrew while the bag covers the gate')
  sellBag(covered)
  if (covered.zone !== 1) throw new Error('selling the bag bought the gate')
  if (gateButtonText(covered) !== 'UNLOCK  $3,200') throw new Error(`after sell: ${gateButtonText(covered)}`)
  const opened = tryUnlock(covered)
  const zoneAfter: number = covered.zone
  if (opened !== 'ok' || zoneAfter !== 2) throw new Error('paid unlock did not open')

  const short = park(200, 400)
  if (tryUnlock(short) !== 'poor' || short.zone !== 1) throw new Error('short wallet unlocked')
  const need = gateButtonText(short)
  if (!need?.startsWith('NEED')) throw new Error(`short label: ${need}`)
  if (!grindSeam(short) || !short.floors[40].blocks.some((block) => block.hp > 0)) {
    throw new Error('cash + bag short did not regrow the seam')
  }

  const spent = park(2500, 1000)
  if (gateButtonText(spent) !== 'SEND UP ORE') throw new Error('pre-spend label')
  spent.cash = 100
  if (!grindSeam(spent) || spent.zone !== 1) throw new Error('spending did not regrow a blank face')
  console.log('gate checks: bag covers -> SEND UP ORE (no unlock); cash+bag short -> seam regrows')
}

function dugShaft(zone: 1 | 2 | 3, lastIndex: number, extra: number, cash: number): GameState {
  setRng(mulberry32(4))
  const state = newGame(0)
  state.floors = []
  for (let i = 0; i <= lastIndex; i++) {
    const floorZone = i >= 91 ? 3 : i >= 41 ? 2 : 1
    const floor = makeFloor(i, floorZone, mulberry32(i + 17))
    for (const block of floor.blocks) block.hp = 0
    state.floors.push(floor)
  }
  state.zone = zone
  state.extraDepth = extra
  state.cash = cash
  state.pickaxe = 8
  state.miners = 6
  state.minerSpeed = 5
  state.elevator = 3
  state.bagLevel = 5
  state.totalDug = 4000
  state.totalEarned = 300000
  return state
}

function digCrew(state: GameState, steps: number): void {
  for (let n = 0; n < steps; n++) {
    if (state.bag.length >= bagCapacity(state.bagLevel)) sellBag(state)
    for (const tgt of assignMiners(state)) {
      if (tgt) swingAt(state, tgt.floor, tgt.block, minerDamage(state.pickaxe))
    }
    const face = state.floors[state.floors.length - 1]
    const block = face.blocks.findIndex((b) => b.hp > 0)
    if (block >= 0) swingAt(state, face.index, block)
  }
}

function wallChecks(): void {
  const deep = dugShaft(3, 149, 500, 69401)
  deep.floors[149] = makeFloor(149, 3, mulberry32(21))
  if (shownDepth(deep) !== 2000) throw new Error(`overshot depth snapped to ${shownDepth(deep)}`)
  const gate = gateInfo(deep)
  if (!gate || gate.title !== 'CRYSTAL CAVERN' || gate.depth !== 2000) {
    throw new Error(`overshot gate: ${gate?.title} @ ${gate?.depth}`)
  }
  if (gateButtonText(deep)?.startsWith('UNLOCK')) throw new Error('short wallet offered a free unlock')
  if (tryUnlock(deep) !== 'poor' || deep.zone !== 3 || deep.cash !== 69401) {
    throw new Error('overshot save unlocked without paying')
  }
  const floorsBefore = deep.floors.length
  digCrew(deep, 250)
  deep.lastTick = 0
  applyOffline(deep, 2 * 60 * 60 * 1000)
  if (deep.zone !== 3) throw new Error('crew or offline bought the crystal gate')
  if (shownDepth(deep) > 2000) throw new Error(`dug past the unpaid gate to ${shownDepth(deep)}`)
  if (deep.floors.length > floorsBefore) throw new Error('a new floor opened past a locked gate')
  if (gateInfo(deep)?.title !== 'CRYSTAL CAVERN') throw new Error('gate disappeared after grinding')

  const face = deep.floors[deep.floors.length - 1]
  for (const block of face.blocks) block.hp = 0
  deep.cash = 240000
  deep.bag = []
  const opened = tryUnlock(deep)
  const zoneAfter: number = deep.zone
  if (opened !== 'ok' || zoneAfter !== 4 || deep.cash !== 0) {
    throw new Error(`paid unlock failed zone ${zoneAfter} cash ${deep.cash}`)
  }
  if (shownDepth(deep) < 2000) throw new Error(`paying rewound depth to ${shownDepth(deep)}`)
  if (deep.floors[deep.floors.length - 1].zone !== 4) throw new Error('crystal did not start at the current depth')

  const piled = dugShaft(3, 199, 0, 1000)
  piled.floors[199] = makeFloor(199, 3, mulberry32(24))
  if (shownDepth(piled) !== 2000 || gateInfo(piled)?.title !== 'CRYSTAL CAVERN') {
    throw new Error('floors already past the gate did not keep 2000m behind the crystal card')
  }
  const piledFloors = piled.floors.length
  digCrew(piled, 80)
  if (piled.zone !== 3 || shownDepth(piled) > 2000 || piled.floors.length > piledFloors) {
    throw new Error(`real floors walked through the gate to ${shownDepth(piled)}`)
  }

  const parked = dugShaft(3, 144, 0, 5000)
  parked.floors[144] = makeFloor(144, 3, mulberry32(22))
  parked.lastTick = 0
  applyOffline(parked, 2 * 60 * 60 * 1000)
  digCrew(parked, 400)
  if (parked.zone !== 3) throw new Error('fresh shaft bought crystal on its own')
  if (shownDepth(parked) > 1520) throw new Error(`fresh shaft reached ${shownDepth(parked)}`)
  const passed = parked.floors.some((floor) => (floor.index + 1) * 10 >= 1520)
  if (passed || parked.extraDepth > 0) throw new Error('a floor exists below the crystal gate')

  const mem = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key: string) => mem.get(key) ?? null,
      setItem: (key: string, value: string) => mem.set(key, String(value)),
      removeItem: (key: string) => mem.delete(key),
    },
    configurable: true,
  })
  const saved = dugShaft(3, 149, 500, 69401)
  saved.floors[149] = makeFloor(149, 3, mulberry32(23))
  const keepHp = saved.floors[149].blocks.map((block) => block.hp)
  localStorage.setItem('digdeep.v1', JSON.stringify(saved))
  const loaded = loadGame(saved.lastTick)
  if (loaded.state.zone !== 3 || shownDepth(loaded.state) !== 2000) {
    throw new Error(`load repaired the save wrong: zone ${loaded.state.zone} depth ${shownDepth(loaded.state)}`)
  }
  if (gateInfo(loaded.state)?.title !== 'CRYSTAL CAVERN') throw new Error('loaded save hid the crystal gate')
  const loadedHp = loaded.state.floors[149].blocks.map((block) => block.hp)
  if (loadedHp.some((hp, i) => hp !== keepHp[i])) throw new Error('load wiped the face of a save already past the gate')
  console.log('wall checks: 2000m crystal gate stays locked until paid; fresh dig stops at 1520m')
}

const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
for (const taps of [2.4, 3.0, 3.6]) summarize('eager', taps, seeds)
gateChecks()
wallChecks()

function median(vals: number[]): number {
  const ok = vals.filter((n) => n >= 0).sort((a, b) => a - b)
  if (!ok.length) return -1
  return ok[Math.floor(ok.length / 2)]
}

function zoneTable(): void {
  const deepSeeds = [1, 2, 3, 4, 5, 6]
  const runs = deepSeeds.map((seed) => run(seed, 3, 9))
  const names = ['surface', 'gold', 'gems', 'crystal', 'fossil', 'frozen', 'magma', 'hive']
  console.log('zone table at 3 taps/sec, median of 6 seeds, with a mini-game bonus every 2.5 min after minute 6')
  for (let zone = 1; zone <= 8; zone++) {
    const ms = median(runs.map((r) => r.marks.reached[zone] ?? -1))
    const mins = ms < 0 ? '—' : (ms / 60000).toFixed(1)
    console.log(`  zone ${zone} ${names[zone - 1]}  ${mins} min`)
  }
}

zoneTable()
setRng(Math.random)
