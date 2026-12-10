export type Direction = 'up' | 'down'

/**
 * One digit position, counted from the right (index 0 is the ones). `from`
 * and `to` are single characters, or '' when the position is empty on that
 * side: a digit that is appearing (9 → 10) or leaving (10 → 9).
 */
export interface Slot {
  from: string
  to: string
  /** The change that last touched this position; 0 means never animated. */
  gen: number
  direction: Direction
}

function charsFromRight(value: number): string[] {
  return String(value).split('').reverse()
}

export function settledSlots(value: number): Slot[] {
  return charsFromRight(value).map((c) => ({
    from: c,
    to: c,
    gen: 0,
    direction: 'up',
  }))
}

/**
 * Moves only the positions whose character changed. A position that did not
 * change keeps its slot as it was, so an animation still running there is
 * not restarted.
 */
export function advanceSlots(
  slots: readonly Slot[],
  value: number,
  direction: Direction,
  gen: number,
): Slot[] {
  const chars = charsFromRight(value)
  const length = Math.max(chars.length, slots.length)
  const next: Slot[] = []
  for (let i = 0; i < length; i++) {
    const kept = slots[i]
    const shown = kept?.to ?? ''
    const target = chars[i] ?? ''
    if (shown === target) {
      if (kept) next.push(kept)
    } else {
      next.push({ from: shown, to: target, gen, direction })
    }
  }
  return next
}

/** Removes leading positions that finished leaving in change `gen`. */
export function dropLeft(slots: readonly Slot[], gen: number): Slot[] {
  let end = slots.length
  while (end > 0) {
    const leftmost = slots[end - 1]
    if (leftmost?.to !== '' || leftmost.gen !== gen) break
    end--
  }
  return end === slots.length ? (slots as Slot[]) : slots.slice(0, end)
}
