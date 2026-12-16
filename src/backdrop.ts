import Phaser from 'phaser'
import {
  type Floor,
  type GameState,
  BLOCK,
  FLOOR_H,
  MARGIN,
  SHAFT_W,
  SURFACE_H,
  W,
  blockX,
  blockY,
  floorTop,
} from './balance'

function shade(hex: number, amt: number): number {
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 + amt))))
  const r = f((hex >> 16) & 255)
  const g = f((hex >> 8) & 255)
  const b = f(hex & 255)
  return (r << 16) | (g << 8) | b
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

const PALETTE: Record<number, { bg: number; alt: number; shaft: number; pebble: number; seam: number }> = {
  1: { bg: 0x7a4e2c, alt: 0x694226, shaft: 0x3d2818, pebble: 0x4a301c, seam: 0x1a120c },
  2: { bg: 0x7a4e1c, alt: 0x684214, shaft: 0x3a2410, pebble: 0xe2b04a, seam: 0xe2b02a },
  3: { bg: 0x321c52, alt: 0x261444, shaft: 0x180e2c, pebble: 0x6a48a0, seam: 0xc86bff },
  4: { bg: 0x16325a, alt: 0x102848, shaft: 0x0c1c38, pebble: 0x7ecbff, seam: 0x6aa8ff },
  5: { bg: 0x6a5340, alt: 0x5a4634, shaft: 0x3a2c20, pebble: 0xd8c4a0, seam: 0xe6d3b0 },
  6: { bg: 0x1c4a62, alt: 0x163e54, shaft: 0x0e2c40, pebble: 0xd7f6ff, seam: 0x9fd4ff },
  7: { bg: 0x5a1c12, alt: 0x48140e, shaft: 0x2a0c08, pebble: 0xff5a1f, seam: 0xffb02e },
  8: { bg: 0x1a3a22, alt: 0x14301c, shaft: 0x0c2014, pebble: 0x7dff6a, seam: 0xd56bff },
}

function floorPalette(floor: Floor): { bg: number; alt: number; shaft: number; pebble: number } {
  const base = PALETTE[floor.zone] ?? PALETTE[1]
  const dark = Math.min(0.28, floor.index * 0.004)
  return {
    bg: shade(base.bg, -dark),
    alt: shade(base.alt, -dark),
    shaft: shade(base.shaft, -dark * 0.4),
    pebble: shade(base.pebble, -dark * 0.15),
  }
}

export function drawBackdrop(g: Phaser.GameObjects.Graphics, state: GameState): void {
  g.clear()
  drawSurface(g)
  for (const floor of state.floors) drawFloor(g, floor, state)
  drawUnknown(g, state)
}

/** Solid rock under the frontier so the shaft never opens onto a void. */
function drawUnknown(g: Phaser.GameObjects.Graphics, state: GameState): void {
  const rows = 9
  for (let i = 0; i < rows; i++) {
    const index = state.floors.length + i
    const y = floorTop(index)
    const pal = floorPalette({ index, zone: state.zone, blocks: [] })
    g.fillStyle(index % 2 === 0 ? pal.bg : pal.alt, 1)
    g.fillRect(0, y, W, FLOOR_H)
    g.fillStyle(0x1a120c, 0.35)
    g.fillRect(0, y, W, 2)
    g.fillStyle(pal.shaft, 1)
    g.fillRect(MARGIN, y, SHAFT_W, FLOOR_H)
    g.fillStyle(0x6a6258, 1)
    g.fillRect(MARGIN + SHAFT_W / 2 - 2, y, 4, FLOOR_H)
    g.fillStyle(0x8a8174, 0.7)
    g.fillRect(MARGIN + 8, y + 14, SHAFT_W - 16, 3)
    g.fillRect(MARGIN + 8, y + 40, SHAFT_W - 16, 3)
  }
}

function drawSurface(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x1f6b28, 1)
  g.fillRect(0, 0, W, 26)
  g.fillStyle(0x3aaa48, 1)
  g.fillRect(0, 0, W, 22)
  g.fillStyle(0xffe566, 1)
  g.fillRect(18, 8, 5, 5)
  g.fillRect(W - 24, 8, 5, 5)
  g.fillRect(34, 9, 3, 3)
  g.fillRect(W - 40, 9, 3, 3)

  for (let i = 0; i < 86; i++) {
    const t = i / 86
    const r = Math.round(120 + (190 - 120) * t)
    const gc = Math.round(200 + (230 - 200) * t)
    const b = Math.round(255)
    g.fillStyle((r << 16) | (gc << 8) | b, 1)
    g.fillRect(0, 26 + i, W, 1)
  }

  const sunX = 250
  const sunY = 62
  g.lineStyle(3, 0xffe7a0, 1)
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2 + 0.2
    g.lineBetween(
      sunX + Math.cos(ang) * 16,
      sunY + Math.sin(ang) * 16,
      sunX + Math.cos(ang) * 28,
      sunY + Math.sin(ang) * 28,
    )
  }
  g.fillStyle(0xfff2a8, 1)
  g.fillCircle(sunX, sunY, 14)
  g.fillStyle(0xffe566, 1)
  g.fillCircle(sunX, sunY, 10)

  g.fillStyle(0x67b84a, 1)
  g.fillCircle(70, 118, 48)
  g.fillStyle(0x7ec85a, 1)
  g.fillCircle(150, 124, 56)
  g.fillStyle(0x5aaa40, 1)
  g.fillCircle(300, 120, 52)
  g.fillStyle(0x8ed468, 1)
  g.fillCircle(230, 128, 40)

  g.fillStyle(0x3d8c32, 1)
  g.fillRect(0, 124, W, SURFACE_H - 124)
  g.fillStyle(0x67c843, 1)
  g.fillRect(0, 118, W, 10)
  g.fillStyle(0x8fe05a, 1)
  for (let x = 0; x < W; x += 8) {
    const h = 4 + ((x * 3) % 6)
    g.fillRect(x, 118 - h, 5, h)
  }

  const flowers: [number, number][] = [
    [0xff5a7a, 28],
    [0xffd23a, 54],
    [0xffffff, 86],
    [0xff5a7a, 118],
    [0x8fd0ff, 250],
    [0xffd23a, 360],
  ]
  for (const [color, x] of flowers) {
    g.fillStyle(0x2f7a32, 1)
    g.fillRect(x + 2, 128, 2, 8)
    g.fillStyle(color, 1)
    g.fillCircle(x + 3, 128, 3)
  }

  g.lineStyle(3, 0x5a4632, 1)
  g.lineBetween(96, 156, 230, 156)
  g.lineStyle(2, 0x3a2c1c, 1)
  g.lineBetween(96, 150, 230, 150)

  g.fillStyle(0x2a1a10, 0.45)
  g.fillRect(0, SURFACE_H - 4, W, 4)
}

function drawFloor(g: Phaser.GameObjects.Graphics, floor: Floor, state: GameState): void {
  const y = floorTop(floor.index)
  const pal = floorPalette(floor)
  g.fillStyle(floor.index % 2 === 0 ? pal.bg : pal.alt, 1)
  g.fillRect(0, y, W, FLOOR_H)

  const prev = state.floors.find((f) => f.index === floor.index - 1)
  const seam = !prev || prev.zone !== floor.zone
  const seamColor = (PALETTE[floor.zone] ?? PALETTE[1]).seam
  g.fillStyle(seam ? seamColor : 0x1a120c, seam ? 0.9 : 0.28)
  g.fillRect(0, y, W, seam ? 4 : 2)

  for (let n = 0; n < 5; n++) {
    const px = 70 + Math.floor(hash(floor.index * 17 + n) * (W - 90))
    const py = y + 8 + Math.floor(hash(floor.index * 31 + n) * (FLOOR_H - 16))
    g.fillStyle(pal.pebble, 0.8)
    g.fillRect(px, py, 3 + (n % 2), 2 + (n % 3))
  }

  if (floor.zone === 2) {
    g.fillStyle(0xe2b02a, 0.35)
    g.fillRect(80 + (floor.index % 5) * 30, y + 20, 18, 4)
    g.fillRect(140 + (floor.index % 3) * 40, y + 48, 14, 3)
  }
  if (floor.zone === 3) {
    g.fillStyle(0xff5ad0, 0.45)
    g.fillTriangle(100, y + 40, 106, y + 28, 112, y + 40)
    g.fillStyle(0x7cf0ff, 0.4)
    g.fillTriangle(200, y + 50, 206, y + 36, 212, y + 50)
  }
  if (floor.zone === 4) {
    g.fillStyle(0x7ecbff, 0.7)
    g.fillTriangle(120, y + 46, 128, y + 24, 136, y + 46)
    g.fillStyle(0xb388ff, 0.7)
    g.fillTriangle(210, y + 50, 218, y + 30, 226, y + 50)
  }
  if (floor.zone === 5) {
    g.fillStyle(0xe6d3b0, 0.8)
    g.fillRect(130, y + 36, 22, 6)
    g.fillRect(150, y + 30, 4, 14)
  }
  if (floor.zone === 6) {
    g.fillStyle(0xf4fbff, 0.55)
    g.fillRect(110, y + 18, 16, 10)
    g.fillRect(200, y + 40, 20, 8)
  }
  if (floor.zone === 7) {
    g.fillStyle(0xff5a1f, 0.55)
    g.fillRect(100, y + 44, 28, 4)
    g.fillStyle(0xffd23a, 0.7)
    g.fillRect(180, y + 22, 10, 10)
  }
  if (floor.zone === 8) {
    g.fillStyle(0x7dff6a, 0.55)
    g.fillCircle(130, y + 28, 6)
    g.fillStyle(0xd56bff, 0.6)
    g.fillCircle(220, y + 46, 5)
  }

  g.fillStyle(pal.shaft, 1)
  g.fillRect(MARGIN, y, SHAFT_W, FLOOR_H)
  g.fillStyle(0x6a6258, 1)
  g.fillRect(MARGIN + SHAFT_W / 2 - 2, y, 4, FLOOR_H)
  g.fillStyle(0x8a8174, 1)
  for (let i = 10; i < FLOOR_H; i += 16) {
    g.fillRect(MARGIN + 8, y + i, SHAFT_W - 16, 3)
  }

  const cleared = floor.blocks.length > 0 && floor.blocks.every((b) => b.hp <= 0)
  if (cleared) {
    const left = blockX(0) - 2
    const right = blockX(floor.blocks.length - 1) + BLOCK + 2
    g.fillStyle(0x4a3018, 1)
    g.fillRect(left, y + 8, 4, FLOOR_H - 14)
    g.fillRect(right - 4, y + 8, 4, FLOOR_H - 14)
    g.fillStyle(0x6b4424, 1)
    g.fillRect(left, y + 6, right - left, 5)
    g.fillRect(left, y + FLOOR_H - 8, right - left, 4)
  }

  for (let i = 0; i < floor.blocks.length; i++) {
    if (floor.blocks[i].hp <= 0) continue
    const hx = blockX(i) - 2
    const hy = blockY(floor.index) - 2
    g.fillStyle(0x1a120c, 0.45)
    g.fillRect(hx, hy + 3, BLOCK + 4, BLOCK + 4)
    g.fillStyle(floor.zone === 3 ? 0x140c22 : floor.zone === 2 ? 0x24160e : 0x2a1a10, 1)
    g.fillRect(hx, hy, BLOCK + 4, BLOCK + 4)
  }
}
