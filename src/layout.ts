import { H, HUD_H, PANEL_H, W } from './balance'

export const PANEL_TOP = H - PANEL_H

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export const CASH_PILL: Rect = { x: 8, y: 9, w: 186, h: 38 }
export const DEPTH_PILL: Rect = { x: 202, y: 9, w: 136, h: 38 }
export const GEAR: Rect = { x: 346, y: 11, w: 34, h: 34 }

export const ROW_X = 8
export const ROW_W = 374
export const ROW_H = 44
export const ROWS_Y = [PANEL_TOP + 34, PANEL_TOP + 84, PANEL_TOP + 134, PANEL_TOP + 184]

export const BAG_BTN: Rect = { x: 8, y: PANEL_TOP + 238, w: 168, h: 64 }
export const SEND_BTN: Rect = { x: 184, y: PANEL_TOP + 238, w: 198, h: 64 }

export const GOAL_Y = PANEL_TOP + 12

export const SHACK = { x: 12, y: 78 }
export const CART = { x: 142, y: 90 }
export const SHOP: Rect = { x: 278, y: 82, w: 100, h: 80 }

export const PLAY_TOP = HUD_H
export const PLAY_BOTTOM = PANEL_TOP

export function inPlayfield(y: number): boolean {
  return y >= PLAY_TOP && y < PLAY_BOTTOM
}

export function contains(r: Rect | null, x: number, y: number): boolean {
  if (!r) return false
  return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h
}

export const VIEW_H = H - HUD_H - PANEL_H
export const SCREEN_W = W
