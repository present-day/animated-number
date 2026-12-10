import { act } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { AnimatedNumber, type AnimatedNumberVariant } from './AnimatedNumber'

const VARIANTS: AnimatedNumberVariant[] = ['fade', 'roll', 'flip']

beforeAll(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function hydrate(element: React.ReactElement) {
  const html = renderToString(element)
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.append(container)
  const errors: unknown[] = []
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  act(() => {
    hydrateRoot(container, element, {
      onRecoverableError: (error) => errors.push(error),
    })
  })
  const logged = consoleError.mock.calls
  consoleError.mockRestore()
  return { html, container, errors, logged }
}

describe.each(VARIANTS)('server rendering (%s)', (variant) => {
  it.each([0, 9, -12, 123456])('hydrates %i without a mismatch', (value) => {
    const element = <AnimatedNumber value={value} variant={variant} fit />
    const { html, container, errors, logged } = hydrate(element)
    expect(errors).toEqual([])
    expect(logged).toEqual([])
    expect(container.innerHTML).toBe(html)
    expect(container.querySelector('[data-animating]')).toBeNull()
  })

  it('hydrates without a mismatch when the visitor prefers reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )
    const { errors, logged } = hydrate(
      <AnimatedNumber value={42} variant={variant} />,
    )
    expect(errors).toEqual([])
    expect(logged).toEqual([])
  })
})
