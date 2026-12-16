import Phaser from 'phaser'
import { buildArt } from './art'
import { drawBackdrop } from './backdrop'
import { Juice } from './juice'
import {
  BAG_BTN,
  CASH_PILL,
  DEPTH_PILL,
  GEAR,
  GOAL_Y,
  ROW_H,
  ROW_W,
  ROW_X,
  ROWS_Y,
  SEND_BTN,
  SHACK,
  CART,
  SHOP,
  VIEW_H,
  contains,
  inPlayfield,
  type Rect,
} from './layout'
import {
  BLOCK,
  FLOOR_H,
  GATE_H,
  HUD_H,
  KIND_TINT,
  MARGIN,
  SHAFT_W,
  SURFACE_H,
  W,
  type Block,
  type BlockKind,
  type Floor,
  type GameState,
  bagCapacity,
  bagLock,
  blockX,
  blockY,
  elevInterval,
  elevLock,
  floorTop,
  formatDepth,
  formatMoney,
  isEventBlock,
  minerDamage,
  minerLock,
  minerSwingMs,
  nextBagCost,
  nextElevCost,
  nextMinerCost,
  nextPickCost,
  pickLock,
  speedLock,
  speedSticker,
} from './balance'
import {
  applyOffline,
  assignMiners,
  bagValue,
  gateInfo,
  goalText,
  grantCash,
  grindSeam,
  laterHint,
  loadGame,
  offlineCopy,
  resetSave,
  saveGame,
  sellBag,
  setSaveFrozen,
  shownDepth,
  swingAt,
  tryBuyBag,
  tryBuyElevator,
  tryBuyMiner,
  tryBuyPick,
  tryBuySpeed,
  tryUnlock,
  type OfflineReport,
} from './logic'
import { type MiniOut } from './mini'

interface Row {
  root: Phaser.GameObjects.Container
  bg: Phaser.GameObjects.Graphics
  glow: Phaser.GameObjects.Graphics
  title: Phaser.GameObjects.Text
  price: Phaser.GameObjects.Text
  baseX: number
  baseY: number
  w: number
  h: number
  hot: boolean
}

interface BlockView {
  root: Phaser.GameObjects.Container
  img: Phaser.GameObjects.Image
  crack: Phaser.GameObjects.Image
  flash: Phaser.GameObjects.Image
  sparkle: Phaser.GameObjects.Image | null
  bubble: Phaser.GameObjects.Container | null
  floor: number
  index: number
}

interface MinerSprite {
  root: Phaser.GameObjects.Container
  pick: Phaser.GameObjects.Image
  swinging: boolean
}

type RowId = 'pick' | 'miner' | 'speed' | 'elev' | 'bag' | 'send'

const THEME: Record<RowId, { on: number; edge: number; off: number; edgeOff: number }> = {
  pick: { on: 0xf0a020, edge: 0xc47c08, off: 0x6b5228, edgeOff: 0x463618 },
  miner: { on: 0x3cba4c, edge: 0x248a30, off: 0x2c5c34, edgeOff: 0x1a3c22 },
  speed: { on: 0xf0c030, edge: 0xc49208, off: 0x6b5820, edgeOff: 0x463c14 },
  elev: { on: 0x3a8eef, edge: 0x1d62b8, off: 0x2c4e78, edgeOff: 0x1a3050 },
  bag: { on: 0x2f9e4a, edge: 0x1d7030, off: 0x2c5c34, edgeOff: 0x1a3c22 },
  send: { on: 0xf0a020, edge: 0xc47c08, off: 0x7a5a30, edgeOff: 0x4a3818 },
}

export class GameScene extends Phaser.Scene {
  private state!: GameState
  private world!: Phaser.GameObjects.Container
  private bg!: Phaser.GameObjects.Graphics
  private props!: Phaser.GameObjects.Container
  private blocksLayer!: Phaser.GameObjects.Container
  private actorLayer!: Phaser.GameObjects.Container
  private juice!: Juice
  private blockViews = new Map<string, BlockView>()
  private miners: MinerSprite[] = []
  private lamps: Phaser.GameObjects.Image[] = []
  private car: Phaser.GameObjects.Image | null = null
  private cart!: Phaser.GameObjects.Container
  private clouds: Phaser.GameObjects.Image[] = []
  private rows: Record<RowId, Row> = {} as Record<RowId, Row>
  private hits: Record<string, Rect> = {}
  private hudCash!: Phaser.GameObjects.Text
  private hudDepth!: Phaser.GameObjects.Text
  private goalLabel!: Phaser.GameObjects.Text
  private sellHint!: Phaser.GameObjects.Text
  private gatePrice: Phaser.GameObjects.Text | null = null
  private gateBtn: Rect | null = null

  private scroll = 0
  private scrollGoal = 0
  private dragging = false
  private moved = false
  private startY = 0
  private startScroll = 0
  private downUi: string | null = null
  private pointerId: number | null = null
  private pressedKey: string | null = null
  private lastDrag = -99999
  private now = 0
  private paused = false
  private dirty = false
  private saveAcc = 0
  private wiping = false
  private minerAcc: number[] = []
  private elevAcc = 0
  private elevBusy = false

  private modal: null | 'offline' | 'settings' | 'confirm' = null
  private dim!: Phaser.GameObjects.Rectangle
  private offlineView!: Phaser.GameObjects.Container
  private settingsView!: Phaser.GameObjects.Container
  private confirmView!: Phaser.GameObjects.Container
  private offHero!: Phaser.GameObjects.Text
  private offSub!: Phaser.GameObjects.Text
  private offFoot!: Phaser.GameObjects.Text
  private offCap!: Phaser.GameObjects.Text
  private dugLine!: Phaser.GameObjects.Text
  private earnedLine!: Phaser.GameObjects.Text
  private toast!: Phaser.GameObjects.Container
  private toastTitle!: Phaser.GameObjects.Text
  private toastSub!: Phaser.GameObjects.Text
  private toastUntil = 0
  private nextBoulder = 0
  private digSave = 0
  private debugPrime = false
  private boostBadge!: Phaser.GameObjects.Text

  private readonly collectRect: Rect = { x: 48, y: 508, w: 294, h: 52 }
  private readonly resetRect: Rect = { x: 48, y: 468, w: 294, h: 48 }
  private readonly closeRect: Rect = { x: 48, y: 528, w: 294, h: 44 }
  private readonly yesRect: Rect = { x: 48, y: 430, w: 294, h: 48 }
  private readonly noRect: Rect = { x: 48, y: 490, w: 294, h: 44 }

  constructor() {
    super('game')
  }

  create(): void {
    this.modal = null
    this.wiping = false
    this.clouds = []
    this.pointerId = null
    this.dragging = false
    this.moved = false
    this.downUi = null
    this.pressedKey = null
    this.paused = false
    this.dirty = false
    this.scroll = 0
    this.scrollGoal = 0
    this.minerAcc = []
    this.elevAcc = 0
    this.saveAcc = 0
    const loaded = loadGame(Date.now())
    this.state = loaded.state
    buildArt(this)
    this.input.mouse?.disableContextMenu()

    this.world = this.add.container(0, HUD_H).setDepth(0)
    this.bg = this.add.graphics()
    this.props = this.add.container(0, 0)
    this.blocksLayer = this.add.container(0, 0)
    this.actorLayer = this.add.container(0, 0)
    this.world.add([this.bg, this.props, this.blocksLayer, this.actorLayer])

    this.buildProps()
    this.juice = new Juice(this, this.world)
    this.buildHud()
    this.buildPanel()
    this.buildToast()
    this.buildModals()
    this.rebuildWorld()
    this.applyDebug()
    this.nextBoulder = this.state.digMs + 120_000 + Math.random() * 60_000
    this.refreshUi()
    this.maybeFollow(true)

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p))
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p))
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p))
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p))

    document.addEventListener('visibilitychange', this.onVis)
    window.addEventListener('pagehide', this.onHide)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.teardown()
      if (!this.wiping) saveGame(this.state)
    })

    if (loaded.offline.show) this.openOffline(loaded.offline)
    document.getElementById('boot')?.remove()
    this.expose()
  }

  update(time: number, dt: number): void {
    this.now = time
    const step = Math.min(dt, 48)
    if (!this.paused && this.modal !== 'offline') {
      this.tickCrew(step)
      this.tickEvents(step)
    }
    this.paintBoost()
    this.placeCrew()
    this.juice.update(step)
    this.tickScroll(step)
    this.tickDecor(step)
    if (this.toastUntil && time > this.toastUntil) {
      this.toast.setVisible(false)
      this.toastUntil = 0
    }
    if (!this.paused && this.dirty) {
      this.saveAcc += step
      if (this.saveAcc > 1600) {
        this.saveAcc = 0
        this.dirty = false
        saveGame(this.state)
      }
    }
  }

  private expose(): void {
    if (!import.meta.env.DEV) return
    const self = this
    ;(window as unknown as { __DIG?: unknown }).__DIG = {
      get state() {
        return self.state
      },
      layout: () => self.debugLayout(),
      setSaveFrozen,
    }
  }

  private debugLayout(): unknown {
    const blocks = []
    for (const view of this.blockViews.values()) {
      const block = this.blockAt(view.floor, view.index)
      if (!block || block.hp <= 0) continue
      const rect = this.blockRect(view.floor, view.index)
      blocks.push({
        floor: view.floor,
        i: view.index,
        kind: block.kind,
        hp: block.hp,
        max: block.maxHp,
        value: block.value,
        ...rect,
      })
    }
    return {
      scroll: this.scroll,
      cash: this.state.cash,
      depth: shownDepth(this.state),
      zone: this.state.zone,
      pickaxe: this.state.pickaxe,
      miners: this.state.miners,
      elevator: this.state.elevator,
      bag: this.state.bag.length,
      bagSize: bagCapacity(this.state.bagLevel),
      totalEarned: this.state.totalEarned,
      totalDug: this.state.totalDug,
      modal: this.modal,
      blocks,
      ui: {
        sell: this.hits.send,
        pick: this.hits.pick,
        miner: this.hits.miner,
        elev: this.hits.elev,
        bag: this.hits.bag,
        gear: GEAR,
        gate: this.gateScreen(),
        next: {
          pick: nextPickCost(this.state.pickaxe, this.state.zone),
          miner: nextMinerCost(this.state.miners, this.state.zone),
          elev: nextElevCost(this.state.elevator, this.state.zone),
          bag: nextBagCost(this.state.bagLevel, this.state.zone),
          gate: gateInfo(this.state)?.cost ?? null,
        },
        collect: this.modal === 'offline' ? this.collectRect : null,
        reset: this.modal === 'settings' ? this.resetRect : this.modal === 'confirm' ? this.yesRect : null,
        close: this.modal === 'settings' ? this.closeRect : this.modal === 'confirm' ? this.noRect : null,
      },
    }
  }

  private readonly onVis = (): void => {
    if (document.hidden) {
      this.paused = true
      saveGame(this.state)
      return
    }
    this.paused = false
    const report = applyOffline(this.state, Date.now())
    saveGame(this.state)
    this.rebuildWorld()
    this.refreshUi()
    this.maybeFollow(false)
    if (report.show) this.openOffline(report)
  }

  private readonly onHide = (): void => {
    if (!this.wiping) saveGame(this.state)
  }

  private teardown(): void {
    document.removeEventListener('visibilitychange', this.onVis)
    window.removeEventListener('pagehide', this.onHide)
  }

  private buildProps(): void {
    const banner = this.text(W / 2, 5, 'THE SURFACE', 10, '#fff8e8', 0.5, 0)
    this.props.add(banner)

    for (const [x, y] of [
      [18, 40],
      [120, 58],
      [300, 46],
    ] as const) {
      const cloud = this.add.image(x, y, 'cloud').setOrigin(0, 0)
      this.clouds.push(cloud)
      this.props.add(cloud)
    }

    const shack = this.add.container(SHACK.x, SHACK.y)
    shack.add(this.add.image(0, 0, 'shack').setOrigin(0, 0))
    shack.add(this.text(48, 52, 'MINE', 8, '#fff6e0', 0.5, 0.5))
    this.props.add(shack)

    this.cart = this.add.container(CART.x, CART.y)
    this.cart.add(this.add.image(0, 0, 'cart').setOrigin(0, 0))
    this.cart.add(this.text(50, 8, 'SELL', 8, '#fffaf0', 0.5, 0.5))
    this.props.add(this.cart)

    const shop = this.add.container(SHOP.x, SHOP.y)
    shop.add(this.add.image(0, 0, 'shop').setOrigin(0, 0))
    shop.add(this.text(46, 62, 'SHOP', 8, '#3a2410', 0.5, 0.5, 'none'))
    this.props.add(shop)
  }

  private buildHud(): void {
    const hud = this.add.container(0, 0).setDepth(210)
    const g = this.add.graphics()
    g.fillStyle(0x2c1c12, 1)
    g.fillRect(0, 0, W, HUD_H)
    g.fillStyle(0x1a0e08, 1)
    g.fillRect(0, HUD_H - 4, W, 4)
    paintPill(g, CASH_PILL, 0xf6e6c8, 0xe2c89a)
    paintPill(g, DEPTH_PILL, 0xf6e6c8, 0xe2c89a)
    g.fillStyle(0xc4a06a, 1)
    g.fillRoundedRect(GEAR.x, GEAR.y + 2, GEAR.w, GEAR.h, 8)
    g.fillStyle(0xf0e2c4, 1)
    g.fillRoundedRect(GEAR.x, GEAR.y, GEAR.w, GEAR.h - 2, 8)
    hud.add(g)
    hud.add(this.add.image(CASH_PILL.x + 22, CASH_PILL.y + 19, 'icon-coin'))
    hud.add(this.add.image(DEPTH_PILL.x + 22, DEPTH_PILL.y + 19, 'icon-mount').setScale(0.8))
    hud.add(this.add.image(GEAR.x + 17, GEAR.y + 16, 'icon-gear').setScale(0.72))
    this.hudCash = this.text(CASH_PILL.x + 40, CASH_PILL.y + 20, '$0', 10, '#5a3414', 0, 0.5, 'none')
    this.hudDepth = this.text(DEPTH_PILL.x + 42, DEPTH_PILL.y + 20, '0m', 10, '#5a3414', 0, 0.5, 'none')
    hud.add([this.hudCash, this.hudDepth])
    this.boostBadge = this.text(W - 10, HUD_H + 10, '', 8, '#ffe566', 1, 0).setDepth(250).setVisible(false)
  }

  private buildPanel(): void {
    const panel = this.add.container(0, 0).setDepth(220)
    const g = this.add.graphics()
    g.fillStyle(0x2a1a10, 1)
    g.fillRect(0, GOAL_Y - 12, W, 844)
    g.fillStyle(0x6b4423, 1)
    g.fillRect(0, GOAL_Y - 12, W, 4)
    panel.add(g)
    this.goalLabel = this.text(12, GOAL_Y, '', 8, '#ffd36a', 0, 0)
    panel.add(this.goalLabel)

    this.rows.pick = this.makeRow('pick', ROW_X, ROWS_Y[0], ROW_W, ROW_H, 'icon-pick')
    this.rows.miner = this.makeRow('miner', ROW_X, ROWS_Y[1], ROW_W, ROW_H, 'icon-miner')
    this.rows.speed = this.makeRow('speed', ROW_X, ROWS_Y[2], ROW_W, ROW_H, 'icon-speed')
    this.rows.elev = this.makeRow('elev', ROW_X, ROWS_Y[3], ROW_W, ROW_H, 'icon-elev')
    this.rows.bag = this.makeRow('bag', BAG_BTN.x, BAG_BTN.y, BAG_BTN.w, BAG_BTN.h, 'icon-bag')
    this.rows.send = this.makeRow('send', SEND_BTN.x, SEND_BTN.y, SEND_BTN.w, SEND_BTN.h, 'icon-up')
    this.sellHint = this.text(SEND_BTN.x + SEND_BTN.w / 2, SEND_BTN.y - 4, 'TAP TO SELL', 8, '#fff6d0', 0.5, 1)
      .setDepth(240)
      .setVisible(false)
  }

  private makeRow(id: RowId, x: number, y: number, w: number, h: number, icon: string): Row {
    const root = this.add.container(x, y).setDepth(230)
    const glow = this.add.graphics()
    glow.fillStyle(0xffe566, 1)
    glow.fillRoundedRect(-4, -4, w + 8, h + 8, 12)
    glow.setAlpha(0)
    const bg = this.add.graphics()
    const img = this.add.image(8, h / 2, icon).setOrigin(0, 0.5)
    if (h < 50) img.setScale(0.9)
    const title = this.text(id === 'bag' || id === 'send' ? 40 : 46, h / 2 - 1, '', 8, '#fffaf0', 0, 0.5)
    const price = this.text(w - 10, h / 2 - 1, '', 8, '#fff6d8', 1, 0.5)
    root.add([glow, bg, img, title, price])
    this.hits[id] = { x, y, w, h }
    return { root, bg, glow, title, price, baseX: x, baseY: y, w, h, hot: false }
  }

  private buildToast(): void {
    this.toast = this.add.container(W / 2, 300).setDepth(320).setVisible(false)
    const g = this.add.graphics()
    g.fillStyle(0x1a120c, 0.92)
    g.fillRoundedRect(-150, -36, 300, 72, 12)
    g.fillStyle(0xffe566, 1)
    g.fillRect(-40, -36, 80, 4)
    this.toastTitle = this.text(0, -14, '', 12, '#ffe566', 0.5, 0.5)
    this.toastSub = this.text(0, 12, '', 8, '#fff6d8', 0.5, 0.5)
    this.toast.add([g, this.toastTitle, this.toastSub])
  }

  private buildModals(): void {
    this.dim = this.add.rectangle(W / 2, 422, W, 844, 0x140e0a, 0.72).setDepth(400).setVisible(false)
    this.offlineView = this.modalCard(400)
    this.settingsView = this.modalCard(400)
    this.confirmView = this.modalCard(400)

    this.offlineView.add(this.text(W / 2, 268, 'WELCOME BACK', 11, '#6a3a12', 0.5, 0, 'none'))
    this.offSub = this.text(W / 2, 300, '', 8, '#8a5a32', 0.5, 0, 'none')
    this.offlineView.add(this.offSub)
    this.offlineView.add(this.text(W / 2, 336, 'YOUR CREW EARNED', 8, '#6a3a12', 0.5, 0, 'none'))
    this.offHero = this.text(W / 2, 390, '$0', 18, '#e08a12', 0.5, 0.5, 'none')
    this.offlineView.add(this.offHero)
    this.offFoot = this.text(W / 2, 440, '', 8, '#6a3a12', 0.5, 0, 'none')
    this.offlineView.add(this.offFoot)
    this.offCap = this.text(W / 2, 464, '', 8, '#a44a2a', 0.5, 0, 'none')
    this.offlineView.add(this.offCap)
    this.offlineView.add(this.buttonGraphic(this.collectRect, 0x3cba4c, 0x248a30))
    this.offlineView.add(this.text(W / 2, this.collectRect.y + 26, 'COLLECT', 12, '#fffaf0', 0.5, 0.5))

    this.settingsView.add(this.text(W / 2, 280, 'SETTINGS', 12, '#6a3a12', 0.5, 0, 'none'))
    this.dugLine = this.text(W / 2, 340, '', 8, '#6a3a12', 0.5, 0, 'none')
    this.earnedLine = this.text(W / 2, 368, '', 8, '#6a3a12', 0.5, 0, 'none')
    this.settingsView.add([this.dugLine, this.earnedLine])
    this.settingsView.add(this.buttonGraphic(this.resetRect, 0xd4543c, 0xa33a28))
    this.settingsView.add(this.text(W / 2, this.resetRect.y + 24, 'RESET PROGRESS', 8, '#fffaf0', 0.5, 0.5))
    this.settingsView.add(this.buttonGraphic(this.closeRect, 0xc4a06a, 0x8a7048))
    this.settingsView.add(this.text(W / 2, this.closeRect.y + 22, 'CLOSE', 10, '#3a2410', 0.5, 0.5, 'none'))

    this.confirmView.add(this.text(W / 2, 300, 'WIPE THIS MINE?', 11, '#6a3a12', 0.5, 0, 'none'))
    this.confirmView.add(this.text(W / 2, 350, 'CASH, CREW, AND DEPTH', 8, '#8a5a32', 0.5, 0, 'none'))
    this.confirmView.add(this.buttonGraphic(this.yesRect, 0xd4543c, 0xa33a28))
    this.confirmView.add(this.text(W / 2, this.yesRect.y + 24, 'YES, RESET', 10, '#fffaf0', 0.5, 0.5))
    this.confirmView.add(this.buttonGraphic(this.noRect, 0x3cba4c, 0x248a30))
    this.confirmView.add(this.text(W / 2, this.noRect.y + 22, 'NO', 10, '#fffaf0', 0.5, 0.5))

    this.offlineView.setVisible(false)
    this.settingsView.setVisible(false)
    this.confirmView.setVisible(false)
  }

  private modalCard(depth: number): Phaser.GameObjects.Container {
    const root = this.add.container(0, 0).setDepth(depth + 1).setVisible(false)
    const g = this.add.graphics()
    g.fillStyle(0x8a6840, 1)
    g.fillRoundedRect(24, 236, 342, 344, 16)
    g.fillStyle(0xf6e2c0, 1)
    g.fillRoundedRect(28, 240, 334, 332, 14)
    root.add(g)
    return root
  }

  private buttonGraphic(r: Rect, fill: number, edge: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics()
    g.fillStyle(edge, 1)
    g.fillRoundedRect(r.x, r.y + 3, r.w, r.h, 10)
    g.fillStyle(fill, 1)
    g.fillRoundedRect(r.x, r.y, r.w, r.h - 2, 10)
    return g
  }

  private text(
    x: number,
    y: number,
    str: string,
    size: number,
    color: string,
    ox = 0,
    oy = 0,
    stroke = '#1a120c',
  ): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, str, {
      fontFamily: 'Pix, monospace',
      fontSize: `${size}px`,
      color,
      stroke: stroke === 'none' ? undefined : stroke,
      strokeThickness: stroke === 'none' ? 0 : size >= 14 ? 4 : 2,
      padding: { x: 1, y: 2 },
    })
    t.setOrigin(ox, oy)
    t.setResolution(1)
    return t
  }

  private rebuildWorld(): void {
    this.blocksLayer.removeAll(true)
    this.actorLayer.removeAll(true)
    this.blockViews.clear()
    this.miners = []
    this.lamps = []
    this.car = null
    this.gatePrice = null
    this.gateBtn = null
    this.elevBusy = false
    drawBackdrop(this.bg, this.state)
    for (const floor of this.state.floors) {
      floor.blocks.forEach((block, i) => this.spawnBlock(floor, i, block))
      if (zoneStart(floor, this.state)) this.addZoneLabel(floor)
      if (floor.zone === 2) this.addLamp(floor.index)
      if (floor.zone === 3) this.addCrystal(floor.index)
    }
    const gate = gateInfo(this.state)
    if (gate) this.drawGate(gate)
    this.ensureActors()
  }

  private spawnBlock(floor: Floor, index: number, block: Block): void {
    const root = this.add.container(blockX(index) + BLOCK / 2, blockY(floor.index) + BLOCK / 2)
    const img = this.add.image(0, 0, `block-${block.kind}`)
    const crack = this.add.image(0, 0, 'crack1').setVisible(false)
    const flash = this.add.image(0, 0, 'flash').setVisible(false).setAlpha(0)
    root.add([img, crack, flash])
    let sparkle: Phaser.GameObjects.Image | null = null
    let bubble: Phaser.GameObjects.Container | null = null
    const shiny = block.kind === 'gold' || block.kind === 'gem' || block.kind === 'chest' || block.kind === 'rail' || block.kind === 'geode'
    if (shiny && block.hp > 0) {
      sparkle = this.add.image(block.kind === 'chest' ? 18 : 16, -18, 'sparkle')
      root.add(sparkle)
    }
    const tutorial = floor.index === 0 && index === 0 && block.hp === block.maxHp && this.state.totalDug === 0
    if (block.hp > 0 && (block.kind === 'chest' || isEventBlock(block.kind) || tutorial)) {
      bubble = this.speechBubble('TAP!')
      bubble.setPosition(0, -BLOCK / 2 - 16)
      root.add(bubble)
    }
    this.blocksLayer.add(root)
    const view: BlockView = { root, img, crack, flash, sparkle, bubble, floor: floor.index, index }
    this.blockViews.set(`${floor.index}:${index}`, view)
    this.paintBlock(view, block)
  }

  private speechBubble(msg: string): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    const w = 52
    const h = 18
    g.fillStyle(0x1a120c, 1)
    g.fillRoundedRect(-w / 2, -h / 2 + 1, w, h, 4)
    g.fillStyle(0xfff6dc, 1)
    g.fillRoundedRect(-w / 2, -h / 2, w, h - 1, 4)
    g.fillTriangle(-4, h / 2 - 2, 4, h / 2 - 2, 0, h / 2 + 5)
    const t = this.text(0, -1, msg, 8, '#3a2410', 0.5, 0.5, 'none')
    c.add([g, t])
    return c
  }

  private paintBlock(view: BlockView, block: Block): void {
    if (block.hp <= 0) {
      view.root.setVisible(false)
      return
    }
    view.root.setVisible(true)
    view.img.setTexture(`block-${block.kind}`)
    const ratio = block.hp / block.maxHp
    if (ratio <= 0.34) {
      view.crack.setTexture('crack2')
      view.crack.setVisible(true)
    } else if (ratio <= 0.67) {
      view.crack.setTexture('crack1')
      view.crack.setVisible(true)
    } else {
      view.crack.setVisible(false)
    }
    if (view.bubble && block.kind !== 'chest' && block.hp < block.maxHp) view.bubble.setVisible(false)
  }

  private addZoneLabel(floor: Floor): void {
    const y = floorTop(floor.index) - 20
    const title = floor.zone === 2 ? 'THE GOLD CAVES' : 'THE GEM LAYER'
    const g = this.add.graphics()
    g.fillStyle(floor.zone === 2 ? 0x8a4e08 : 0x4c2078, 1)
    g.fillRoundedRect(86, y - 10, 218, 20, 4)
    this.actorLayer.add(g)
    this.actorLayer.add(this.text(W / 2, y, title, 8, '#fff6d0', 0.5, 0.5))
  }

  private addLamp(index: number): void {
    const lamp = this.add.image(MARGIN + 14, floorTop(index) + 18, 'lantern').setOrigin(0.5, 0)
    this.actorLayer.add(lamp)
    this.lamps.push(lamp)
  }

  private addCrystal(index: number): void {
    const mark = this.add.image(MARGIN + 16, floorTop(index) + 16, 'crystal-mark').setOrigin(0.5, 0)
    this.actorLayer.add(mark)
    this.lamps.push(mark)
  }

  private drawGate(gate: ReturnType<typeof gateInfo>): void {
    if (!gate) return
    const y = floorTop(this.state.floors.length)
    const g = this.add.graphics()
    const fill = gate.zone === 2 ? 0xe2a033 : 0x8a44c8
    const edge = gate.zone === 2 ? 0x8a5a12 : 0x4c2078
    g.fillStyle(edge, 1)
    g.fillRoundedRect(16, y + 8, 358, 112, 12)
    g.fillStyle(fill, 1)
    g.fillRoundedRect(20, y + 12, 350, 84, 10)
    const btn: Rect = { x: 46, y: y + 64, w: 298, h: 42 }
    g.fillStyle(0x1a120c, 1)
    g.fillRoundedRect(btn.x, btn.y + 3, btn.w, btn.h, 8)
    g.fillStyle(0xffe07a, 1)
    g.fillRoundedRect(btn.x, btn.y, btn.w, btn.h - 2, 8)
    this.actorLayer.add(g)
    this.actorLayer.add(this.text(W / 2, y + 22, gate.title, 11, '#fffaf0', 0.5, 0))
    this.actorLayer.add(this.text(W / 2, y + 42, gate.blurb, 8, '#fff3cc', 0.5, 0))
    const affordable = this.state.cash >= gate.cost
    const label = affordable ? `UNLOCK  ${formatMoney(gate.cost)}` : `NEED  ${formatMoney(gate.cost - this.state.cash)}`
    this.gatePrice = this.text(W / 2, btn.y + 14, label, 10, '#3a2410', 0.5, 0, 'none')
    this.actorLayer.add(this.gatePrice)
    this.gateBtn = btn
  }

  private ensureActors(): void {
    while (this.miners.length < this.state.miners) this.miners.push(this.makeMiner(this.miners.length))
    while (this.miners.length > this.state.miners) this.miners.pop()?.root.destroy()
    if (this.state.elevator > 0 && !this.car) {
      this.car = this.add.image(0, 0, 'car').setOrigin(0.5, 0.5)
      this.actorLayer.add(this.car)
    }
    if (this.state.elevator <= 0 && this.car) {
      this.car.destroy()
      this.car = null
    }
  }

  private makeMiner(i: number): MinerSprite {
    const root = this.add.container(0, 0)
    const body = this.add.image(0, 0, 'miner-body').setOrigin(0.5, 1)
    const lamp = this.add.image(10, -30, 'lamp').setOrigin(0.5, 0.5)
    const colors = [0xfff2a8, 0xffc46a, 0xb8ff9a, 0x9ad0ff]
    lamp.setTint(colors[i % colors.length])
    const pick = this.add.image(6, -18, 'miner-pick').setOrigin(0.12, 0.5)
    pick.rotation = -0.6
    root.add([body, lamp, pick])
    this.actorLayer.add(root)
    return { root, pick, swinging: false }
  }

  private refreshUi(): void {
    this.hudCash.setText(formatMoney(this.state.cash))
    this.hudDepth.setText(formatDepth(shownDepth(this.state)))
    this.goalLabel.setText(goalText(this.state))

    this.paintUpgrade('pick', `PICKAXE LV ${this.state.pickaxe}`, pickLock(this.state.pickaxe, this.state.zone), priceOfPick(this.state))
    const minerTitle = this.state.miners === 0 ? 'HIRE MINER' : `MINERS X${this.state.miners}`
    this.paintUpgrade('miner', minerTitle, minerLock(this.state.miners, this.state.zone), priceOfMiner(this.state))
    const speedTitle = this.state.minerSpeed === 0 ? 'SPEED' : `SPEED LV ${this.state.minerSpeed}`
    this.paintUpgrade(
      'speed',
      speedTitle,
      speedLock(this.state.minerSpeed, this.state.miners, this.state.zone),
      speedSticker(this.state.minerSpeed),
    )
    const elevTitle = this.state.elevator === 0 ? 'ELEVATOR' : `ELEVATOR LV ${this.state.elevator}`
    this.paintUpgrade('elev', elevTitle, elevLock(this.state.elevator, this.state.zone), priceOfElev(this.state))

    const cap = bagCapacity(this.state.bagLevel)
    const full = this.state.bag.length >= cap
    const bagLockState = bagLock(this.state.bagLevel, this.state.zone)
    const bagCost = nextBagCost(this.state.bagLevel, this.state.zone)
    this.paintPlate(this.rows.bag, 'bag', bagLockState === 'buy' && (bagCost ?? Infinity) <= this.state.cash)
    this.rows.bag.title.setText(full ? 'FULL' : `${this.state.bag.length}/${cap}`)
    const bagLabel = bagLockState === 'max' ? 'MAX' : bagLockState === 'later' ? 'LATER' : `+${formatMoney(bagCost ?? 0)}`
    this.rows.bag.price.setText(bagLabel)
    if (this.gatePrice) {
      const gate = gateInfo(this.state)
      if (gate) {
        const affordable = this.state.cash >= gate.cost
        this.gatePrice.setText(
          affordable ? `UNLOCK  ${formatMoney(gate.cost)}` : `NEED  ${formatMoney(gate.cost - this.state.cash)}`,
        )
      }
    }

    const sendHot = this.state.bag.length > 0
    this.paintPlate(this.rows.send, 'send', sendHot, full ? 0xffb42a : undefined)
    this.rows.send.title.setText('SEND UP')
    this.rows.send.price.setText(this.state.bag.length ? formatMoney(bagValue(this.state)) : '')
    this.sellHint.setVisible(this.state.totalEarned === 0 && this.state.bag.length >= 4 && !this.modal)

    if (this.gatePrice) {
      const gate = gateInfo(this.state)
      if (gate) {
        const label =
          this.state.cash >= gate.cost
            ? `UNLOCK  ${formatMoney(gate.cost)}`
            : `NEED  ${formatMoney(gate.cost - this.state.cash)}`
        this.gatePrice.setText(label)
      }
    }
    this.ensureActors()
  }

  private paintUpgrade(id: RowId, title: string, lock: 'buy' | 'later' | 'max' | 'need', cost: number | null): void {
    const hot = lock === 'buy' && cost != null && this.state.cash >= cost
    this.paintPlate(this.rows[id], id, hot)
    this.rows[id].title.setText(title)
    this.rows[id].price.setText(lock === 'max' ? 'MAX' : lock === 'later' ? 'LATER' : formatMoney(cost ?? 0))
  }

  private paintPlate(row: Row, id: RowId, hot: boolean, force?: number): void {
    const theme = THEME[id]
    const fill = force ?? (hot || id === 'send' || id === 'bag' ? theme.on : theme.off)
    const edge = hot || id === 'send' || id === 'bag' ? theme.edge : theme.edgeOff
    const dim = !hot && id !== 'send' && id !== 'bag'
    row.bg.clear()
    row.bg.fillStyle(dim ? theme.edgeOff : edge, 1)
    row.bg.fillRoundedRect(0, 3, row.w, row.h, 10)
    row.bg.fillStyle(dim ? theme.off : fill, 1)
    row.bg.fillRoundedRect(0, 0, row.w, row.h - 2, 10)
    row.hot = hot
    row.title.setAlpha(1)
    row.price.setAlpha(1)
  }

  private tickCrew(dt: number): void {
    while (this.minerAcc.length < this.state.miners) this.minerAcc.push(this.minerAcc.length * 180)
    this.minerAcc.length = this.state.miners
    for (let m = 0; m < this.state.miners; m++) {
      this.minerAcc[m] += dt
      const swing = minerSwingMs(this.state.minerSpeed)
      if (this.minerAcc[m] < swing) continue
      this.minerAcc[m] -= swing
      const tgt = assignMiners(this.state)[m]
      if (!tgt) continue
      this.applySwing(tgt.floor, tgt.block, 'miner')
      const sprite = this.miners[m]
      if (sprite) this.swingPick(sprite)
    }
    const every = elevInterval(this.state.elevator)
    if (every > 0) {
      this.elevAcc += dt
      if (this.elevAcc >= every) {
        this.elevAcc = 0
        if (this.state.bag.length > 0) this.onSend('elev')
      }
    }
  }

  private applySwing(floor: number, block: number, who: 'player' | 'miner'): void {
    const damage = who === 'miner' ? minerDamage(this.state.pickaxe) : undefined
    const res = swingAt(this.state, floor, block, damage)
    const pos = this.blockLocal(floor, block)
    if (res.result === 'idle') return
    if (res.result === 'bagfull') {
      if (who === 'player') {
        this.juice.floater(pos.x, pos.y - 10, 'BAG FULL', '#ffb4b4', false)
        this.cameras.main.shake(80, 0.003)
        buzz(10)
      }
      this.dirty = true
      this.refreshUi()
      return
    }
    const kind = res.kind ?? 'dirt'
    const view = this.blockViews.get(`${floor}:${block}`)
    if (res.result === 'hit') {
      if (view) this.punch(view, false)
      this.juice.burst(pos.x, pos.y, KIND_TINT[kind], who === 'player' ? 8 : 4, 150)
      if (who === 'player') buzz(6)
      if (view) {
        const live = this.blockAt(floor, block)
        if (live) this.paintBlock(view, live)
      }
    } else {
      const big = kind === 'chest' || (res.value ?? 0) >= 50
      if (view) this.punch(view, true)
      this.juice.burst(pos.x, pos.y, KIND_TINT[kind], big ? 20 : 14, big ? 280 : 210)
      this.juice.floater(pos.x, pos.y - 16, `+${formatMoney(res.value ?? 0)}`, big ? '#ffe566' : '#fff6d0', big)
      if (kind === 'chest' || who === 'player') {
        this.cameras.main.shake(kind === 'chest' ? 220 : 150, kind === 'chest' ? 0.02 : 0.012)
      }
      if (who === 'player') buzz(kind === 'chest' ? 18 : 11)
    }
    if (res.opened || res.refilled || res.gated) {
      this.rebuildWorld()
      if (res.opened) this.sprinkle(this.state.floors[this.state.floors.length - 1])
      this.maybeFollow(who === 'player')
      if (res.zoneEntered === 2) this.showToast('THE GOLD CAVES', 'GOLD PAYS BIG')
      if (res.zoneEntered === 3) this.showToast('THE GEM LAYER', 'DIG THE BRIGHT ONES')
      this.commit()
    } else {
      this.dirty = true
    }
    this.refreshUi()
  }

  private punch(view: BlockView, broke: boolean): void {
    this.tweens.killTweensOf(view.root)
    this.tweens.killTweensOf(view.flash)
    view.root.setScale(1)
    view.root.setAlpha(1)
    view.flash.setVisible(true).setAlpha(0.7)
    this.tweens.add({
      targets: view.flash,
      alpha: 0,
      duration: 90,
      onComplete: () => view.flash.setVisible(false),
    })
    if (broke) {
      this.tweens.add({
        targets: view.root,
        scale: 1.18,
        alpha: 0,
        duration: 120,
        onComplete: () => view.root.setVisible(false),
      })
      return
    }
    this.tweens.add({ targets: view.root, scale: 0.9, duration: 45, yoyo: true, ease: 'Quad.easeOut' })
  }

  private onSend(who: 'player' | 'elev'): void {
    if (this.state.bag.length === 0) {
      if (who === 'player') {
        this.juice.floater(SEND_BTN.x + SEND_BTN.w / 2, SEND_BTN.y - 8, 'EMPTY', '#ffd0d0', false, true)
        this.nudge('send')
      }
      return
    }
    const colors = this.state.bag.slice(-5).map((item) => KIND_TINT[item.kind])
    const amount = sellBag(this.state)
    this.juice.floater(110, 86, `+${formatMoney(amount)}`, '#ffe566', true, true)
    colors.forEach((color, i) => {
      this.juice.fly(SEND_BTN.x + 30 + i * 8, SEND_BTN.y + 20, 100, 28, color, 1)
    })
    this.bounceCart()
    this.rideElevator()
    this.popText(this.hudCash)
    this.refreshUi()
    this.commit()
  }

  private onBuy(id: 'pick' | 'miner' | 'speed' | 'elev' | 'bag'): void {
    const lock =
      id === 'pick'
        ? pickLock(this.state.pickaxe, this.state.zone)
        : id === 'miner'
          ? minerLock(this.state.miners, this.state.zone)
          : id === 'speed'
            ? speedLock(this.state.minerSpeed, this.state.miners, this.state.zone)
            : id === 'elev'
              ? elevLock(this.state.elevator, this.state.zone)
              : bagLock(this.state.bagLevel, this.state.zone)
    const cost =
      id === 'pick'
        ? nextPickCost(this.state.pickaxe, this.state.zone)
        : id === 'miner'
          ? nextMinerCost(this.state.miners, this.state.zone)
          : id === 'speed'
            ? speedSticker(this.state.minerSpeed)
            : id === 'elev'
              ? nextElevCost(this.state.elevator, this.state.zone)
              : nextBagCost(this.state.bagLevel, this.state.zone)
    if (lock === 'need') {
      this.juice.floater(this.rowCenter(id).x, this.rowCenter(id).y - 16, 'HIRE A MINER', '#ffd0a8', false, true)
      this.nudge(id)
      return
    }
    if (lock === 'later') {
      this.juice.floater(this.rowCenter(id).x, this.rowCenter(id).y - 16, laterHint(this.state.zone), '#ffd0a8', false, true)
      this.nudge(id)
      return
    }
    if (lock === 'max') {
      this.juice.floater(this.rowCenter(id).x, this.rowCenter(id).y - 16, 'MAXED', '#fff6d0', false, true)
      return
    }
    const ok =
      id === 'pick'
        ? tryBuyPick(this.state)
        : id === 'miner'
          ? tryBuyMiner(this.state)
          : id === 'speed'
            ? tryBuySpeed(this.state)
            : id === 'elev'
              ? tryBuyElevator(this.state)
              : tryBuyBag(this.state)
    if (!ok) {
      this.juice.floater(
        this.rowCenter(id).x,
        this.rowCenter(id).y - 18,
        `NEED ${formatMoney((cost ?? 0) - this.state.cash)}`,
        '#ffb4b4',
        false,
        true,
      )
      this.nudge(id)
      return
    }
    const msg =
      id === 'pick' ? 'POWER UP' : id === 'miner' ? 'MINER HIRED' : id === 'speed' ? 'FASTER CREW' : id === 'elev' ? 'ELEVATOR' : 'BAG UP'
    const at = this.rowCenter(id)
    this.juice.floater(at.x, at.y - 20, msg, '#fff6d0', true, true)
    this.popText(this.hudCash)
    this.refreshUi()
    this.commit()
  }

  private onGate(): void {
    const before = gateInfo(this.state)
    const result = tryUnlock(this.state)
    if (result === 'no' || !before) return
    if (result === 'poor') {
      this.juice.floater(W / 2, HUD_H + 120, 'KEEP DIGGING', '#fff6d0', true, true)
      if (grindSeam(this.state)) {
        this.rebuildWorld()
        this.maybeFollow(true)
        this.refreshUi()
        this.dirty = true
      }
      return
    }
    this.rebuildWorld()
    this.maybeFollow(true)
    this.refreshUi()
    this.popText(this.hudCash)
    if (before.zone === 2) this.showToast('THE GOLD CAVES', 'GOLD PAYS BIG')
    if (before.zone === 3) this.showToast('THE GEM LAYER', 'DIG THE BRIGHT ONES')
    this.commit()
  }

  private onShop(): void {
    const hot = (['pick', 'miner', 'speed', 'elev', 'bag'] as const).find((id) => this.rows[id].hot)
    if (hot) {
      this.juice.floater(W / 2, GOAL_Y - 28, 'TAP A GLOWING ONE', '#fff6d0', false, true)
      this.nudge(hot)
      return
    }
    this.juice.floater(W / 2, HUD_H + 90, 'KEEP DIGGING', '#fff6d0', false, true)
  }

  private showToast(title: string, sub: string): void {
    this.toastTitle.setText(title)
    this.toastSub.setText(sub)
    this.toast.setVisible(true).setAlpha(1)
    this.toastUntil = this.now + 2400
  }

  private openOffline(report: OfflineReport): void {
    const copy = offlineCopy(report)
    this.offSub.setText(copy.sub)
    this.offHero.setText(copy.hero)
    this.offFoot.setText(copy.foot)
    this.offCap.setText(copy.cap)
    this.modal = 'offline'
    this.dim.setVisible(true)
    this.settingsView.setVisible(false)
    this.confirmView.setVisible(false)
    this.offlineView.setVisible(true)
    this.sellHint.setVisible(false)
  }

  private openSettings(): void {
    this.dugLine.setText(`DUG ${this.state.totalDug}`)
    this.earnedLine.setText(`EARNED ${formatMoney(this.state.totalEarned)}`)
    this.modal = 'settings'
    this.dim.setVisible(true)
    this.offlineView.setVisible(false)
    this.confirmView.setVisible(false)
    this.settingsView.setVisible(true)
  }

  private closeModal(): void {
    this.modal = null
    this.dim.setVisible(false)
    this.offlineView.setVisible(false)
    this.settingsView.setVisible(false)
    this.confirmView.setVisible(false)
    this.refreshUi()
  }

  private handleModal(x: number, y: number): void {
    if (this.modal === 'offline') {
      if (contains(this.collectRect, x, y)) this.closeModal()
      return
    }
    if (this.modal === 'settings') {
      if (contains(this.resetRect, x, y)) {
        this.modal = 'confirm'
        this.settingsView.setVisible(false)
        this.confirmView.setVisible(true)
        return
      }
      if (contains(this.closeRect, x, y) || !contains({ x: 24, y: 236, w: 342, h: 344 }, x, y)) this.closeModal()
      return
    }
    if (this.modal === 'confirm') {
      if (contains(this.yesRect, x, y)) {
        this.wipe()
        return
      }
      if (contains(this.noRect, x, y)) this.openSettings()
    }
  }

  private wipe(): void {
    this.wiping = true
    this.teardown()
    resetSave()
    this.scene.restart()
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (this.pointerId != null && p.id !== this.pointerId) return
    this.pointerId = p.id
    if (this.modal) return
    const ui = this.hitUi(p.x, p.y)
    if (ui) {
      this.downUi = ui
      this.press(ui, true)
      return
    }
    this.dragging = true
    this.moved = false
    this.startY = p.y
    this.startScroll = this.scroll
    this.downUi = null
    const hit = this.hitBlock(p.x, p.y)
    if (hit) {
      const view = this.blockViews.get(`${hit.floor}:${hit.block}`)
      if (view) view.root.setScale(0.94)
      this.pressedKey = `${hit.floor}:${hit.block}`
    }
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (this.pointerId != null && p.id !== this.pointerId) return
    if (!this.dragging) return
    const dy = p.y - this.startY
    if (Math.abs(dy) > 12) {
      this.moved = true
      this.releasePressed()
      this.lastDrag = this.now
    }
    if (this.moved) {
      this.scroll = clamp(this.startScroll - dy, 0, this.maxScroll())
      this.scrollGoal = this.scroll
    }
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (this.pointerId != null && p.id !== this.pointerId) return
    this.pointerId = null
    if (this.modal) {
      this.handleModal(p.x, p.y)
      return
    }
    if (this.downUi) {
      const id = this.downUi
      this.press(id, false)
      this.downUi = null
      if (this.hitUi(p.x, p.y) === id) this.activate(id)
      return
    }
    const moved = this.moved
    this.dragging = false
    this.releasePressed()
    if (moved) return
    if (this.hitShop(p.x, p.y)) {
      this.onShop()
      return
    }
    if (this.hitGate(p.x, p.y)) {
      this.onGate()
      return
    }
    const hit = this.hitBlock(p.x, p.y)
    if (!hit) return
    const block = this.blockAt(hit.floor, hit.block)
    if (block && isEventBlock(block.kind)) {
      const key = block.kind === 'boulder' ? 'strike' : block.kind === 'rail' ? 'cart' : 'match'
      this.beginMini(key, hit.floor, hit.block, block.kind === 'geode' && this.debugPrime)
      this.debugPrime = false
      return
    }
    this.applySwing(hit.floor, hit.block, 'player')
  }

  private activate(id: string): void {
    if (id === 'gear') this.openSettings()
    else if (id === 'send') this.onSend('player')
    else if (id === 'pick' || id === 'miner' || id === 'speed' || id === 'elev' || id === 'bag') this.onBuy(id)
  }

  private hitUi(x: number, y: number): string | null {
    if (contains(GEAR, x, y)) return 'gear'
    const order = ['send', 'bag', 'elev', 'speed', 'miner', 'pick']
    for (const id of order) {
      if (contains(this.hits[id], x, y)) return id
    }
    return null
  }

  private press(id: string, down: boolean): void {
    const row = this.rows[id as RowId]
    if (!row) return
    row.root.y = row.baseY + (down ? 3 : 0)
  }

  private nudge(id: RowId): void {
    const row = this.rows[id]
    this.tweens.killTweensOf(row.root)
    this.tweens.add({
      targets: row.root,
      x: row.baseX + 5,
      duration: 36,
      yoyo: true,
      repeat: 2,
      onComplete: () => row.root.setX(row.baseX),
    })
  }

  private releasePressed(): void {
    if (!this.pressedKey) return
    const view = this.blockViews.get(this.pressedKey)
    if (view && view.root.visible) view.root.setScale(1)
    this.pressedKey = null
  }

  private hitBlock(x: number, y: number): { floor: number; block: number } | null {
    if (!inPlayfield(y)) return null
    for (let f = this.state.floors.length - 1; f >= 0; f--) {
      const floor = this.state.floors[f]
      for (let i = floor.blocks.length - 1; i >= 0; i--) {
        if (floor.blocks[i].hp <= 0) continue
        if (contains(this.blockRect(floor.index, i), x, y)) return { floor: floor.index, block: i }
      }
    }
    return null
  }

  private hitShop(x: number, y: number): boolean {
    return inPlayfield(y) && contains(this.worldRect(SHOP), x, y)
  }

  private hitGate(x: number, y: number): boolean {
    return inPlayfield(y) && contains(this.gateScreen(), x, y)
  }

  private worldRect(r: Rect): Rect {
    return { x: r.x, y: HUD_H - this.scroll + r.y, w: r.w, h: r.h }
  }

  private gateScreen(): Rect | null {
    if (!this.gateBtn) return null
    return this.worldRect(this.gateBtn)
  }

  private blockRect(floor: number, i: number): Rect {
    return { x: blockX(i), y: HUD_H - this.scroll + blockY(floor), w: BLOCK, h: BLOCK }
  }

  private blockLocal(floor: number, i: number): { x: number; y: number } {
    return { x: blockX(i) + BLOCK / 2, y: blockY(floor) + BLOCK / 2 }
  }

  private blockAt(floor: number, i: number): Block | null {
    const found = this.state.floors.find((f) => f.index === floor)
    return found?.blocks[i] ?? null
  }

  private rowCenter(id: RowId): { x: number; y: number } {
    const r = this.hits[id]
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 }
  }

  private placeCrew(): void {
    const targets = assignMiners(this.state)
    const last = this.state.floors[this.state.floors.length - 1]
    targets.forEach((tgt, i) => {
      const miner = this.miners[i]
      if (!miner) return
      const floor = tgt ? tgt.floor : last.index
      const x = tgt ? blockX(tgt.block) + 16 : MARGIN + 18 + (i % 2) * 10
      const y = floorTop(floor) + FLOOR_H - 2 + Math.sin(this.now / 280 + i) * 1.2
      miner.root.setPosition(x, y)
      if (!miner.swinging) miner.pick.rotation = -0.55 + Math.sin(this.now / 260 + i) * 0.12
    })
    if (this.car && !this.elevBusy) {
      this.car.setPosition(MARGIN + SHAFT_W / 2, this.carRestY())
    }
  }

  private swingPick(miner: MinerSprite): void {
    if (miner.swinging) return
    miner.swinging = true
    const duration = Math.max(36, Math.round((minerSwingMs(this.state.minerSpeed) / 1200) * 80))
    this.tweens.add({
      targets: miner.pick,
      rotation: 0.75,
      duration,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        miner.pick.rotation = -0.55
        miner.swinging = false
      },
    })
  }

  private carRestY(): number {
    const last = this.state.floors[this.state.floors.length - 1]
    return floorTop(last.index) + FLOOR_H - 24
  }

  private rideElevator(): void {
    if (!this.car) return
    const rest = this.carRestY()
    this.elevBusy = true
    this.tweens.killTweensOf(this.car)
    this.car.y = rest
    this.tweens.add({
      targets: this.car,
      y: 128,
      duration: 240,
      yoyo: true,
      ease: 'Quad.easeInOut',
      onComplete: () => {
        this.elevBusy = false
      },
    })
  }

  private bounceCart(): void {
    this.tweens.killTweensOf(this.cart)
    this.cart.setScale(1)
    this.tweens.add({ targets: this.cart, scaleY: 1.08, duration: 80, yoyo: true })
  }

  private popText(t: Phaser.GameObjects.Text): void {
    this.tweens.killTweensOf(t)
    t.setScale(1.12)
    this.tweens.add({ targets: t, scale: 1, duration: 160 })
  }

  private maybeFollow(force: boolean): void {
    if (!force && this.now - this.lastDrag < 1500) return
    const gate = gateInfo(this.state)
    let idx = this.state.floors[this.state.floors.length - 1].index
    if (!gate) {
      for (let i = this.state.floors.length - 1; i >= 0; i--) {
        if (this.state.floors[i].blocks.some((b) => b.hp > 0)) {
          idx = this.state.floors[i].index
          break
        }
      }
    }
    const showingGate = Boolean(gate)
    const worldY = showingGate ? floorTop(this.state.floors.length) : floorTop(idx)
    const rowH = showingGate ? GATE_H : FLOOR_H
    const goal = worldY - (VIEW_H - rowH - 12)
    this.scrollGoal = clamp(goal, 0, this.maxScroll())
  }

  private maxScroll(): number {
    const gate = gateInfo(this.state) ? GATE_H : 0
    const content = SURFACE_H + this.state.floors.length * FLOOR_H + gate + 24
    return Math.max(0, content - VIEW_H)
  }

  private tickScroll(dt: number): void {
    if (!this.dragging) {
      const diff = this.scrollGoal - this.scroll
      if (Math.abs(diff) < 0.4) this.scroll = this.scrollGoal
      else this.scroll += diff * Math.min(1, dt / 140)
    }
    this.world.setY(HUD_H - Math.round(this.scroll))
  }

  private tickDecor(dt: number): void {
    const pulse = 0.28 + Math.abs(Math.sin(this.now / 200)) * 0.6
    for (const row of Object.values(this.rows)) row.glow.setAlpha(row.hot ? pulse : 0)
    for (const cloud of this.clouds) {
      cloud.x += dt * 0.01
      if (cloud.x > W + 20) cloud.x = -90
    }
    for (const view of this.blockViews.values()) {
      if (view.bubble && view.root.visible) {
        view.bubble.y = -BLOCK / 2 - 16 + Math.sin(this.now / 170 + view.index) * 3
      }
      if (view.sparkle && view.root.visible) {
        view.sparkle.setAlpha(0.3 + Math.abs(Math.sin(this.now / 180 + view.index * 2)) * 0.7)
      }
    }
    for (const lamp of this.lamps) {
      lamp.setAlpha(0.72 + Math.abs(Math.sin(this.now / 160 + lamp.y)) * 0.28)
    }
    if (this.sellHint.visible) {
      this.sellHint.y = SEND_BTN.y - 6 + Math.sin(this.now / 150) * 3
    }
  }

  private tickEvents(step: number): void {
    this.state.digMs += step
    this.digSave += step
    if (this.digSave > 8000) {
      this.digSave = 0
      saveGame(this.state)
    }
    if (this.state.digMs < this.nextBoulder) return
    this.nextBoulder = this.state.digMs + 120_000 + Math.random() * 60_000
    this.spawnBoulder()
  }

  private spawnBoulder(): void {
    if (this.alive(this.state.zone, 'boulder') >= 1) return
    const floors = [...this.state.floors].reverse()
    for (const floor of floors) {
      const open = floor.blocks
        .map((block, index) => ({ block, index }))
        .filter((cell) => cell.block.hp > 0 && !isEventBlock(cell.block.kind))
      if (open.length < 2) continue
      const pick = open[Math.floor(Math.random() * open.length)]
      this.makeEvent(floor, pick.index, 'boulder')
      return
    }
  }

  private sprinkle(floor: Floor): void {
    if (floor.index < 4) return
    this.maybeRare(floor, 'rail', 0.08)
    if (floor.index >= 6) this.maybeRare(floor, 'geode', 0.08)
  }

  private maybeRare(floor: Floor, kind: 'rail' | 'geode', chance: number): void {
    if (Math.random() > chance) return
    if (this.alive(floor.zone, kind) >= 3) return
    const open = floor.blocks
      .map((block, index) => ({ block, index }))
      .filter((cell) => cell.block.hp > 0 && !isEventBlock(cell.block.kind))
    if (open.length < 2) return
    const pick = open[Math.floor(Math.random() * open.length)]
    this.makeEvent(floor, pick.index, kind)
  }

  private alive(zone: number, kind: BlockKind): number {
    let n = 0
    for (const floor of this.state.floors) {
      if (floor.zone !== zone) continue
      for (const block of floor.blocks) if (block.hp > 0 && block.kind === kind) n += 1
    }
    return n
  }

  private makeEvent(floor: Floor, index: number, kind: BlockKind): void {
    const block = floor.blocks[index]
    block.kind = kind
    block.hp = 1
    block.maxHp = 1
    block.value = 0
    this.retile(floor.index, index)
  }

  private retile(floorIndex: number, index: number): void {
    const key = `${floorIndex}:${index}`
    this.blockViews.get(key)?.root.destroy()
    this.blockViews.delete(key)
    const floor = this.state.floors.find((entry) => entry.index === floorIndex)
    const block = floor?.blocks[index]
    if (floor && block) this.spawnBlock(floor, index, block)
  }

  private applyDebug(): void {
    if (typeof location === 'undefined') return
    const flag = new URLSearchParams(location.search).get('debug')
    const kind = flag === 'boulder' ? 'boulder' : flag === 'rail' ? 'rail' : flag === 'gem' || flag === 'geode' ? 'geode' : null
    if (!kind) return
    const floor = this.state.floors[0]
    if (!floor) return
    this.debugPrime = kind === 'geode'
    this.makeEvent(floor, Math.min(2, floor.blocks.length - 1), kind)
  }

  private beginMini(key: string, floor: number, index: number, primed: boolean): void {
    const block = this.blockAt(floor, index)
    if (!block || block.hp <= 0) return
    block.hp = 0
    this.blockViews.get(`${floor}:${index}`)?.root.setVisible(false)
    this.commit()
    this.paused = true
    this.input.enabled = false
    this.scene.pause()
    this.scene.launch(key, { zone: this.state.zone, primed })
    this.scene.get(key).events.once('done', (out: MiniOut) => {
      grantCash(this.state, out.cash)
      if (out.boost) this.state.boostUntil = Math.max(this.state.boostUntil, Date.now()) + 60_000
      this.commit()
      this.paused = false
      this.input.enabled = true
      this.scene.resume()
      this.refreshUi()
      this.juice.floater(W / 2, HUD_H + 90, `+${formatMoney(out.cash)}`, '#ffe566', true, true)
    })
  }

  private paintBoost(): void {
    const left = this.state.boostUntil - Date.now()
    const on = left > 0
    this.boostBadge.setVisible(on)
    if (on) this.boostBadge.setText(`2X ${Math.ceil(left / 1000)}s`)
  }

  private commit(): void {
    this.dirty = false
    this.saveAcc = 0
    saveGame(this.state)
  }
}

function paintPill(g: Phaser.GameObjects.Graphics, r: Rect, fill: number, edge: number): void {
  g.fillStyle(edge, 1)
  g.fillRoundedRect(r.x, r.y + 2, r.w, r.h, 18)
  g.fillStyle(fill, 1)
  g.fillRoundedRect(r.x, r.y, r.w, r.h - 2, 18)
}

function zoneStart(floor: Floor, state: GameState): boolean {
  if (floor.zone === 1) return false
  const prev = state.floors.find((f) => f.index === floor.index - 1)
  return !prev || prev.zone !== floor.zone
}

function priceOfPick(state: GameState): number | null {
  return nextPickCost(state.pickaxe, state.zone)
}

function priceOfMiner(state: GameState): number | null {
  return nextMinerCost(state.miners, state.zone)
}

function priceOfElev(state: GameState): number | null {
  return nextElevCost(state.elevator, state.zone)
}

function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n))
}

function buzz(ms: number): void {
  try {
    navigator.vibrate?.(ms)
  } catch {
    // Some browsers throw if vibration is blocked.
  }
}
