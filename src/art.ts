import Phaser from 'phaser'

function make(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return
  const tex = scene.textures.createCanvas(key, w, h)
  if (!tex) return
  const ctx = tex.getContext()
  ctx.imageSmoothingEnabled = false
  draw(ctx)
  tex.refresh()
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST)
}

function clipCorners(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.clearRect(0, 0, 2, 2)
  ctx.clearRect(s - 2, 0, 2, 2)
  ctx.clearRect(0, s - 2, 2, 2)
  ctx.clearRect(s - 2, s - 2, 2, 2)
}

function rock(
  ctx: CanvasRenderingContext2D,
  base: string,
  hi: string,
  lo: string,
  detail: (ctx: CanvasRenderingContext2D) => void,
): void {
  const s = 56
  ctx.fillStyle = '#1a120c'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = base
  ctx.fillRect(3, 3, 50, 50)
  ctx.fillStyle = hi
  ctx.fillRect(3, 3, 50, 8)
  ctx.fillStyle = lo
  ctx.fillRect(3, 44, 50, 9)
  ctx.fillRect(3, 3, 6, 50)
  detail(ctx)
  clipCorners(ctx, s)
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function strokePts(ctx: CanvasRenderingContext2D, pts: number[]): void {
  ctx.beginPath()
  ctx.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
  ctx.stroke()
}

function cracks(ctx: CanvasRenderingContext2D, heavy: boolean): void {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const lines = heavy
    ? [
        [4, 6, 16, 14, 14, 28, 26, 30, 24, 46, 40, 52],
        [50, 4, 38, 16, 42, 28, 30, 34, 36, 50],
        [18, 18, 32, 22, 46, 18],
        [22, 36, 12, 44, 8, 52],
      ]
    : [
        [8, 8, 20, 16, 18, 30, 30, 36, 28, 50],
        [44, 10, 32, 22, 36, 38, 24, 48],
      ]
  ctx.strokeStyle = 'rgba(28, 14, 8, 0.92)'
  ctx.lineWidth = heavy ? 3 : 2.5
  for (const pts of lines) strokePts(ctx, pts)
  ctx.save()
  ctx.translate(1, 1)
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.8)'
  ctx.lineWidth = 1
  for (const pts of lines) strokePts(ctx, pts)
  ctx.restore()
}

export function buildArt(scene: Phaser.Scene): void {
  make(scene, 'block-dirt', 56, 56, (ctx) => {
    rock(ctx, '#c4844e', '#e0a86a', '#8a542c', (c) => {
      px(c, 14, 16, 4, 3, '#a86a38')
      px(c, 28, 20, 5, 3, '#9a5c30')
      px(c, 18, 30, 3, 3, '#d7a06a')
      px(c, 34, 28, 4, 4, '#7a4824')
      px(c, 22, 36, 6, 3, '#a86a38')
    })
  })

  make(scene, 'block-stone', 56, 56, (ctx) => {
    rock(ctx, '#9a968e', '#c8c4ba', '#6e6a64', (c) => {
      px(c, 12, 16, 10, 8, '#b7b3ab')
      px(c, 30, 18, 12, 9, '#7e7a74')
      px(c, 16, 30, 14, 8, '#6e6a64')
      px(c, 34, 32, 8, 7, '#d4d0c8')
    })
  })

  make(scene, 'block-coal', 56, 56, (ctx) => {
    rock(ctx, '#3a3a3a', '#5a5a5a', '#1c1c1c', (c) => {
      px(c, 14, 16, 12, 10, '#222')
      px(c, 30, 18, 10, 8, '#111')
      px(c, 18, 30, 16, 8, '#2a2a2a')
      px(c, 16, 18, 3, 2, '#8a8a8a')
      px(c, 34, 20, 2, 2, '#6a6a6a')
    })
  })

  make(scene, 'block-copper', 56, 56, (ctx) => {
    rock(ctx, '#b86a38', '#e09a62', '#7a4018', (c) => {
      px(c, 16, 14, 10, 8, '#ffb06a')
      px(c, 30, 18, 12, 8, '#e88840')
      px(c, 20, 28, 14, 8, '#ffc48a')
      px(c, 18, 16, 3, 2, '#fff2d8')
    })
  })

  make(scene, 'block-gold', 56, 56, (ctx) => {
    rock(ctx, '#e2b02a', '#ffe07a', '#a87410', (c) => {
      px(c, 14, 14, 14, 10, '#ffe56a')
      px(c, 32, 16, 10, 8, '#fff3a0')
      px(c, 18, 28, 16, 8, '#ffd24a')
      px(c, 16, 16, 4, 3, '#fffef2')
      px(c, 36, 18, 2, 2, '#fff')
    })
  })

  make(scene, 'block-gem', 56, 56, (ctx) => {
    rock(ctx, '#4a2468', '#6a3890', '#2a143c', (c) => {
      c.fillStyle = '#ff5ad0'
      c.beginPath()
      c.moveTo(28, 12)
      c.lineTo(40, 24)
      c.lineTo(28, 38)
      c.lineTo(16, 24)
      c.fill()
      c.fillStyle = '#7cf0ff'
      c.beginPath()
      c.moveTo(28, 16)
      c.lineTo(34, 24)
      c.lineTo(28, 32)
      c.lineTo(22, 24)
      c.fill()
      px(c, 26, 18, 3, 3, '#fff')
    })
  })

  make(scene, 'block-chest', 56, 56, (ctx) => {
    px(ctx, 8, 18, 40, 28, '#1a120c')
    px(ctx, 10, 16, 36, 26, '#c48a3a')
    px(ctx, 10, 16, 36, 8, '#e0a84e')
    px(ctx, 10, 24, 36, 4, '#8a5a20')
    px(ctx, 24, 22, 8, 10, '#ffe07a')
    px(ctx, 26, 24, 4, 4, '#fff6c8')
    px(ctx, 14, 18, 3, 2, '#fff')
    px(ctx, 40, 12, 3, 3, '#fff6c0')
    px(ctx, 12, 10, 2, 2, '#ffe07a')
  })

  make(scene, 'block-boulder', 56, 56, (ctx) => {
    rock(ctx, '#8d939c', '#c5ccd4', '#5c636c', (c) => {
      px(c, 16, 14, 24, 22, '#6e757e')
      px(c, 20, 18, 16, 14, '#aeb6bf')
      px(c, 18, 20, 4, 10, '#3e444c')
      px(c, 28, 16, 3, 16, '#3e444c')
      px(c, 22, 28, 12, 3, '#3e444c')
    })
  })

  make(scene, 'block-rail', 56, 56, (ctx) => {
    rock(ctx, '#6a5340', '#8a6a4e', '#3e2c1c', (c) => {
      px(c, 8, 14, 40, 4, '#d7dde6')
      px(c, 8, 34, 40, 4, '#d7dde6')
      px(c, 14, 14, 4, 24, '#9aa3b0')
      px(c, 26, 14, 4, 24, '#9aa3b0')
      px(c, 38, 14, 4, 24, '#9aa3b0')
      px(c, 24, 6, 8, 4, '#ffe566')
    })
  })

  make(scene, 'block-geode', 56, 56, (ctx) => {
    rock(ctx, '#3a2458', '#5a3890', '#241438', (c) => {
      c.fillStyle = '#ff5ad0'
      c.beginPath()
      c.moveTo(28, 12)
      c.lineTo(42, 26)
      c.lineTo(28, 42)
      c.lineTo(14, 26)
      c.fill()
      c.fillStyle = '#7cf0ff'
      c.beginPath()
      c.moveTo(28, 18)
      c.lineTo(36, 26)
      c.lineTo(28, 34)
      c.lineTo(20, 26)
      c.fill()
      px(c, 26, 22, 4, 4, '#fff')
      px(c, 8, 8, 4, 4, '#ffe566')
    })
  })

  const ores: [string, string, string, string, string][] = [
    ['block-shard', '#2a6ea8', '#7ecbff', '#14385c', '#e8f7ff'],
    ['block-prism', '#4a2a88', '#b388ff', '#241448', '#f2e8ff'],
    ['block-cluster', '#3a28c8', '#8a7cff', '#1a1468', '#ffffff'],
    ['block-bone', '#c8b494', '#f2e6d0', '#8a7458', '#fffaf0'],
    ['block-relic', '#a67a32', '#e6c36a', '#5c4014', '#fff2c4'],
    ['block-amber', '#d4841c', '#ffc14a', '#7a4408', '#fff0c8'],
    ['block-ice', '#8ec8e4', '#f4fbff', '#3a7494', '#ffffff'],
    ['block-frost', '#5aa0d4', '#c6ecff', '#245880', '#f4fbff'],
    ['block-glacier', '#d0e8f4', '#ffffff', '#6aa0c0', '#bfe6ff'],
    ['block-lava', '#c43a12', '#ff7a3a', '#6a1408', '#ffd0a0'],
    ['block-obsidian', '#241c30', '#4a4060', '#100c18', '#8a80a8'],
    ['block-ember', '#e09018', '#ffe07a', '#7a4008', '#fff6c8'],
    ['block-spore', '#3a9a32', '#9dff74', '#145814', '#e8ffc8'],
    ['block-chitin', '#8aaa22', '#e4ff6a', '#445808', '#f8ffd0'],
    ['block-egg', '#a040b8', '#f08cff', '#541468', '#ffe8ff'],
  ]
  for (const [key, base, hi, lo, spot] of ores) {
    make(scene, key, 56, 56, (ctx) => {
      rock(ctx, base, hi, lo, (c) => {
        px(c, 16, 16, 10, 8, spot)
        px(c, 30, 22, 8, 6, hi)
        px(c, 20, 32, 12, 6, lo)
      })
    })
  }

  make(scene, 'crack1', 56, 56, (ctx) => cracks(ctx, false))
  make(scene, 'crack2', 56, 56, (ctx) => cracks(ctx, true))

  make(scene, 'flash', 56, 56, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(3, 3, 50, 50)
    clipCorners(ctx, 56)
  })

  make(scene, 'sparkle', 14, 14, (ctx) => {
    px(ctx, 6, 0, 2, 14, '#fff8d0')
    px(ctx, 0, 6, 14, 2, '#fff8d0')
    px(ctx, 5, 5, 4, 4, '#fff')
  })

  make(scene, 'speck', 6, 6, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(1, 1, 4, 4)
  })

  make(scene, 'miner-body', 34, 36, (ctx) => {
    px(ctx, 8, 14, 18, 12, '#2f6fbe')
    px(ctx, 6, 16, 4, 8, '#245a9c')
    px(ctx, 10, 8, 14, 8, '#f1c3a0')
    px(ctx, 12, 10, 2, 2, '#1a120c')
    px(ctx, 18, 10, 2, 2, '#1a120c')
    px(ctx, 14, 13, 4, 2, '#c4846a')
    px(ctx, 10, 26, 6, 8, '#2a3a55')
    px(ctx, 18, 26, 6, 8, '#2a3a55')
    px(ctx, 9, 32, 7, 4, '#3a2a1a')
    px(ctx, 18, 32, 7, 4, '#3a2a1a')
    px(ctx, 8, 0, 18, 10, '#f2c14e')
    px(ctx, 6, 2, 4, 6, '#d9a63a')
    px(ctx, 24, 2, 4, 4, '#fff6c2')
    px(ctx, 12, 2, 8, 3, '#ffe9a0')
  })

  make(scene, 'miner-pick', 28, 8, (ctx) => {
    px(ctx, 0, 3, 18, 3, '#6b3e1e')
    px(ctx, 16, 0, 10, 8, '#d5dbe6')
    px(ctx, 16, 6, 10, 2, '#8b93a3')
  })

  make(scene, 'lamp', 8, 8, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(1, 1, 6, 6)
  })

  make(scene, 'car', 36, 44, (ctx) => {
    px(ctx, 16, 0, 4, 8, '#6a6258')
    px(ctx, 4, 8, 28, 28, '#1a120c')
    px(ctx, 6, 10, 24, 24, '#9aa3b0')
    px(ctx, 8, 12, 20, 12, '#2a3848')
    px(ctx, 10, 14, 6, 6, '#8fd0ff')
    px(ctx, 8, 26, 20, 6, '#6e7682')
    px(ctx, 8, 34, 6, 6, '#3a2a1a')
    px(ctx, 22, 34, 6, 6, '#3a2a1a')
    px(ctx, 14, 8, 8, 4, '#ffe07a')
  })

  make(scene, 'lantern', 16, 22, (ctx) => {
    px(ctx, 7, 0, 2, 4, '#6a5340')
    px(ctx, 4, 4, 8, 12, '#1a120c')
    px(ctx, 5, 5, 6, 10, '#ffd56a')
    px(ctx, 6, 6, 2, 4, '#fff6c8')
    px(ctx, 4, 16, 8, 3, '#6a5340')
  })

  make(scene, 'crystal-mark', 16, 20, (ctx) => {
    ctx.fillStyle = '#e35cff'
    ctx.beginPath()
    ctx.moveTo(8, 0)
    ctx.lineTo(14, 10)
    ctx.lineTo(8, 20)
    ctx.lineTo(2, 10)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillRect(7, 6, 2, 3)
  })

  make(scene, 'icon-coin', 32, 32, (ctx) => {
    ctx.fillStyle = '#a87410'
    ctx.beginPath()
    ctx.arc(16, 16, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffe566'
    ctx.beginPath()
    ctx.arc(16, 16, 9, 0, Math.PI * 2)
    ctx.fill()
    px(ctx, 14, 8, 3, 16, '#fff6c0')
  })

  make(scene, 'icon-mount', 32, 32, (ctx) => {
    ctx.fillStyle = '#8ec8ea'
    ctx.fillRect(2, 8, 28, 16)
    ctx.fillStyle = '#f4f8ff'
    ctx.beginPath()
    ctx.moveTo(4, 24)
    ctx.lineTo(14, 8)
    ctx.lineTo(20, 18)
    ctx.lineTo(24, 12)
    ctx.lineTo(30, 24)
    ctx.fill()
    ctx.fillStyle = '#d0d8e4'
    ctx.beginPath()
    ctx.moveTo(11, 14)
    ctx.lineTo(14, 8)
    ctx.lineTo(17, 14)
    ctx.fill()
  })

  make(scene, 'icon-pick', 32, 32, (ctx) => {
    ctx.strokeStyle = '#6b3e1e'
    ctx.lineWidth = 4
    ctx.lineCap = 'square'
    ctx.beginPath()
    ctx.moveTo(7, 26)
    ctx.lineTo(22, 10)
    ctx.stroke()
    px(ctx, 16, 4, 12, 8, '#e4eaf2')
    px(ctx, 16, 10, 12, 3, '#8b93a3')
    px(ctx, 14, 6, 4, 4, '#1a120c')
  })

  make(scene, 'icon-miner', 32, 32, (ctx) => {
    px(ctx, 10, 4, 12, 8, '#f2c14e')
    px(ctx, 20, 5, 4, 4, '#fff6c2')
    px(ctx, 11, 12, 10, 6, '#f1c3a0')
    px(ctx, 8, 18, 16, 8, '#2f6fbe')
    px(ctx, 10, 26, 5, 4, '#2a3a55')
    px(ctx, 17, 26, 5, 4, '#2a3a55')
  })

  make(scene, 'icon-speed', 32, 32, (ctx) => {
    px(ctx, 4, 6, 12, 8, '#f2c14e')
    px(ctx, 14, 7, 4, 4, '#fff6c2')
    px(ctx, 5, 14, 10, 5, '#f1c3a0')
    px(ctx, 3, 19, 14, 7, '#2f6fbe')
    px(ctx, 20, 8, 8, 2, '#ffe566')
    px(ctx, 22, 13, 8, 2, '#ffe566')
    px(ctx, 24, 18, 6, 2, '#fff6c2')
  })

  make(scene, 'icon-elev', 32, 32, (ctx) => {
    px(ctx, 15, 2, 2, 6, '#6a6258')
    px(ctx, 8, 8, 16, 18, '#9aa3b0')
    px(ctx, 10, 10, 12, 8, '#2a3848')
    px(ctx, 10, 20, 12, 4, '#6e7682')
    px(ctx, 12, 6, 8, 3, '#ffe07a')
  })

  make(scene, 'icon-bag', 32, 32, (ctx) => {
    px(ctx, 8, 10, 16, 16, '#1a120c')
    px(ctx, 10, 12, 12, 12, '#3d9a48')
    px(ctx, 12, 8, 8, 5, '#2f7a38')
    px(ctx, 14, 6, 4, 4, '#6b3e1e')
    px(ctx, 12, 16, 8, 5, '#2c6e34')
  })

  make(scene, 'icon-up', 32, 32, (ctx) => {
    ctx.fillStyle = '#fff6e4'
    ctx.beginPath()
    ctx.moveTo(16, 4)
    ctx.lineTo(26, 16)
    ctx.lineTo(20, 16)
    ctx.lineTo(20, 26)
    ctx.lineTo(12, 26)
    ctx.lineTo(12, 16)
    ctx.lineTo(6, 16)
    ctx.fill()
  })

  make(scene, 'icon-gear', 32, 32, (ctx) => {
    ctx.fillStyle = '#6a4324'
    ctx.fillRect(13, 2, 6, 28)
    ctx.fillRect(2, 13, 28, 6)
    ctx.translate(16, 16)
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-3, -14, 6, 28)
    ctx.fillRect(-14, -3, 28, 6)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = '#2a3848'
    ctx.beginPath()
    ctx.arc(16, 16, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f0e2c4'
    ctx.beginPath()
    ctx.arc(16, 16, 2, 0, Math.PI * 2)
    ctx.fill()
  })

  make(scene, 'cloud', 78, 32, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(22, 18, 12, 0, Math.PI * 2)
    ctx.arc(40, 14, 14, 0, Math.PI * 2)
    ctx.arc(56, 18, 10, 0, Math.PI * 2)
    ctx.fill()
  })

  make(scene, 'shack', 96, 78, (ctx) => {
    ctx.fillStyle = '#5a3218'
    ctx.beginPath()
    ctx.moveTo(8, 32)
    ctx.lineTo(48, 8)
    ctx.lineTo(88, 32)
    ctx.fill()
    px(ctx, 14, 30, 68, 42, '#8a5a32')
    px(ctx, 18, 34, 8, 34, '#a86a3c')
    px(ctx, 34, 34, 8, 34, '#a86a3c')
    px(ctx, 50, 34, 8, 34, '#a86a3c')
    px(ctx, 66, 34, 8, 34, '#a86a3c')
    px(ctx, 36, 42, 24, 30, '#1a120c')
    px(ctx, 40, 46, 16, 22, '#2a1c12')
    px(ctx, 52, 54, 3, 3, '#ffe07a')
    px(ctx, 20, 18, 56, 8, '#6e3e1c')
  })

  make(scene, 'cart', 108, 72, (ctx) => {
    px(ctx, 48, 0, 4, 16, '#6b4a28')
    px(ctx, 30, 0, 40, 16, '#c4844e')
    px(ctx, 32, 2, 36, 10, '#e0a86a')
    px(ctx, 8, 22, 92, 32, '#1a120c')
    px(ctx, 12, 24, 84, 26, '#8a93a0')
    px(ctx, 12, 24, 84, 6, '#b7c0cc')
    px(ctx, 18, 28, 16, 12, '#ffb04a')
    px(ctx, 38, 26, 18, 14, '#ffe56a')
    px(ctx, 60, 28, 14, 12, '#c86bff')
    px(ctx, 76, 30, 12, 10, '#ff5a5a')
    px(ctx, 16, 52, 16, 16, '#3a3a3a')
    px(ctx, 20, 56, 8, 8, '#6a6a6a')
    px(ctx, 72, 52, 16, 16, '#3a3a3a')
    px(ctx, 76, 56, 8, 8, '#6a6a6a')
  })

  make(scene, 'shop', 100, 82, (ctx) => {
    const stripes: [string, number][] = [
      ['#e24b4b', 8],
      ['#fff', 18],
      ['#e24b4b', 28],
      ['#fff', 38],
      ['#e24b4b', 48],
      ['#fff', 58],
      ['#e24b4b', 68],
    ]
    ctx.fillStyle = '#8a3030'
    ctx.beginPath()
    ctx.moveTo(6, 28)
    ctx.lineTo(50, 8)
    ctx.lineTo(94, 28)
    ctx.fill()
    for (const [color, x] of stripes) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(x, 26)
      ctx.lineTo(x + 8, 26)
      ctx.lineTo(x + 4, 12)
      ctx.fill()
    }
    px(ctx, 10, 28, 80, 40, '#d7c4a4')
    px(ctx, 10, 28, 80, 8, '#c4b090')
    px(ctx, 16, 40, 10, 14, '#8fd0ff')
    px(ctx, 32, 38, 12, 16, '#ffe56a')
    px(ctx, 50, 42, 14, 10, '#c4844e')
    px(ctx, 70, 36, 12, 18, '#7a7a7a')
    px(ctx, 86, 48, 10, 22, '#8a5a32')
  })
}
