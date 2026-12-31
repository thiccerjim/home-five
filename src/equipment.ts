export const weights = [2.5, 3.5, 4.5, 5.5, 6.5, 8, 9, 10, 11.5, 13.5, 16, 18, 20.5, 22.5, 24] as const
export const isWeight = (value: unknown): value is number => typeof value === 'number' && weights.some(weight => weight === value)
export const step = (weight: number, direction: 1 | -1) =>
  weights[weights.findIndex(value => value === weight) + direction]
export const roundDown = (weight: number) => [...weights].reverse().find(value => value <= weight + 1e-8)
export const restOptions = [60, 90, 120, 150, 180] as const
export const day = 86400000
