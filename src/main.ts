import Phaser from 'phaser'
import { H, W } from './balance'
import { CartScene } from './CartScene'
import { GameScene } from './GameScene'
import { MatchScene } from './MatchScene'
import { StrikeScene } from './StrikeScene'

void boot()

async function boot(): Promise<void> {
  try {
    await Promise.race([
      document.fonts.load('16px Pix'),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ])
    await document.fonts.ready
  } catch {
    // The fallback face still plays.
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#24160f',
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: W,
      height: H,
    },
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    fps: { target: 60 },
    input: { activePointers: 3 },
    scene: [GameScene, StrikeScene, CartScene, MatchScene],
  })

  game.events.once('ready', () => {
    document.getElementById('boot')?.remove()
    const canvas = game.canvas
    canvas.style.touchAction = 'none'
    if (game.input.touch) game.input.touch.capture = true
    const blockGesture = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault()
    }
    canvas.addEventListener('touchstart', blockGesture, { passive: false })
    canvas.addEventListener('touchmove', blockGesture, { passive: false })
  })
}
