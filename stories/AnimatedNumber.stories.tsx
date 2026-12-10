import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { AnimatedNumber, type AnimatedNumberVariant } from '../src'
import { Counter, useSequence } from './demo'

const LOOP = [9, 10, 11, 10] as const
const HERO = [8, 9, 10, 11] as const

interface Args {
  variant: AnimatedNumberVariant
  durationMs: number
  autoplay: boolean
  /** Fit only: the box narrows and widens by itself. */
  breathe?: boolean
}

const meta = {
  title: 'AnimatedNumber',
  args: { variant: 'flip', durationMs: 450, autoplay: true },
  argTypes: {
    variant: { control: 'inline-radio', options: ['fade', 'roll', 'flip'] },
    durationMs: { control: { type: 'range', min: 100, max: 2000, step: 50 } },
  },
} satisfies Meta<Args>

export default meta
type Story = StoryObj<Args>

const variantStory = (variant: AnimatedNumberVariant): Story => ({
  args: { variant },
  render: (args) => (
    <div className="demo-capture" data-capture="variant">
      <Counter
        variant={args.variant}
        start={9}
        sequence={LOOP}
        durationMs={args.durationMs}
        autoplay={args.autoplay}
      />
    </div>
  ),
})

export const Fade = variantStory('fade')
export const Roll = variantStory('roll')
export const Flip = variantStory('flip')

/** All three side by side, counting together. */
export const Variants: Story = {
  render: (args) => (
    <div className="demo-stack">
      {(['fade', 'roll', 'flip'] as const).map((variant) => (
        <Counter
          key={variant}
          label={variant}
          variant={variant}
          start={9}
          sequence={LOOP}
          durationMs={args.durationMs}
          autoplay={args.autoplay}
        />
      ))}
    </div>
  ),
}

/** Counting 8 → 9 → 10 → 11 on a dark tile and a light one. */
export const Hero: Story = {
  args: { variant: 'flip' },
  render: (args) => {
    const value = useSequence(HERO, 1000, args.autoplay)
    return (
      <div className="demo-capture" data-capture="hero">
        <div className="demo-hero">
          {(['dark', 'light'] as const).map((scheme) => (
            <div key={scheme} className={`demo-tile-${scheme}`}>
              <span className="demo-number">
                <AnimatedNumber
                  value={value}
                  variant={args.variant}
                  durationMs={args.durationMs}
                />
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  },
}

/** The same number forced into each color scheme, whatever the toolbar says. */
export const DarkAndLight: Story = {
  render: (args) => {
    const value = useSequence(LOOP, 900, args.autoplay)
    return (
      <div className="demo-stack">
        {(['dark', 'light'] as const).map((scheme) => (
          <div key={scheme} className={`demo-tile-${scheme}`}>
            <span className="demo-number">
              <AnimatedNumber
                value={value}
                variant={args.variant}
                durationMs={args.durationMs}
              />
            </span>
          </div>
        ))}
      </div>
    )
  },
}

/**
 * `fit` shrinks the number to its container (`container-type: inline-size`).
 * Drag the box's bottom-right corner to resize it.
 */
export const Fit: Story = {
  args: { breathe: false },
  render: (args) => {
    const { breathe } = args
    const value = useSequence([987, 9987, 99987, 123456], 1400, args.autoplay)
    return (
      <div className="demo-capture" data-capture="fit">
        <div className="demo-fit-box" data-breathe={breathe ? '' : undefined}>
          <span className="demo-number">
            <AnimatedNumber
              value={breathe ? 123456 : value}
              variant={args.variant}
              durationMs={args.durationMs}
              fit
            />
          </span>
        </div>
      </div>
    )
  },
}

/**
 * Under `prefers-reduced-motion: reduce` the digits swap in place. Turn it on
 * in your OS, or in Chrome DevTools under Rendering → "Emulate CSS media
 * feature prefers-reduced-motion", and this story stops moving.
 */
export const ReducedMotion: Story = {
  render: (args) => (
    <div>
      <p className="demo-note">
        Turn on reduced motion in your OS, or in Chrome DevTools under Rendering
        → Emulate CSS media feature prefers-reduced-motion. The digits then
        change without moving, and screen readers hear the same value either
        way.
      </p>
      <Counter
        variant={args.variant}
        start={9}
        sequence={LOOP}
        durationMs={args.durationMs}
        autoplay={args.autoplay}
      />
    </div>
  ),
}

function Team({
  team,
  name,
  variant,
}: {
  team: 'home' | 'away'
  name: string
  variant: AnimatedNumberVariant
}) {
  const [score, setScore] = useState(team === 'home' ? 9 : 99)
  return (
    <div className="demo-team" data-team={team}>
      <span className="demo-label">{name}</span>
      <span className="demo-number">
        <AnimatedNumber value={score} variant={variant} fit />
      </span>
      <div className="demo-controls">
        <button type="button" onClick={() => setScore((s) => s - 1)}>
          −1
        </button>
        <button type="button" onClick={() => setScore((s) => s + 1)}>
          +1
        </button>
      </div>
    </div>
  )
}

/** Two score cards with their own surfaces, as on a match scoreboard. */
export const Scoreboard: Story = {
  render: (args) => (
    <div className="demo-board">
      <Team team="home" name="Home" variant={args.variant} />
      <Team team="away" name="Away" variant={args.variant} />
    </div>
  ),
}
