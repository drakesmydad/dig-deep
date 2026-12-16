// Timing targets for a thumb on a phone (about 2.6 to 3.5 taps/sec):
// pickaxe 2 inside 30s, first miner inside ~2 min, elevator soon after,
// gold caves around 5–10 min. Zone caps stop a spender from emptying
// the wallet before the next stratum is paid for.

export const W = 390
export const H = 844
export const HUD_H = 56
export const PANEL_H = 318
export const SURFACE_H = 168
export const FLOOR_H = 76
export const BLOCK = 56
export const CELL = 62
export const SHAFT_W = 48
export const MARGIN = 10
export const SHAFT_GAP = 6
export const GATE_H = 126
export const METERS = 10
export const COLS = 5

export const GOLD_DEPTH = 420
export const GEM_DEPTH = 920
export const MAX_DEPTH = 1500
export const TWO_HOURS = 2 * 60 * 60 * 1000
export const MINER_SPEED_MS = [1200, 1000, 850, 700, 600, 500]
export const MINER_SWING_MS = MINER_SPEED_MS[0]
export const SPEED_COSTS = [2400, 6200, 13000, 26000, 50000]
export const MAX_MINERS = 6

export const GOLD_COST = 3200
export const GEM_COST = 18000

export type ZoneId = 1 | 2 | 3
export type BlockKind = 'dirt' | 'stone' | 'coal' | 'copper' | 'gold' | 'gem' | 'chest' | 'boulder' | 'rail' | 'geode'

export interface Block {
  kind: BlockKind
  hp: number
  maxHp: number
  value: number
}

export interface Floor {
  index: number
  zone: ZoneId
  blocks: Block[]
}

export interface BagItem {
  kind: BlockKind
  value: number
}

export interface GameState {
  v: 1
  cash: number
  pickaxe: number
  bagLevel: number
  bag: BagItem[]
  miners: number
  minerSpeed: number
  elevator: number
  zone: ZoneId
  floors: Floor[]
  extraDepth: number
  lastTick: number
  totalEarned: number
  totalDug: number
  startedAt: number
  digMs: number
  boostUntil: number
}

export const PICKS = [
  { power: 1, cost: 0 },
  { power: 2, cost: 40 },
  { power: 3, cost: 150 },
  { power: 5, cost: 420 },
  { power: 8, cost: 1300 },
  { power: 12, cost: 3600 },
  { power: 18, cost: 9500 },
  { power: 28, cost: 24000 },
]

export const BAGS = [8, 16, 28, 44, 64, 90]
export const BAG_COSTS = [0, 70, 260, 780, 2200, 6400]

export const MINER_COSTS = [250, 880, 2300, 5800, 14000, 32000]

export const ELEV = [
  { every: 0, cost: 0 },
  { every: 4600, cost: 420 },
  { every: 2500, cost: 1700 },
  { every: 1400, cost: 5200 },
]

export const KIND_TINT: Record<BlockKind, number> = {
  dirt: 0xd08a52,
  stone: 0xc2beb4,
  coal: 0x8a8a8a,
  copper: 0xffa04a,
  gold: 0xffe56a,
  gem: 0xea78ff,
  chest: 0xffd056,
  boulder: 0x9aa0a8,
  rail: 0xffe07a,
  geode: 0xff5ad0,
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n))
}

export function pickPower(level: number): number {
  const i = clamp(level, 1, PICKS.length) - 1
  return PICKS[i].power
}

export function isEventBlock(kind: BlockKind): boolean {
  return kind === 'boulder' || kind === 'rail' || kind === 'geode'
}

/** Event blocks are optional. They never hold the shaft shut. */
export function blocksShaft(block: { kind: BlockKind; hp: number }): boolean {
  return block.hp > 0 && !isEventBlock(block.kind)
}

export function zoneMul(zone: ZoneId): number {
  if (zone === 1) return 1
  if (zone === 2) return 4
  return 12
}

/** Crew swings slower than the player's pick so tapping still matters. */
export function minerDamage(pickLevel: number): number {
  return Math.max(1, Math.round(pickPower(pickLevel) * 0.5))
}

/** Gap between swings for every hired miner. Level 0 is the base 1.2s. */
export function minerSwingMs(level: number): number {
  const i = clamp(Math.floor(level), 0, MINER_SPEED_MS.length - 1)
  return MINER_SPEED_MS[i]
}

export function pickCap(zone: ZoneId): number {
  if (zone === 1) return 4
  if (zone === 2) return 6
  return PICKS.length
}

export function minerCap(zone: ZoneId): number {
  if (zone === 1) return 2
  if (zone === 2) return 4
  return MAX_MINERS
}

export function speedCap(zone: ZoneId): number {
  if (zone === 1) return 2
  if (zone === 2) return 4
  return MINER_SPEED_MS.length - 1
}

export function elevCap(zone: ZoneId): number {
  if (zone === 1) return 1
  if (zone === 2) return 2
  return ELEV.length - 1
}

export function bagLevelCap(zone: ZoneId): number {
  if (zone === 1) return 2
  if (zone === 2) return 4
  return BAGS.length - 1
}

export type Lock = 'buy' | 'later' | 'max' | 'need'

export function pickLock(level: number, zone: ZoneId): Lock {
  if (level >= PICKS.length) return 'max'
  if (level >= pickCap(zone)) return 'later'
  return 'buy'
}

export function minerLock(count: number, zone: ZoneId): Lock {
  if (count >= MAX_MINERS) return 'max'
  if (count >= minerCap(zone)) return 'later'
  return 'buy'
}

export function speedLock(level: number, miners: number, zone: ZoneId): Lock {
  if (level >= MINER_SPEED_MS.length - 1) return 'max'
  if (miners < 1) return 'need'
  if (level >= speedCap(zone)) return 'later'
  return 'buy'
}

export function elevLock(level: number, zone: ZoneId): Lock {
  if (level >= ELEV.length - 1) return 'max'
  if (level >= elevCap(zone)) return 'later'
  return 'buy'
}

export function bagLock(level: number, zone: ZoneId): Lock {
  if (level >= BAGS.length - 1) return 'max'
  if (level >= bagLevelCap(zone)) return 'later'
  return 'buy'
}

export function nextPickCost(level: number, zone: ZoneId): number | null {
  if (pickLock(level, zone) !== 'buy') return null
  return PICKS[level].cost
}

export function nextMinerCost(count: number, zone: ZoneId): number | null {
  if (minerLock(count, zone) !== 'buy') return null
  return MINER_COSTS[count]
}

export function nextSpeedCost(level: number, miners: number, zone: ZoneId): number | null {
  if (speedLock(level, miners, zone) !== 'buy') return null
  return SPEED_COSTS[level]
}

export function speedSticker(level: number): number | null {
  if (level < 0 || level >= SPEED_COSTS.length) return null
  return SPEED_COSTS[level]
}

export function nextElevCost(level: number, zone: ZoneId): number | null {
  if (elevLock(level, zone) !== 'buy') return null
  return ELEV[level + 1].cost
}

export function nextBagCost(level: number, zone: ZoneId): number | null {
  if (bagLock(level, zone) !== 'buy') return null
  return BAG_COSTS[level + 1]
}

export function bagCapacity(level: number): number {
  return BAGS[clamp(level, 0, BAGS.length - 1)]
}

export function elevInterval(level: number): number {
  if (level <= 0) return 0
  return ELEV[clamp(level, 1, ELEV.length - 1)].every
}

export function zoneForDepth(depth: number, unlocked: ZoneId): ZoneId {
  if (unlocked >= 3 && depth >= GEM_DEPTH) return 3
  if (unlocked >= 2 && depth >= GOLD_DEPTH) return 2
  return 1
}

export function formatMoney(n: number): string {
  const v = Math.max(0, Math.floor(n))
  if (v >= 1_000_000) {
    const m = v / 1_000_000
    const text = m >= 10 ? m.toFixed(1) : m.toFixed(2)
    return `$${trimZero(text)}M`
  }
  return `$${String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
}

function trimZero(s: string): string {
  return s.replace(/\.0$/, '')
}

export function formatDepth(m: number): string {
  const v = Math.max(0, Math.floor(m))
  if (v < 10000) return `${v}m`
  return `${Math.floor(v / 1000)}km`
}

export function formatAway(ms: number): string {
  const total = Math.max(1, Math.round(ms / 60000))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h <= 0) return `${m} MIN`
  if (m === 0) return `${h}H`
  return `${h}H ${m}M`
}

const BASE_HP: Record<BlockKind, number> = {
  dirt: 3,
  stone: 6,
  coal: 6,
  copper: 7,
  gold: 10,
  gem: 13,
  chest: 1,
  boulder: 1,
  rail: 1,
  geode: 1,
}

function scaledHp(kind: BlockKind, index: number, zone: ZoneId): number {
  if (kind === 'chest') return 1
  const depthMul = 1 + index * 0.155
  const zoneMul = zone === 1 ? 1 : zone === 2 ? 1.18 : 1.32
  return Math.max(1, Math.round(BASE_HP[kind] * depthMul * zoneMul))
}

function scaledValue(kind: BlockKind, index: number, zone: ZoneId): number {
  const boost = zone === 1 && index >= 28 ? 1 + (index - 28) * 0.07 : 1
  let value: number
  switch (kind) {
    case 'dirt':
      value = 2 + index * 0.16
      break
    case 'stone':
      value = 3 + index * 0.28
      break
    case 'coal':
      value = 9 + index * 0.6
      break
    case 'copper':
      value = 20 + index * 1.15
      break
    case 'gold':
      value = 58 + index * 2.1
      break
    case 'gem':
      value = 170 + index * 4
      break
    case 'chest':
      value = zone === 1 ? 150 + index * 9 : zone === 2 ? 560 + index * 12 : 1900 + index * 18
      break
    default:
      value = 1
  }
  return Math.max(1, Math.round(value * boost))
}

function rollKind(zone: ZoneId, index: number, rand: () => number): BlockKind {
  const t = Math.min(1, index / 40)
  let cursor = rand()
  const take = (p: number, kind: BlockKind): BlockKind | null => {
    cursor -= p
    return cursor < 0 ? kind : null
  }
  if (zone === 1) {
    return (
      take(0.02, 'chest') ||
      take(index >= 16 ? 0.015 : 0, 'gem') ||
      take(0.48 - t * 0.32, 'dirt') ||
      take(0.2, 'stone') ||
      take(0.15 + t * 0.06, 'coal') ||
      'copper'
    )
  }
  if (zone === 2) {
    return take(0.025, 'chest') || take(0.07, 'gem') || take(0.18, 'stone') || take(0.14, 'copper') || 'gold'
  }
  return take(0.03, 'chest') || take(0.16, 'stone') || take(0.2, 'gold') || 'gem'
}

function scripted(index: number, zone: ZoneId, specs: { kind: BlockKind; hp: number; value: number }[]): Floor {
  return {
    index,
    zone,
    blocks: specs.map((s) => ({ kind: s.kind, hp: s.hp, maxHp: s.hp, value: s.value })),
  }
}

export function makeFloor(index: number, zone: ZoneId, rand: () => number = Math.random): Floor {
  if (zone === 1 && index === 0) {
    return scripted(
      0,
      1,
      Array.from({ length: COLS }, () => ({ kind: 'dirt' as const, hp: 1, value: 6 })),
    )
  }
  if (zone === 1 && index === 1) {
    return scripted(1, 1, [
      { kind: 'dirt', hp: 3, value: 6 },
      { kind: 'coal', hp: 4, value: 14 },
      { kind: 'copper', hp: 5, value: 26 },
      { kind: 'dirt', hp: 3, value: 6 },
      { kind: 'stone', hp: 4, value: 7 },
    ])
  }
  const blocks: Block[] = []
  for (let i = 0; i < COLS; i++) {
    const kind = rollKind(zone, index, rand)
    const hp = scaledHp(kind, index, zone)
    const value = scaledValue(kind, index, zone)
    blocks.push({ kind, hp, maxHp: hp, value })
  }
  return { index, zone, blocks }
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function blockX(i: number): number {
  return MARGIN + SHAFT_W + SHAFT_GAP + i * CELL + Math.floor((CELL - BLOCK) / 2)
}

export function floorTop(index: number): number {
  return SURFACE_H + index * FLOOR_H
}

export function blockY(index: number): number {
  return floorTop(index) + (FLOOR_H - BLOCK - 6)
}
