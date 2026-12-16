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

const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
for (const taps of [2.4, 3.0, 3.6]) summarize('eager', taps, seeds)
gateChecks()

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
