import Phaser from 'phaser'
import { W, type ZoneId } from './balance'
import { fillScreen, finishMini, pix, resultsCard, scaled, titleCard } from './mini'

const PERIOD = [1500, 980, 620]
const HALF = [0.11, 0.065, 0.04]

export class StrikeScene extends Phaser.Scene {
  private zone: ZoneId = 1
  private phase: 'card' | 'play' | 'done' = 'card'
  private hits = 0
  private g!: Phaser.GameObjects.Graphics
  private label!: Phaser.GameObjects.Text

  constructor() {
    super({ key: 'strike', active: false })
  }

  create(data: { zone?: ZoneId }): void {
    this.zone = data?.zone ?? 1
    this.phase = 'card'
    this.hits = 0
    fillScreen(this)
    this.g = this.add.graphics().setDepth(2)
    this.label = pix(this, W / 2, 180, 'HIT 0 / 3', 12, '#ffe566')
    titleCard(this, 'PERFECT STRIKE', 'TAP WHEN THE NEEDLE IS GREEN', () => {
      this.phase = 'play'
      this.input.on('pointerdown', () => this.swing())
    })
  }

  update(time: number): void {
    if (this.phase !== 'play') return
    this.draw(this.needle(time))
  }

  private needle(time: number): number {
    const period = PERIOD[Math.min(this.hits, 2)]
    const t = (time % period) / period
    return t < 0.5 ? t * 2 : (1 - t) * 2
  }

  private draw(needle: number): void {
    const half = HALF[Math.min(this.hits, 2)]
    this.g.clear()
    this.g.fillStyle(0x3a2418, 1)
    this.g.fillCircle(W / 2, 390, 78)
    this.g.fillStyle(this.hits >= 2 ? 0x6a4a3a : 0x8d939c, 1)
    this.g.fillCircle(W / 2, 384, 70)
    if (this.hits >= 1) {
      this.g.lineStyle(4, 0x2a2018, 1)
      this.g.lineBetween(W / 2 - 20, 360, W / 2 + 10, 400)
    }
    if (this.hits >= 2) {
      this.g.lineBetween(W / 2 + 16, 350, W / 2 - 8, 410)
    }
    const x = 36
    const y = 560
    const w = 318
    this.g.fillStyle(0x1a120c, 1)
    this.g.fillRect(x, y, w, 28)
    const sweet = w * half * 2
    this.g.fillStyle(0x3cba4c, 1)
    this.g.fillRect(x + w / 2 - sweet / 2, y, sweet, 28)
    const nx = x + needle * w
    this.g.fillStyle(0xffe566, 1)
    this.g.fillTriangle(nx, y - 8, nx - 8, y - 22, nx + 8, y - 22)
    this.label.setText(`HIT ${this.hits} / 3`)
  }

  private swing(): void {
    if (this.phase !== 'play') return
    const needle = this.needle(this.time.now)
    const half = HALF[Math.min(this.hits, 2)]
    if (Math.abs(needle - 0.5) > half) {
      this.finish(false)
      return
    }
    this.hits += 1
    if (this.hits >= 3) this.finish(true)
  }

  private finish(jackpot: boolean): void {
    if (this.phase === 'done') return
    this.phase = 'done'
    this.label.setVisible(false)
    this.g.setVisible(false)
    this.input.off('pointerdown')
    const cash = jackpot ? scaled(this.zone, 1600) : scaled(this.zone, 70 + this.hits * 90)
    const title = jackpot ? 'JACKPOT' : 'IT HOLDS'
    resultsCard(this, title, `+$${cash.toLocaleString('en-US')}`, () => {
      finishMini(this, { cash, boost: false })
    })
  }
}
