import { type ReactNode, useEffect, useState } from 'react'

import { AnimatedNumber, type AnimatedNumberVariant } from '../src'

/** Steps through `values` forever, one every `intervalMs`. */
export function useSequence(
  values: readonly number[],
  intervalMs: number,
  enabled: boolean,
) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(
      () => setIndex((i) => (i + 1) % values.length),
      intervalMs,
    )
    return () => clearInterval(id)
  }, [enabled, intervalMs, values.length])
  return values[index] ?? 0
}

export function Counter({
  label,
  variant,
  start,
  sequence,
  intervalMs = 900,
  durationMs,
  autoplay,
}: {
  label?: ReactNode
  variant: AnimatedNumberVariant
  start: number
  sequence: readonly number[]
  intervalMs?: number
  durationMs?: number
  autoplay: boolean
}) {
  const auto = useSequence(sequence, intervalMs, autoplay)
  const [manual, setManual] = useState(start)
  const value = autoplay ? auto : manual
  return (
    <div className="demo-card">
      {label && <span className="demo-label">{label}</span>}
      <span className="demo-number">
        <AnimatedNumber
          value={value}
          variant={variant}
          durationMs={durationMs}
        />
      </span>
      {!autoplay && (
        <div className="demo-controls">
          <button type="button" onClick={() => setManual((v) => v - 1)}>
            −1
          </button>
          <button type="button" onClick={() => setManual((v) => v + 1)}>
            +1
          </button>
          <button type="button" onClick={() => setManual((v) => v + 37)}>
            +37
          </button>
        </div>
      )}
    </div>
  )
}
