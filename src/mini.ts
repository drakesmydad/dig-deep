import Phaser from 'phaser'
import { H, W, type ZoneId, zoneMul } from './balance'

export interface MiniOut {
  cash: number
  boost: boolean
}

export function scaled(zone: ZoneId, base: number): number {
  return Math.round(base * zoneMul(zone))
}

export function pix(
  scene: Phaser.Scene,
  x: number,
  y: number,
  str: string,
  size: number,
  color: string,
  ox = 0.5,
  oy = 0.5,
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, str, {
    fontFamily: 'Pix, monospace',
    fontSize: `${size}px`,
    color,
    align: 'center',
  })
  t.setOrigin(ox, oy)
  t.setResolution(1)
  t.setDepth(8)
  return t
}

function cardText(scene: Phaser.Scene, y: number, str: string, size: number, color: string): Phaser.GameObjects.Text {
  const t = scene.add.text(W / 2, y, str, {
    fontFamily: 'Pix, monospace',
    fontSize: `${size}px`,
    color,
    align: 'center',
    lineSpacing: 16,
  })
  t.setOrigin(0.5, 0.5)
  t.setResolution(1)
  t.setDepth(90)
  return t
}

function veil(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(80)
  g.fillStyle(0x140e0a, 1)
  g.fillRect(0, 0, W, H)
  return g
}

export function titleCard(scene: Phaser.Scene, title: string, line: string, onGo: () => void): void {
  const g = veil(scene)
  const a = cardText(scene, 300, title, 16, '#ffe566')
  const b = cardText(scene, 400, line, 8, '#fff6d0')
  const c = cardText(scene, 520, 'TAP TO START', 10, '#ffe566')
  scene.input.once('pointerdown', () => {
    g.destroy()
    a.destroy()
    b.destroy()
    c.destroy()
    scene.time.delayedCall(180, onGo)
  })
}

export function resultsCard(scene: Phaser.Scene, title: string, line: string, onGo: () => void): void {
  const g = veil(scene)
  const a = cardText(scene, 320, title, 16, '#ffe566')
  const b = cardText(scene, 410, line, 8, '#fff6d0')
  const c = cardText(scene, 520, 'TAP TO DIG', 10, '#ffe566')
  scene.time.delayedCall(220, () => {
    scene.input.once('pointerdown', () => {
      g.destroy()
      a.destroy()
      b.destroy()
      c.destroy()
      onGo()
    })
  })
}

/** Map a touch or mouse event into the 390×844 game, independent of CSS scale. */
export function pointerXY(scene: Phaser.Scene, p: Phaser.Input.Pointer): { x: number; y: number } {
  const canvas = scene.game.canvas
  const rect = canvas.getBoundingClientRect()
  const raw = p.event as TouchEvent | MouseEvent | undefined
  const touch =
    raw && 'changedTouches' in raw && raw.changedTouches?.length
      ? raw.changedTouches[0]
      : raw && 'touches' in raw && raw.touches?.length
        ? raw.touches[0]
        : null
  if (touch && rect.width > 0 && rect.height > 0) {
    return {
      x: ((touch.clientX - rect.left) / rect.width) * W,
      y: ((touch.clientY - rect.top) / rect.height) * H,
    }
  }
  return { x: p.worldX, y: p.worldY }
}

export function fillScreen(scene: Phaser.Scene, color = 0x24160f): void {
  scene.add.rectangle(W / 2, H / 2, W, H, color).setDepth(0)
}

export function finishMini(scene: Phaser.Scene, out: MiniOut): void {
  scene.events.emit('done', out)
  scene.scene.stop()
}
