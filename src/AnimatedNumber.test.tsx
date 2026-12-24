import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AnimatedNumber, type AnimatedNumberVariant } from './AnimatedNumber'

const VARIANTS: AnimatedNumberVariant[] = ['fade', 'roll', 'flip']

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

// jsdom has no AnimationEvent, so React listens for the prefixed name.
function endAnimation(el: HTMLElement) {
  act(() => {
    el.dispatchEvent(new Event('webkitAnimationEnd', { bubbles: true }))
  })
}

function visibleDigits(container: HTMLElement) {
  const hidden = container.querySelector('[aria-hidden="true"]')
  return hidden ? hidden.textContent : null
}

function animating(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[data-animating]')]
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe.each(VARIANTS)('AnimatedNumber (%s)', (variant) => {
  it('gives screen readers the plain value once, with the digits hidden', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={7} variant={variant} />,
    )
    rerender(<AnimatedNumber value={12} variant={variant} />)
    const readable = [...container.querySelectorAll('span')].filter(
      (el) => !el.closest('[aria-hidden="true"]') && el.children.length === 0,
    )
    expect(readable.map((el) => el.textContent)).toEqual(['12'])
  })

  it('shows the first value without animating', () => {
    const { container } = render(
      <AnimatedNumber value={42} variant={variant} />,
    )
    expect(animating(container)).toHaveLength(0)
  })

  it('moves only the digits that changed, up when the value rises', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={10} variant={variant} />,
    )
    rerender(<AnimatedNumber value={11} variant={variant} />)
    const moving = animating(container)
    expect(moving).toHaveLength(1)
    expect(moving[0]?.dataset.direction).toBe('up')
  })

  it('moves down when the value falls', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={11} variant={variant} />,
    )
    rerender(<AnimatedNumber value={10} variant={variant} />)
    const moving = animating(container)
    expect(moving).toHaveLength(1)
    expect(moving[0]?.dataset.direction).toBe('down')
  })

  it('adds a digit going from 9 to 10', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={9} variant={variant} />,
    )
    rerender(<AnimatedNumber value={10} variant={variant} />)
    const moving = animating(container)
    expect(moving).toHaveLength(2)
    expect(moving.every((el) => el.dataset.direction === 'up')).toBe(true)
    expect(container.textContent).toContain('10')
  })

  it('drops a digit going from 10 to 9', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={10} variant={variant} />,
    )
    rerender(<AnimatedNumber value={9} variant={variant} />)
    const moving = animating(container)
    expect(moving).toHaveLength(2)
    expect(moving.every((el) => el.dataset.direction === 'down')).toBe(true)
    const leaving = moving.find((el) => el.className.includes('exit'))
    expect(leaving).toBeDefined()
    endAnimation(leaving as HTMLElement)
    expect(visibleDigits(container)).not.toContain('1')
  })

  it('settles on the last value after rapid changes and an undo', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={8} variant={variant} />,
    )
    for (const v of [9, 10, 11, 10]) {
      act(() => rerender(<AnimatedNumber value={v} variant={variant} />))
    }
    const srValue = container.querySelector(
      'span:not([aria-hidden]) > span:first-child',
    )
    expect(srValue?.textContent).toBe('10')
    const incoming = [
      ...container.querySelectorAll<HTMLElement>('[aria-hidden="true"] > *'),
    ].map((slot) => {
      if (!slot.hasAttribute('data-animating'))
        return slot.textContent?.[0] ?? ''
      return slot.querySelector(':scope > :first-child')?.textContent ?? ''
    })
    expect(incoming.join('')).toBe('10')
  })

  it('renders no animation when the visitor prefers reduced motion', () => {
    stubReducedMotion(true)
    const { container, rerender } = render(
      <AnimatedNumber value={9} variant={variant} />,
    )
    rerender(<AnimatedNumber value={10} variant={variant} />)
    expect(animating(container)).toHaveLength(0)
    expect(container.querySelector('[class*="flap"]')).toBeNull()
    expect(container.querySelector('[class*="layer"]')).toBeNull()
  })
})

describe('AnimatedNumber fit', () => {
  function root(container: HTMLElement) {
    return container.firstElementChild as HTMLElement
  }

  it('marks the number as changed only after its value has changed', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={99} variant="fade" fit />,
    )
    expect(root(container).hasAttribute('data-changed')).toBe(false)
    rerender(<AnimatedNumber value={99} variant="fade" fit />)
    expect(root(container).hasAttribute('data-changed')).toBe(false)
    rerender(<AnimatedNumber value={100} variant="fade" fit />)
    expect(root(container).hasAttribute('data-changed')).toBe(true)
  })

  it('plans for every digit on screen, a leaving one included', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={99} variant="flip" fit />,
    )
    expect(root(container).style.getPropertyValue('--_an-digits')).toBe('2')
    rerender(<AnimatedNumber value={100} variant="flip" fit />)
    expect(root(container).style.getPropertyValue('--_an-digits')).toBe('3')
    rerender(<AnimatedNumber value={99} variant="flip" fit />)
    expect(root(container).style.getPropertyValue('--_an-digits')).toBe('3')
    const leaving = container.querySelector<HTMLElement>('[class*="exit"]')
    endAnimation(leaving as HTMLElement)
    expect(root(container).style.getPropertyValue('--_an-digits')).toBe('2')
  })
})

it('keeps the flip tiles at rest under reduced motion', () => {
  stubReducedMotion(true)
  const { container, rerender } = render(
    <AnimatedNumber value={9} variant="flip" />,
  )
  rerender(<AnimatedNumber value={10} variant="flip" />)
  expect(container.querySelectorAll('[class*="face"]')).toHaveLength(4)
  expect(animating(container)).toHaveLength(0)
})

describe('AnimatedNumber values', () => {
  function readable(container: HTMLElement) {
    return container.querySelector('.an-sr-only')?.textContent
  }

  function shown(container: HTMLElement) {
    return [
      ...container.querySelectorAll<HTMLElement>('[aria-hidden="true"] > *'),
    ]
      .map((slot) =>
        slot.hasAttribute('data-animating')
          ? (slot.querySelector('.an-sizer')?.textContent ?? '')
          : (slot.textContent?.[0] ?? ''),
      )
      .join('')
  }

  it.each([0, -7, -42, 123456])('renders %i at rest', (value) => {
    const { container } = render(
      <AnimatedNumber value={value} variant="flip" />,
    )
    expect(readable(container)).toBe(String(value))
    expect(shown(container)).toBe(String(value))
    expect(animating(container)).toHaveLength(0)
  })

  it('crosses zero in both directions', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={1} variant="roll" />,
    )
    rerender(<AnimatedNumber value={0} variant="roll" />)
    expect(animating(container)[0]?.dataset.direction).toBe('down')
    rerender(<AnimatedNumber value={-1} variant="roll" />)
    expect(readable(container)).toBe('-1')
    const moving = animating(container)
    expect(moving.every((el) => el.dataset.direction === 'down')).toBe(true)
    expect(moving.some((el) => el.classList.contains('an-enter'))).toBe(true)
    rerender(<AnimatedNumber value={1} variant="roll" />)
    const leaving = container.querySelector<HTMLElement>('.an-exit')
    expect(leaving).not.toBeNull()
    endAnimation(leaving as HTMLElement)
    expect(visibleDigits(container)).not.toContain('-')
  })

  it('shows NaN rather than crashing, and recovers from it', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={Number.NaN} variant="fade" />,
    )
    expect(readable(container)).toBe('NaN')
    rerender(<AnimatedNumber value={12} variant="fade" />)
    expect(readable(container)).toBe('12')
    rerender(<AnimatedNumber value={Number.NaN} variant="fade" />)
    expect(readable(container)).toBe('NaN')
  })

  it('moves only the changed digits of a six-digit value', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={199999} variant="fade" />,
    )
    rerender(<AnimatedNumber value={200000} variant="fade" />)
    expect(animating(container)).toHaveLength(6)
    rerender(<AnimatedNumber value={200001} variant="fade" />)
    expect(readable(container)).toBe('200001')
    expect(container.querySelectorAll('[aria-hidden="true"] > *')).toHaveLength(
      6,
    )
  })
})

describe('AnimatedNumber styling hooks', () => {
  function root(container: HTMLElement) {
    return container.firstElementChild as HTMLElement
  }

  it('uses stable class names', () => {
    const { container } = render(
      <AnimatedNumber value={3} variant="flip" fit className="score" />,
    )
    expect(root(container).className).toBe('an-root an-flip an-fit score')
  })

  it('leaves the duration to CSS unless durationMs is set', () => {
    const { container, rerender } = render(
      <AnimatedNumber value={3} variant="fade" />,
    )
    expect(root(container).style.getPropertyValue('--an-duration')).toBe('')
    rerender(<AnimatedNumber value={3} variant="fade" durationMs={800} />)
    expect(root(container).style.getPropertyValue('--an-duration')).toBe(
      '800ms',
    )
  })
})
