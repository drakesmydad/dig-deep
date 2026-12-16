import Phaser from 'phaser'
import { W, type ZoneId } from './balance'
import { fillScreen, finishMini, pix, pointerXY, resultsCard, scaled, titleCard } from './mini'

const COLORS = [0x3a3a3a, 0xe09a62, 0xffe07a, 0xff5ad0]
const N = 6
const CELL = 50
const GAP = 4
const ORIGIN_X = (W - (N * CELL + (N - 1) * GAP)) / 2
const ORIGIN_Y = 168

export class MatchScene extends Phaser.Scene {
  private zone: ZoneId = 1
  private primed = false
  private phase: 'card' | 'play' | 'done' = 'card'
  private board: number[][] = []
  private left = 30
  private cash = 0
  private boost = false
  private g!: Phaser.GameObjects.Graphics
  private hud!: Phaser.GameObjects.Text
  private selected: { r: number; c: number } | null = null
  private drag: { r: number; c: number; x: number; y: number } | null = null
  private finger: number | null = null

  constructor() {
    super({ key: 'match', active: false })
  }

  create(data: { zone?: ZoneId; primed?: boolean }): void {
    this.zone = data?.zone ?? 1
    this.primed = !!data?.primed
    this.phase = 'card'
    this.left = 30
    this.cash = 0
    this.boost = false
    this.selected = null
    this.drag = null
    this.finger = null
    this.board = this.deal()
    if (this.primed) {
      this.board[2] = [0, 0, 0, 1, 2, 3]
      this.board[3][3] = 0
    }
    fillScreen(this)
    this.g = this.add.graphics().setDepth(2)
    this.hud = pix(this, W / 2, 48, '', 10, '#ffe566')
    this.draw()
    if (this.input.manager.touch) this.input.manager.touch.capture = true
    titleCard(this, 'GEM MATCH', 'SWIPE OR TAP TWO GEMS', () => {
      this.phase = 'play'
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.touchDown(p))
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.touchMove(p))
      this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.touchUp(p))
      this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.touchUp(p))
    })
  }

  update(_t: number, dt: number): void {
    if (this.phase !== 'play') return
    this.left -= Math.min(dt, 40) / 1000
    this.hud.setText(`${Math.ceil(Math.max(0, this.left))}s   $${this.cash}${this.boost ? '   2X' : ''}`)
    if (this.left <= 0) this.finish()
  }

  private deal(): number[][] {
    const board = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(Math.random() * 4)))
    for (let n = 0; n < 12; n++) {
      const hit = this.runs(board)
      if (!hit.length) break
      for (const cell of hit) board[cell.r][cell.c] = (board[cell.r][cell.c] + 1 + Math.floor(Math.random() * 2)) % 4
    }
    return board
  }

  private cellAt(x: number, y: number): { r: number; c: number } | null {
    const c = Math.floor((x - ORIGIN_X) / (CELL + GAP))
    const r = Math.floor((y - ORIGIN_Y) / (CELL + GAP))
    if (r < 0 || c < 0 || r >= N || c >= N) return null
    return { r, c }
  }

  private touchDown(p: Phaser.Input.Pointer): void {
    if (this.phase !== 'play') return
    if (this.finger != null && p.id !== this.finger) return
    const at = pointerXY(this, p)
    const cell = this.cellAt(at.x, at.y)
    if (!cell) return
    this.finger = p.id
    if (this.selected && this.adjacent(this.selected, cell)) {
      this.tryMove(this.selected, cell)
      this.drag = null
      this.finger = null
      return
    }
    this.selected = cell
    this.drag = { r: cell.r, c: cell.c, x: at.x, y: at.y }
    this.draw()
  }

  private touchMove(p: Phaser.Input.Pointer): void {
    if (this.phase !== 'play' || !this.drag || p.id !== this.finger) return
    const at = pointerXY(this, p)
    const dx = at.x - this.drag.x
    const dy = at.y - this.drag.y
    if (Math.hypot(dx, dy) < 18) return
    const target =
      Math.abs(dx) >= Math.abs(dy)
        ? { r: this.drag.r, c: this.drag.c + Math.sign(dx) }
        : { r: this.drag.r + Math.sign(dy), c: this.drag.c }
    const from = { r: this.drag.r, c: this.drag.c }
    this.drag = null
    this.finger = null
    if (this.inside(target)) this.tryMove(from, target)
    else {
      this.selected = null
      this.draw()
    }
  }

  private touchUp(p: Phaser.Input.Pointer): void {
    if (p.id !== this.finger) return
    const drag = this.drag
    this.drag = null
    this.finger = null
    if (this.phase !== 'play' || !drag) return
    const at = pointerXY(this, p)
    const dx = at.x - drag.x
    const dy = at.y - drag.y
    if (Math.hypot(dx, dy) < 18) return
    const target =
      Math.abs(dx) >= Math.abs(dy)
        ? { r: drag.r, c: drag.c + Math.sign(dx) }
        : { r: drag.r + Math.sign(dy), c: drag.c }
    if (this.inside(target)) this.tryMove({ r: drag.r, c: drag.c }, target)
  }

  private tryMove(from: { r: number; c: number }, to: { r: number; c: number }): void {
    if (!this.adjacent(from, to)) return
    this.selected = null
    this.swap(from, to)
    if (!this.resolve()) this.swap(from, to)
    this.draw()
  }

  private adjacent(a: { r: number; c: number }, b: { r: number; c: number }): boolean {
    return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1
  }

  private inside(cell: { r: number; c: number }): boolean {
    return cell.r >= 0 && cell.c >= 0 && cell.r < N && cell.c < N
  }

  private swap(a: { r: number; c: number }, b: { r: number; c: number }): void {
    const t = this.board[a.r][a.c]
    this.board[a.r][a.c] = this.board[b.r][b.c]
    this.board[b.r][b.c] = t
  }

  private resolve(): boolean {
    let any = false
    let chain = 0
    for (;;) {
      const groups = this.groups(this.board)
      if (!groups.length) break
      any = true
      chain += 1
      if (chain >= 2) this.boost = true
      for (const group of groups) {
        if (group.length >= 4) this.boost = true
        const base = group.length >= 5 ? 420 : group.length === 4 ? 220 : 90
        this.cash += scaled(this.zone, base)
        for (const cell of group) this.board[cell.r][cell.c] = -1
      }
      this.fall()
    }
    return any
  }

  private fall(): void {
    for (let c = 0; c < N; c++) {
      const stack: number[] = []
      for (let r = N - 1; r >= 0; r--) if (this.board[r][c] >= 0) stack.push(this.board[r][c])
      for (let r = N - 1; r >= 0; r--) this.board[r][c] = stack.shift() ?? Math.floor(Math.random() * 4)
    }
  }

  private groups(board: number[][]): { r: number; c: number }[][] {
    const seen = new Set<string>()
    const out: { r: number; c: number }[][] = []
    const take = (cells: { r: number; c: number }[]) => {
      const fresh = cells.filter((cell) => !seen.has(`${cell.r},${cell.c}`))
      if (cells.length >= 3 && fresh.length) {
        for (const cell of cells) seen.add(`${cell.r},${cell.c}`)
        out.push(cells)
      }
    }
    for (let r = 0; r < N; r++) {
      let run = 1
      for (let c = 1; c <= N; c++) {
        if (c < N && board[r][c] >= 0 && board[r][c] === board[r][c - 1]) run += 1
        else {
          if (run >= 3) take(Array.from({ length: run }, (_, k) => ({ r, c: c - 1 - k })))
          run = 1
        }
      }
    }
    for (let c = 0; c < N; c++) {
      let run = 1
      for (let r = 1; r <= N; r++) {
        if (r < N && board[r][c] >= 0 && board[r][c] === board[r - 1][c]) run += 1
        else {
          if (run >= 3) take(Array.from({ length: run }, (_, k) => ({ r: r - 1 - k, c })))
          run = 1
        }
      }
    }
    return out
  }

  private runs(board: number[][]): { r: number; c: number }[] {
    return this.groups(board).flat()
  }

  private draw(): void {
    this.g.clear()
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const x = ORIGIN_X + c * (CELL + GAP)
        const y = ORIGIN_Y + r * (CELL + GAP)
        const kind = this.board[r][c]
        this.g.fillStyle(0x1a120c, 1)
        this.g.fillRect(x, y, CELL, CELL)
        if (kind >= 0) {
        this.g.fillStyle(COLORS[kind], 1)
        this.g.fillRect(x + 4, y + 4, CELL - 8, CELL - 8)
        if (this.selected && this.selected.r === r && this.selected.c === c) {
          this.g.lineStyle(3, 0xfff6d0, 1)
          this.g.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4)
        }
      }
      }
    }
  }

  private finish(): void {
    if (this.phase === 'done') return
    this.phase = 'done'
    this.hud.setVisible(false)
    this.g.setVisible(false)
    this.input.off('pointerdown')
    this.input.off('pointermove')
    this.input.off('pointerup')
    this.input.off('pointerupoutside')
    const extra = this.boost ? '   2X FOR 60s' : ''
    resultsCard(this, 'SORTED', `+$${this.cash.toLocaleString('en-US')}${extra}`, () => {
      finishMini(this, { cash: this.cash, boost: this.boost })
    })
  }
}
