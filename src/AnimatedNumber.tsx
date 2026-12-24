'use client'

import { type CSSProperties, useState, useSyncExternalStore } from 'react'

import { advanceSlots, dropLeft, type Slot, settledSlots } from './slots'

export type AnimatedNumberVariant = 'fade' | 'roll' | 'flip'

export interface AnimatedNumberProps {
  value: number
  variant: AnimatedNumberVariant
  /**
   * How long one change takes, in milliseconds. When left out, the CSS
   * variable `--an-duration` decides, and it defaults to 450ms.
   */
  durationMs?: number
  /**
   * Shrinks the number to fit the inline size of its nearest ancestor with
   * `container-type: inline-size`, never past the inherited font size. More
   * digits step it down smoothly. Without such an ancestor it fits the
   * viewport instead.
   */
  fit?: boolean
  className?: string
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia(REDUCED_MOTION).matches
    : false
}

function cx(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(' ')
}

/**
 * A number that animates each digit that changes. It takes its font, size,
 * weight and color from its parent, reads as the plain value to screen
 * readers, and swaps without motion when the visitor prefers reduced motion.
 *
 * `flip` draws opaque tiles mixed from the text color and the CSS variable
 * `--an-flip-surface`, the color behind the number (default `Canvas`); set it
 * on a parent whose background is not the page's.
 */
export function AnimatedNumber({
  value,
  variant,
  durationMs,
  fit = false,
  className,
}: AnimatedNumberProps) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => false,
  )
  const [track, setTrack] = useState(() => ({
    value,
    gen: 0,
    slots: settledSlots(value),
  }))
  // Not `!==`: NaN never equals itself, so this would set state forever.
  if (!Object.is(track.value, value)) {
    const gen = track.gen + 1
    setTrack({
      value,
      gen,
      slots: advanceSlots(
        track.slots,
        value,
        value > track.value ? 'up' : 'down',
        gen,
      ),
    })
  }

  const slots = reduced ? settledSlots(value) : track.slots
  const style: Record<string, string | number> = {
    '--_an-digits': slots.length,
  }
  if (durationMs !== undefined) style['--an-duration'] = `${durationMs}ms`
  return (
    <span
      className={cx('an-root', `an-${variant}`, fit && 'an-fit', className)}
      data-changed={track.gen > 0 ? '' : undefined}
      style={style as CSSProperties}
    >
      <span className="an-sr-only">{value}</span>
      <span aria-hidden="true">
        {slots
          .map((slot, i) => (
            <SlotView
              // biome-ignore lint/suspicious/noArrayIndexKey: the index is the digit's place (ones, tens, …), which is its identity; gen remounts it per change
              key={`${i}-${slot.gen}`}
              slot={slot}
              variant={variant}
              onLeft={() =>
                setTrack((t) => ({ ...t, slots: dropLeft(t.slots, slot.gen) }))
              }
            />
          ))
          .reverse()}
      </span>
    </span>
  )
}

function SlotView({
  slot,
  variant,
  onLeft,
}: {
  slot: Slot
  variant: AnimatedNumberVariant
  onLeft: () => void
}) {
  const animating = slot.gen > 0 && slot.from !== slot.to

  if (!animating) {
    if (slot.to === '') return null
    if (variant !== 'flip') return <span className="an-slot">{slot.to}</span>
    return (
      <span className="an-slot">
        <span className="an-sizer">{slot.to}</span>
        <span className="an-face an-top">{slot.to}</span>
        <span className="an-face an-bottom">{slot.to}</span>
      </span>
    )
  }

  return (
    <span
      className={cx(
        'an-slot',
        'an-animating',
        slot.from === '' && 'an-enter',
        slot.to === '' && 'an-exit',
      )}
      data-animating=""
      data-direction={slot.direction}
      onAnimationEnd={
        slot.to === ''
          ? (e) => {
              if (e.target === e.currentTarget) onLeft()
            }
          : undefined
      }
    >
      <span className="an-sizer">{slot.to || slot.from}</span>
      {variant === 'flip' ? (
        <>
          <span className="an-face an-top">{slot.to}</span>
          <span className="an-face an-bottom">{slot.from}</span>
          <span className="an-face an-top an-flap-top">{slot.from}</span>
          <span className="an-face an-bottom an-flap-bottom">{slot.to}</span>
        </>
      ) : (
        <>
          <span className="an-layer an-out">{slot.from}</span>
          <span className="an-layer an-in">{slot.to}</span>
        </>
      )}
    </span>
  )
}
