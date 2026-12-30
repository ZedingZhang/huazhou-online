export const TAU = Math.PI * 2
export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const damp = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt))
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
// Saved y denotes a walkable deck or ramp. Landscape elevations are sampled separately.
export type Point = { x: number, z: number, y?: number }
export const level = (p: Point) => p.y ?? 0
export const apart = (a: Point, b: Point) => Math.abs(level(a) - level(b)) > 2.5
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

export function randomGenerator(seed: number) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(min, max, seed / 4294967296)
  }
}
