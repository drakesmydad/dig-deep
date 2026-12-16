import Phaser from 'phaser'

interface Bit {
  img: Phaser.GameObjects.Image
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  grav: number
  hx: number | null
  hy: number | null
  alive: boolean
}

interface Floater {
  t: Phaser.GameObjects.Text
  x: number
  y: number
  vy: number
  life: number
  alive: boolean
  screen: boolean
}

/** Block bursts live in the mine so they scroll with the rock. UI pops stay on screen. */
export class Juice {
  private readonly worldBits: Bit[] = []
  private readonly screenBits: Bit[] = []
  private readonly floaters: Floater[] = []

  constructor(scene: Phaser.Scene, world: Phaser.GameObjects.Container) {
    const screen = scene.add.container(0, 0).setDepth(250)
    for (let i = 0; i < 64; i++) this.worldBits.push(this.makeBit(scene, world))
    for (let i = 0; i < 24; i++) this.screenBits.push(this.makeBit(scene, screen))
    for (let i = 0; i < 8; i++) this.floaters.push(this.makeFloater(scene, world, false))
    for (let i = 0; i < 8; i++) this.floaters.push(this.makeFloater(scene, screen, true))
  }

  private makeBit(scene: Phaser.Scene, parent: Phaser.GameObjects.Container): Bit {
    const img = scene.add.image(0, 0, 'speck').setVisible(false)
    parent.add(img)
    return { img, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, grav: 0, hx: null, hy: null, alive: false }
  }

  private makeFloater(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, screen: boolean): Floater {
    const t = scene.add
      .text(0, 0, '', {
        fontFamily: 'Pix, monospace',
        fontSize: '10px',
        color: '#fff4c8',
        stroke: '#1a120c',
        strokeThickness: 3,
        padding: { x: 2, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setResolution(1)
    parent.add(t)
    return { t, x: 0, y: 0, vy: 0, life: 0, alive: false, screen }
  }

  burst(x: number, y: number, color: number, count: number, power: number): void {
    let left = count
    for (const b of this.worldBits) {
      if (left <= 0) break
      if (b.alive) continue
      left -= 1
      const a = Math.random() * Math.PI * 2
      const s = power * (0.35 + Math.random() * 0.85)
      b.alive = true
      b.x = x + (Math.random() - 0.5) * 8
      b.y = y + (Math.random() - 0.5) * 8
      b.vx = Math.cos(a) * s
      b.vy = Math.sin(a) * s - power * 0.35
      b.grav = 860
      b.hx = null
      b.hy = null
      b.life = 460 + Math.random() * 240
      b.max = b.life
      b.img
        .setVisible(true)
        .setTint(color)
        .setAlpha(1)
        .setPosition(b.x, b.y)
        .setScale(Math.random() > 0.55 ? 2.1 : 1.3)
    }
  }

  fly(x: number, y: number, tx: number, ty: number, color: number, count: number): void {
    let left = count
    for (const b of this.screenBits) {
      if (left <= 0) break
      if (b.alive) continue
      left -= 1
      b.alive = true
      b.x = x + (Math.random() - 0.5) * 20
      b.y = y
      b.vx = 0
      b.vy = 0
      b.grav = 0
      b.hx = tx + (Math.random() - 0.5) * 16
      b.hy = ty
      b.life = 520
      b.max = 520
      b.img.setVisible(true).setTint(color).setAlpha(1).setPosition(b.x, b.y).setScale(1.4)
    }
  }

  /** x/y are mine-local. Pass screen=true for HUD and shop text. */
  floater(x: number, y: number, msg: string, color: string, big: boolean, screen = false): void {
    let slot = this.floaters.find((f) => !f.alive && f.screen === screen)
    if (!slot) slot = this.floaters.find((f) => f.screen === screen)
    if (!slot) return
    slot.alive = true
    slot.x = x
    slot.y = y
    slot.vy = big ? -42 : -34
    slot.life = big ? 880 : 680
    slot.t
      .setText(msg)
      .setColor(color)
      .setFontSize(big ? 14 : 11)
      .setStroke('#1a120c', big ? 4 : 3)
      .setPosition(x, y)
      .setAlpha(1)
      .setVisible(true)
      .setScale(big ? 1.05 : 1)
  }

  update(dt: number): void {
    const step = dt / 1000
    this.stepBits(this.worldBits, dt, step)
    this.stepBits(this.screenBits, dt, step)
    for (const f of this.floaters) {
      if (!f.alive) continue
      f.life -= dt
      f.y += f.vy * step
      f.t.setPosition(f.x, f.y)
      f.t.setAlpha(f.life < 180 ? Math.max(0, f.life / 180) : 1)
      if (f.life <= 0) {
        f.alive = false
        f.t.setVisible(false)
      }
    }
  }

  private stepBits(bits: Bit[], dt: number, step: number): void {
    for (const b of bits) {
      if (!b.alive) continue
      b.life -= dt
      if (b.life <= 0) {
        b.alive = false
        b.img.setVisible(false)
        continue
      }
      if (b.hx != null && b.hy != null) {
        b.x += (b.hx - b.x) * Math.min(1, step * 6.5)
        b.y += (b.hy - b.y) * Math.min(1, step * 6.5)
      } else {
        b.vy += b.grav * step
        b.x += b.vx * step
        b.y += b.vy * step
      }
      b.img.setPosition(b.x, b.y)
      b.img.setAlpha(Math.max(0, b.life / b.max))
    }
  }
}
