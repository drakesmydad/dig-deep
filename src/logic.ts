import {
  type BagItem,
  type BlockKind,
  type Floor,
  type GameState,
  type ZoneId,
  BAGS,
  COLS,
  ELEV,
  GATES,
  HIVE_END,
  MAX_MINERS,
  METERS,
  MINER_SPEED_MS,
  PICKS,
  TWO_HOURS,
  bagCapacity,
  elevInterval,
  formatAway,
  formatMoney,
  makeFloor,
  minerCap,
  nextBagCost,
  nextElevCost,
  nextMinerCost,
  nextPickCost,
  pickCap,
  blocksShaft,
  minerDamage,
  minerSwingMs,
  nextSpeedCost,
  pickPower,
  zoneForDepth,
} from './balance'

const SAVE_KEY = 'digdeep.v1'

let rng: () => number = Math.random
let saveFrozen = false

export function setRng(fn: () => number): void {
  rng = fn
}

export function setSaveFrozen(v: boolean): void {
  saveFrozen = v
}

export interface SwingResult {
  result: 'idle' | 'bagfull' | 'hit' | 'break'
  floor: number
  block: number
  kind?: BlockKind
  ratio?: number
  value?: number
  floorCleared?: boolean
  opened?: boolean
  refilled?: boolean
  gated?: boolean
  zoneEntered?: ZoneId | null
}

export interface Gate {
  zone: ZoneId
  depth: number
  cost: number
  title: string
  blurb: string
  toast: string
  fill: number
  edge: number
}

export interface OfflineReport {
  ms: number
  capped: boolean
  cashGained: number
  bagGained: number
  blocks: number
  show: boolean
}

export interface OfflineCopy {
  title: string
  sub: string
  hero: string
  foot: string
  cap: string
}

const KINDS: BlockKind[] = [
  'dirt',
  'stone',
  'coal',
  'copper',
  'gold',
  'gem',
  'chest',
  'boulder',
  'rail',
  'geode',
  'shard',
  'prism',
  'cluster',
  'bone',
  'relic',
  'amber',
  'ice',
  'frost',
  'glacier',
  'lava',
  'obsidian',
  'ember',
  'spore',
  'chitin',
  'egg',
]

function asZone(value: unknown): ZoneId {
  return typeof value === 'number' && value >= 1 && value <= 8 ? (value as ZoneId) : 1
}

function shaftDepth(state: GameState): number {
  const last = state.floors[state.floors.length - 1]
  if (!last) return 0
  return (last.index + 1) * METERS + state.extraDepth
}

function faceBlocksShaft(state: GameState): boolean {
  const last = state.floors[state.floors.length - 1]
  return !last || last.blocks.some((block) => blocksShaft(block))
}

/** Depth the next opened floor would display, after spending one step of extra depth. */
function landingDepth(state: GameState): number {
  const last = state.floors[state.floors.length - 1]
  if (!last) return METERS
  const extraAfter = state.extraDepth >= METERS ? state.extraDepth - METERS : state.extraDepth
  return (last.index + 2) * METERS + extraAfter
}

function nextUnpaid(state: GameState): (typeof GATES)[number] | null {
  return GATES.find((gate) => state.zone < gate.zone) ?? null
}

/**
 * The unpaid gate this shaft is standing on.
 * 2,290m is still above Fossil Ruins. The gate begins at 2,300m, not one floor early.
 */
function reachedGate(state: GameState): (typeof GATES)[number] | null {
  const depth = shaftDepth(state)
  return GATES.find((gate) => state.zone < gate.zone && depth >= gate.depth) ?? null
}

function emptyReport(): OfflineReport {
  return { ms: 0, capped: false, cashGained: 0, bagGained: 0, blocks: 0, show: false }
}

export function newGame(now: number): GameState {
  return {
    v: 1,
    cash: 0,
    pickaxe: 1,
    bagLevel: 0,
    bag: [],
    miners: 0,
    minerSpeed: 0,
    elevator: 0,
    zone: 1,
    floors: [makeFloor(0, 1, rng)],
    extraDepth: 0,
    lastTick: now,
    totalEarned: 0,
    totalDug: 0,
    startedAt: now,
    digMs: 0,
    boostUntil: 0,
  }
}

export function bagValue(state: GameState): number {
  let n = 0
  for (const item of state.bag) n += item.value
  return n
}

export function gateInfo(state: GameState): Gate | null {
  const def = reachedGate(state)
  if (!def) return null
  const shaft = shaftDepth(state)
  // A save already deeper than this gate keeps its depth. The card sits here,
  // even while the seam still has rock, so there is a button to pay.
  const overshot = shaft >= def.depth
  if (!overshot && faceBlocksShaft(state)) return null
  return {
    zone: def.zone,
    depth: shaft > def.depth ? shaft : def.depth,
    cost: def.cost,
    title: def.title,
    blurb: def.blurb,
    toast: def.toast,
    fill: def.fill,
    edge: def.edge,
  }
}

function refillFace(floor: Floor): void {
  const made = makeFloor(floor.index, floor.zone, rng)
  for (const block of made.blocks) block.value = Math.round(block.value * 1.5)
  floor.blocks = made.blocks
}

/** Regrow the 1.5x seam when the face is empty and cash plus bag is still short. */
export function reconcileGate(state: GameState): boolean {
  if (faceBlocksShaft(state)) return false
  const gate = reachedGate(state)
  if (!gate || state.cash + bagValue(state) >= gate.cost) return false
  refillFace(state.floors[state.floors.length - 1])
  return true
}

export function gateButtonText(state: GameState): string | null {
  const gate = gateInfo(state)
  if (!gate) return null
  if (state.cash >= gate.cost) return `UNLOCK  ${formatMoney(gate.cost)}`
  if (state.cash + bagValue(state) >= gate.cost) return 'SEND UP ORE'
  return `NEED  ${formatMoney(gate.cost - state.cash - bagValue(state))}`
}

function openNext(state: GameState): 'opened' | 'refilled' | 'gate' | 'busy' {
  const last = state.floors[state.floors.length - 1]
  if (!last || last.blocks.some((b) => blocksShaft(b))) return 'busy'
  const unpaid = nextUnpaid(state)
  const shaft = shaftDepth(state)
  const landing = landingDepth(state)
  // Already on the gate, or this step would jump over it. Hold the face.
  if (unpaid && (shaft >= unpaid.depth || landing > unpaid.depth)) {
    if (reconcileGate(state)) return 'refilled'
    return 'gate'
  }
  // The next 10m lands on the gate itself. Step onto that depth and show the card.
  // Do not bury it under another rock floor, and do not stop 10m short.
  if (unpaid && landing === unpaid.depth && shaft < unpaid.depth) {
    state.extraDepth += METERS
    if (reconcileGate(state)) return 'refilled'
    return 'gate'
  }
  const nextIndex = last.index + 1
  const nextDepth = (nextIndex + 1) * METERS + state.extraDepth
  if (state.zone >= 8 && nextDepth > HIVE_END) {
    state.extraDepth += METERS
    const made = makeFloor(last.index, 8, rng)
    last.blocks = made.blocks
    last.zone = 8
    return 'refilled'
  }
  if (state.extraDepth >= METERS) state.extraDepth -= METERS
  const depthForZone = (nextIndex + 1) * METERS
  const zone = zoneForDepth(depthForZone, state.zone)
  state.floors.push(makeFloor(nextIndex, zone < state.zone ? state.zone : zone, rng))
  return 'opened'
}

export function swingAt(state: GameState, floorIndex: number, blockIndex: number, damage?: number): SwingResult {
  const floor = state.floors.find((f) => f.index === floorIndex)
  const block = floor?.blocks[blockIndex]
  if (!floor || !block || block.hp <= 0 || !blocksShaft(block)) {
    return { result: 'idle', floor: floorIndex, block: blockIndex }
  }
  if (state.bag.length >= bagCapacity(state.bagLevel)) {
    return { result: 'bagfull', floor: floorIndex, block: blockIndex }
  }
  block.hp -= damage ?? pickPower(state.pickaxe)
  if (block.hp > 0) {
    return {
      result: 'hit',
      floor: floorIndex,
      block: blockIndex,
      kind: block.kind,
      ratio: block.hp / block.maxHp,
    }
  }
  block.hp = 0
  state.bag.push({ kind: block.kind, value: block.value })
  state.totalDug += 1
  const floorCleared = floor.blocks.every((b) => !blocksShaft(b))
  let opened = false
  let refilled = false
  let gated = false
  let zoneEntered: ZoneId | null = null
  if (floorCleared && floor.index === state.floors[state.floors.length - 1].index) {
    const before = state.floors.length
    const next = openNext(state)
    opened = next === 'opened'
    refilled = next === 'refilled'
    gated = next === 'gate'
    if (opened && state.floors.length > before) {
      const last = state.floors[state.floors.length - 1]
      const prev = state.floors[state.floors.length - 2]
      if (prev && last.zone > prev.zone) zoneEntered = last.zone
    }
  }
  return {
    result: 'break',
    floor: floorIndex,
    block: blockIndex,
    kind: block.kind,
    value: block.value,
    floorCleared,
    opened,
    refilled,
    gated,
    zoneEntered,
  }
}

export function sellBag(state: GameState): number {
  let total = bagValue(state)
  if (state.bag.length === 0) return 0
  if (state.boostUntil > Date.now()) total *= 2
  state.bag = []
  state.cash += total
  state.totalEarned += total
  return total
}

export function grantCash(state: GameState, amount: number): number {
  const n = Math.max(0, Math.floor(amount))
  if (n <= 0) return 0
  state.cash += n
  state.totalEarned += n
  return n
}

function spend(state: GameState, cost: number | null): boolean {
  if (cost == null || state.cash < cost) return false
  state.cash -= cost
  return true
}

export function tryBuyPick(state: GameState): boolean {
  if (!spend(state, nextPickCost(state.pickaxe, state.zone))) return false
  state.pickaxe += 1
  return true
}

export function tryBuyBag(state: GameState): boolean {
  if (!spend(state, nextBagCost(state.bagLevel, state.zone))) return false
  state.bagLevel += 1
  return true
}

export function tryBuyMiner(state: GameState): boolean {
  if (!spend(state, nextMinerCost(state.miners, state.zone))) return false
  state.miners += 1
  return true
}

export function tryBuySpeed(state: GameState): boolean {
  if (!spend(state, nextSpeedCost(state.minerSpeed, state.miners, state.zone))) return false
  state.minerSpeed += 1
  return true
}

export function tryBuyElevator(state: GameState): boolean {
  if (!spend(state, nextElevCost(state.elevator, state.zone))) return false
  state.elevator += 1
  return true
}

export function tryUnlock(state: GameState): 'ok' | 'poor' | 'no' {
  const gate = gateInfo(state)
  if (!gate) return 'no'
  if (state.cash < gate.cost) return 'poor'
  state.cash -= gate.cost
  state.zone = gate.zone
  openNext(state)
  return 'ok'
}

/** When the gate is up and cash plus the bag is short, the face grows back richer. */
export function grindSeam(state: GameState): boolean {
  return reconcileGate(state)
}

export function assignMiners(state: GameState): ({ floor: number; block: number } | null)[] {
  const out: ({ floor: number; block: number } | null)[] = []
  const cap = bagCapacity(state.bagLevel)
  const blocked = state.bag.length >= cap
  const open = blocked ? [] : state.floors.filter((f) => f.blocks.some((b) => blocksShaft(b)))
  open.sort((a, b) => b.index - a.index)
  const claimed = new Set<string>()
  for (let m = 0; m < state.miners; m++) {
    if (open.length === 0) {
      out.push(null)
      continue
    }
    const floor = m < open.length ? open[m] : open[0]
    let block = -1
    for (let i = 0; i < floor.blocks.length; i++) {
      const key = `${floor.index}:${i}`
      if (blocksShaft(floor.blocks[i]) && !claimed.has(key)) {
        block = i
        claimed.add(key)
        break
      }
    }
    if (block < 0) {
      block = floor.blocks.findIndex((b) => blocksShaft(b))
    }
    out.push(block < 0 ? null : { floor: floor.index, block })
  }
  return out
}

export function shownDepth(state: GameState): number {
  const last = state.floors[state.floors.length - 1]
  const pristine =
    state.totalDug === 0 &&
    state.floors.length === 1 &&
    last.blocks.every((b) => b.hp === b.maxHp)
  if (pristine) return 0
  const gate = gateInfo(state)
  if (gate) return gate.depth
  return shaftDepth(state)
}

export function goalText(state: GameState): string {
  const next = GATES.find((gate) => gate.zone === ((state.zone + 1) as ZoneId))
  if (!next) return 'ALIEN HIVE  KEEP DIGGING'
  const shaft = shaftDepth(state)
  if (shaft >= next.depth) return `${next.short}  ${shaft}m  ${formatMoney(next.cost)}`
  return `${next.short}  ${next.depth}m  ${formatMoney(next.cost)}`
}

export function offlineCopy(report: OfflineReport): OfflineCopy {
  const cap = report.capped ? 'CAPPED AT 2 HOURS' : ''
  if (report.cashGained > 0) {
    return {
      title: 'WELCOME BACK',
      sub: `AWAY ${formatAway(report.ms)}`,
      hero: formatMoney(report.cashGained),
      foot: report.bagGained > 0 ? `PLUS ${formatMoney(report.bagGained)} ORE IN BAG` : `DUG ${report.blocks} BLOCKS`,
      cap,
    }
  }
  return {
    title: 'WELCOME BACK',
    sub: `AWAY ${formatAway(report.ms)}`,
    hero: formatMoney(report.bagGained),
    foot: 'ORE IS WAITING IN THE BAG',
    cap,
  }
}

export function applyOffline(state: GameState, now: number): OfflineReport {
  const last = typeof state.lastTick === 'number' ? state.lastTick : now
  const raw = Math.max(0, now - last)
  const capped = raw > TWO_HOURS
  const budget = Math.min(raw, TWO_HOURS)
  state.lastTick = now
  const report = emptyReport()
  report.ms = budget
  report.capped = capped
  if (budget < 60_000 || state.miners < 1) return report

  const oldItems = new Set<BagItem>(state.bag)
  let freshCash = 0
  let idle = 0
  let elevAcc = 0
  const interval = elevInterval(state.elevator)
  const swing = minerSwingMs(state.minerSpeed)
  const steps = Math.ceil(budget / swing)

  for (let s = 0; s < steps; s++) {
    grindSeam(state)
    const targets = assignMiners(state)
    let acted = 0
    for (const tgt of targets) {
      if (!tgt) continue
      const res = swingAt(state, tgt.floor, tgt.block, minerDamage(state.pickaxe))
      if (res.result === 'hit' || res.result === 'break') acted += 1
      if (res.result === 'break') report.blocks += 1
    }
    elevAcc += swing
    if (interval > 0 && elevAcc >= interval) {
      elevAcc -= interval
      freshCash += sellFresh(state, oldItems)
    }
    if (acted === 0) {
      const waiting = interval > 0 && state.bag.length >= bagCapacity(state.bagLevel)
      if (!waiting) idle += 1
      if (idle >= 3) break
    } else {
      idle = 0
    }
  }

  let bagGained = 0
  for (const item of state.bag) {
    if (!oldItems.has(item)) bagGained += item.value
  }
  report.cashGained = freshCash
  report.bagGained = bagGained
  report.show = freshCash > 0 || bagGained > 0
  return report
}

function sellFresh(state: GameState, oldItems: Set<BagItem>): number {
  let fresh = 0
  for (const item of state.bag) {
    if (!oldItems.has(item)) fresh += item.value
  }
  sellBag(state)
  return fresh
}

export function saveGame(state: GameState): void {
  if (saveFrozen) return
  if (typeof localStorage === 'undefined') return
  state.lastTick = Date.now()
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or a full disk. The run still plays.
  }
}

export function resetSave(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // ignore
  }
}

export function loadGame(now: number): { state: GameState; offline: OfflineReport } {
  let state = newGame(now)
  let loaded = false
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (raw) {
        const parsed = sanitize(JSON.parse(raw) as unknown)
        if (parsed) {
          state = parsed
          loaded = true
        }
      }
    } catch {
      state = newGame(now)
    }
  }
  const offline = loaded ? applyOffline(state, now) : emptyReport()
  revealReachedGate(state)
  saveGame(state)
  return { state, offline }
}

function revealReachedGate(state: GameState): void {
  const next = GATES.find((gate) => gate.zone === ((state.zone + 1) as ZoneId))
  const last = state.floors[state.floors.length - 1]
  if (!next || !last) return
  const shown = shaftDepth(state)
  // Rocks at 2,290m stay. An already-empty face one step above the gate
  // takes that step, so a stuck save resumes on the gate instead of nowhere.
  if (shown >= next.depth || faceBlocksShaft(state)) return
  if (landingDepth(state) !== next.depth) return
  state.extraDepth += METERS
}

function isKind(value: unknown): value is BlockKind {
  return typeof value === 'string' && (KINDS as string[]).includes(value)
}

function sanitize(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<GameState>
  if (s.v !== 1 || !Array.isArray(s.floors) || s.floors.length < 1) return null
  if (typeof s.cash !== 'number' || !Number.isFinite(s.cash)) return null
  const zone: ZoneId = asZone(s.zone)
  const floors: Floor[] = []
  for (let i = 0; i < s.floors.length; i++) {
    const f = s.floors[i] as Partial<Floor> | null
    if (!f || !Array.isArray(f.blocks) || f.blocks.length !== COLS) return null
    const blocks = []
    for (const b of f.blocks) {
      if (!b || !isKind(b.kind) || typeof b.hp !== 'number' || typeof b.value !== 'number') return null
      const maxHp = typeof b.maxHp === 'number' && b.maxHp > 0 ? b.maxHp : Math.max(1, b.hp)
      blocks.push({
        kind: b.kind,
        hp: Math.max(0, Math.min(maxHp, b.hp)),
        maxHp,
        value: Math.max(0, Math.floor(b.value)),
      })
    }
    const fz: ZoneId = asZone(f.zone)
    floors.push({ index: i, zone: fz, blocks })
  }
  const bagLevel = clampInt(s.bagLevel, 0, BAGS.length - 1)
  const bag: BagItem[] = []
  if (Array.isArray(s.bag)) {
    for (const item of s.bag) {
      if (!item || !isKind(item.kind) || typeof item.value !== 'number') continue
      bag.push({ kind: item.kind, value: Math.max(0, Math.floor(item.value)) })
      if (bag.length >= bagCapacity(bagLevel)) break
    }
  }
  return {
    v: 1,
    cash: Math.max(0, Math.floor(s.cash)),
    pickaxe: clampInt(s.pickaxe, 1, PICKS.length),
    bagLevel,
    bag,
    miners: clampInt(s.miners, 0, MAX_MINERS),
    minerSpeed: clampInt(s.minerSpeed, 0, MINER_SPEED_MS.length - 1),
    elevator: clampInt(s.elevator, 0, ELEV.length - 1),
    zone,
    floors,
    extraDepth: Math.max(0, Math.floor(s.extraDepth ?? 0)),
    lastTick: typeof s.lastTick === 'number' ? s.lastTick : Date.now(),
    totalEarned: Math.max(0, Math.floor(s.totalEarned ?? 0)),
    totalDug: Math.max(0, Math.floor(s.totalDug ?? 0)),
    startedAt: typeof s.startedAt === 'number' ? s.startedAt : Date.now(),
    digMs: Math.max(0, Math.floor(s.digMs ?? 0)),
    boostUntil: Math.max(0, Math.floor(s.boostUntil ?? 0)),
  }
}

function clampInt(n: unknown, a: number, b: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : a
  return Math.max(a, Math.min(b, v))
}

export function laterHint(zone: ZoneId): string {
  if (zone < 2) return 'UNLOCK GOLD FIRST'
  if (zone < 3) return 'UNLOCK GEMS FIRST'
  const next = GATES.find((gate) => gate.zone === ((zone + 1) as ZoneId))
  return next ? `UNLOCK ${next.short}` : 'DEEPEST LAYER'
}

// Re-exported so the scene can read caps without a second import site.
export { minerCap, pickCap }
