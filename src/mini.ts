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
    wordWrap: { width: 320 },
  })
  t.setOrigin(ox, oy)
  t.setResolution(1)
  t.setDepth(40)
  return t
}

function veil(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(30)
  g.fillStyle(0x140e0a, 0.94)
  g.fillRect(0, 0, W, H)
  return g
}

export function titleCard(scene: Phaser.Scene, title: string, line: string, onGo: () => void): void {
  const g = veil(scene)
  const a = pix(scene, W / 2, 340, title, 16, '#ffe566')
  const b = pix(scene, W / 2, 400, line, 10, '#fff6d0')
  const c = pix(scene, W / 2, 500, 'TAP TO START', 10, '#ffe566')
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
  const a = pix(scene, W / 2, 340, title, 16, '#ffe566')
  const b = pix(scene, W / 2, 410, line, 10, '#fff6d0')
  const c = pix(scene, W / 2, 500, 'TAP TO DIG', 10, '#ffe566')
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

export function fillScreen(scene: Phaser.Scene, color = 0x24160f): void {
  scene.add.rectangle(W / 2, H / 2, W, H, color).setDepth(0)
}

export function finishMini(scene: Phaser.Scene, out: MiniOut): void {
  scene.events.emit('done', out)
  scene.scene.stop()
}
