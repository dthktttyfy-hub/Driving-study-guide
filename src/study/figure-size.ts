import type { CSSProperties } from 'react'

/**
 * Image attributes that reserve a picture's room before its file loads (#149).
 * The width and height give the browser the shape; style.css sizes
 * .manual-figure from the two custom properties.
 */
export function figureSize ({ width, height }: { width: number; height: number }) {
  return { width, height, style: { '--figure-width': width + 'px', '--figure-ratio': width / height } as CSSProperties }
}
