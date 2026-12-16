import Phaser from 'phaser'
import { W, type ZoneId } from './balance'
import { fillScreen, finishMini, pix, resultsCard, scaled, titleCard } from './mini'

type Pickup = { lane: number; y: number; kind: 'ore' | 'gem' | 'rock'; taken: boolean }

const LANES = [78, 195, 312]
const CART_Y = 690

export class CartScene extends Phaser.Scene {
  private zone: ZoneId = 1
  private phase: 'card' | 'play' | 'done' = 'card'
  private lane = 1
  private haul = 0
  private gems = 0
  private ore = 0
  private hits = 0
  private left = 20
  private stun = 0
  private spawn = 0
  private items: Pickup[] = []
  private g!: Phaser.GameObjects.Graphics
  private hud!: Phaser.GameObjects.Text
  private downX = 0

  constructor() {
    super({ key: 'cart', active: false })
  }

  create(data: { zone?: ZoneId }): void {
    this.zone = data?.zone ?? 1
    this.phase = 'card'
    this.lane = 1
    this.haul = 0
    this.gems = 0
    this.ore = 0
    this.hits = 0
    this.left = 20
    this.stun = 0
    this.spawn = 0
    this.items = []
    fillScreen(this, 0x1a120c)
    this.g = this.add.graphics().setDepth(2)
    this.hud = pix(this, W / 2, 48, '', 10, '#ffe566')
    titleCard(this, 'ORE CART RUSH', 'TAP LEFT OR RIGHT\nTO SWITCH LANES', () => {
      this.phase = 'play'
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
        this.downX = p.x
      })
      this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.steer(p.x))
    })
  }

  update(_t: number, dt: number): void {
    if (this.phase !== 'play') return
    const step = Math.min(dt, 40) / 1000
    this.left -= step
    this.stun = Math.max(0, this.stun - step)
    this.spawn -= step
    if (this.spawn <= 0) {
      this.spawn = 0.48
      if (Math.random() > 0.22) {
        const roll = Math.random()
        const kind = roll < 0.16 ? 'rock' : roll < 0.4 ? 'gem' : 'ore'
        this.items.push({ lane: Math.floor(Math.random() * 3), y: -30, kind, taken: false })
      }
    }
    const speed = 360
    for (const item of this.items) {
      item.y += speed * step
      if (!item.taken && item.lane === this.lane && Math.abs(item.y - CART_Y) < 36 && this.stun <= 0) {
        item.taken = true
        this.collect(item.kind)
      }
    }
    this.items = this.items.filter((item) => item.y < 900)
    this.hud.setText(`${Math.ceil(Math.max(0, this.left))}s   $${this.haul}`)
    this.draw()
    if (this.left <= 0) this.finish()
  }

  private steer(x: number): void {
    if (this.phase !== 'play' || this.stun > 0) return
    const dx = x - this.downX
    if (dx > 36) this.lane = Math.min(2, this.lane + 1)
    else if (dx < -36) this.lane = Math.max(0, this.lane - 1)
    else if (x < W / 2) this.lane = Math.max(0, this.lane - 1)
    else this.lane = Math.min(2, this.lane + 1)
  }

  private collect(kind: Pickup['kind']): void {
    if (kind === 'rock') {
      this.hits += 1
      this.haul = Math.max(0, this.haul - scaled(this.zone, 36))
      this.stun = 0.7
      return
    }
    if (kind === 'gem') {
      this.gems += 1
      this.haul += scaled(this.zone, 80)
    } else {
      this.ore += 1
      this.haul += scaled(this.zone, 28)
    }
  }

  private draw(): void {
    this.g.clear()
    this.g.fillStyle(0x3a2a22, 1)
    this.g.fillRect(40, 80, 310, 720)
    for (const x of LANES) {
      this.g.fillStyle(0x6a5438, 1)
      this.g.fillRect(x - 28, 80, 8, 720)
      this.g.fillRect(x + 20, 80, 8, 720)
    }
    for (const item of this.items) {
      if (item.taken) continue
      const x = LANES[item.lane]
      const color = item.kind === 'rock' ? 0x6e757e : item.kind === 'gem' ? 0xff5ad0 : 0xffe07a
      this.g.fillStyle(color, 1)
      if (item.kind === 'rock') this.g.fillRect(x - 16, item.y - 16, 32, 32)
      else this.g.fillCircle(x, item.y, item.kind === 'gem' ? 12 : 10)
    }
    const cx = LANES[this.lane]
    this.g.fillStyle(this.stun > 0 ? 0xd4543c : 0xc47c08, 1)
    this.g.fillRect(cx - 22, CART_Y - 16, 44, 28)
    this.g.fillStyle(0xffe566, 1)
    this.g.fillRect(cx - 10, CART_Y - 24, 20, 10)
  }

  private finish(): void {
    if (this.phase === 'done') return
    this.phase = 'done'
    this.hud.setVisible(false)
    this.g.setVisible(false)
    this.input.off('pointerdown')
    this.input.off('pointerup')
    resultsCard(this, 'HAUL IN', `+$${this.haul.toLocaleString('en-US')}   ${this.gems} GEMS`, () => {
      finishMini(this, { cash: this.haul, boost: false })
    })
  }
}
