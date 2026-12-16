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

function floorPalette(floor: Floor): { bg: number; alt: number; shaft: number; pebble: number } {
  if (floor.zone === 2) {
    const dark = Math.min(0.18, Math.max(0, floor.index - 41) * 0.004)
    return {
      bg: shade(0x7a4e1c, -dark),
      alt: shade(0x684214, -dark),
      shaft: shade(0x3a2410, -dark),
      pebble: shade(0xe2b04a, -dark * 0.15),
    }
  }
  if (floor.zone === 3) {
    const dark = Math.min(0.25, Math.max(0, floor.index - 91) * 0.004)
    return {
      bg: shade(0x321c52, -dark),
      alt: shade(0x261444, -dark),
      shaft: shade(0x180e2c, -dark),
      pebble: shade(0x6a48a0, -dark * 0.2),
    }
  }
  const dark = Math.min(0.32, floor.index * 0.007)
  return {
    bg: shade(0x7a4e2c, -dark),
    alt: shade(0x694226, -dark),
    shaft: shade(0x3d2818, -dark * 0.4),
    pebble: shade(0x4a301c, -dark * 0.2),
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
  g.fillStyle(seam && floor.zone === 2 ? 0xe2b02a : seam && floor.zone === 3 ? 0xc86bff : 0x1a120c, seam ? 0.9 : 0.28)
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
