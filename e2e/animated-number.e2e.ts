import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'

const VARIANTS = ['fade', 'roll', 'flip'] as const

const live = (page: Page) => page.getByTestId('live')
const loaded = (page: Page) => page.getByTestId('loaded')
const digits = (scope: Locator) => scope.locator('.an-slot')

const open = async (page: Page, query = '') => {
  await page.goto(`/?${query}`)
  await expect(live(page).locator('.an-root')).toBeVisible()
}

const set = async (page: Page, value: number) => {
  await page.getByLabel('Value').fill(String(value))
  await page.getByLabel('Value').press('Enter')
}

const running = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => a.playState !== 'finished').length,
  )

/** Waits until every animation and transition on the page has finished. */
const settle = async (page: Page) => {
  await expect.poll(() => running(page)).toBe(0)
}

const width = async (target: Locator) => {
  const box = await target.boundingBox()
  if (!box) throw new Error('not laid out')
  return box.width
}

/**
 * How far the changed number is from one that loaded with the same value:
 * the mean difference per pixel, 0 to 1. A finished animation leaves its
 * layers in place, so edges are antialiased a little differently (up to 0.02
 * here); a wrong or half-shown digit is 0.15 or more.
 */
const difference = async (page: Page) => {
  const shots = await Promise.all(
    [live(page), loaded(page)].map(async (target) =>
      (await target.screenshot()).toString('base64'),
    ),
  )
  return page.evaluate(async (pngs) => {
    const [a, b] = await Promise.all(
      pngs.map(async (png) => {
        const image = new Image()
        image.src = `data:image/png;base64,${png}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d')
        if (!context) throw new Error('no canvas')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height)
      }),
    )
    if (!a || !b || a.width !== b.width || a.height !== b.height) return 1
    let total = 0
    for (let i = 0; i < a.data.length; i += 4) {
      total += Math.max(
        Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0)),
        Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0)),
        Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0)),
      )
    }
    return total / (a.width * a.height * 255)
  }, shots)
}

/** The widest the live number got, against its box, over one change. */
const widestDuring = (page: Page, change: () => Promise<void>) =>
  page
    .evaluate(() => {
      const box = document.querySelector('[data-testid="live"]')
      const number = box?.querySelector('.an-root')
      if (!box || !number) throw new Error('no number')
      const state = window as typeof window & { overflow?: number }
      state.overflow = Number.NEGATIVE_INFINITY
      const sample = () => {
        const over =
          number.getBoundingClientRect().right -
          box.getBoundingClientRect().right
        state.overflow = Math.max(state.overflow ?? over, over)
        requestAnimationFrame(sample)
      }
      sample()
    })
    .then(change)
    .then(() => settle(page))
    .then(() =>
      page.evaluate(
        () => (window as typeof window & { overflow?: number }).overflow ?? 0,
      ),
    )

test('nothing animates on the first render', async ({ page }) => {
  await open(page, 'start=42')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await expect(live(page).locator('[data-animating]')).toHaveCount(0)
})

test('screen readers get the plain value and none of the animated pieces', async ({
  page,
}) => {
  await open(page, 'start=109')
  await set(page, 110)
  await expect(live(page).locator('.an-sr-only')).toHaveText('110')
  await expect(
    live(page).locator('.an-root > [aria-hidden="true"]'),
  ).toHaveCount(1)
  expect(await live(page).locator('.an-root').ariaSnapshot()).toContain('110')
  expect(await live(page).locator('.an-root').ariaSnapshot()).not.toContain(
    '109',
  )
})

for (const variant of VARIANTS) {
  test.describe(variant, () => {
    test('a change animates only the digit that changed', async ({ page }) => {
      await open(page, `variant=${variant}&start=18&duration=600`)
      await set(page, 19)
      await expect(live(page).locator('[data-animating]')).toHaveCount(1)
      expect(await running(page)).toBeGreaterThan(0)
      await settle(page)
      await expect(live(page).locator('.an-sr-only')).toHaveText('19')
    })

    test('a settled change looks like a number that loaded with the value', async ({
      page,
    }) => {
      await open(page, `variant=${variant}&start=8&duration=200`)
      for (const value of [9, 10, 11, 9, 100, 7]) {
        await set(page, value)
        await settle(page)
        await expect(digits(live(page))).toHaveCount(String(value).length)
        expect(await width(live(page).locator('.an-root'))).toBeCloseTo(
          await width(loaded(page).locator('.an-root')),
          0,
        )
        expect(await difference(page), `after ${value}`).toBeLessThan(0.03)
      }
    })

    test('changes that land mid-animation end on the last value', async ({
      page,
    }) => {
      await open(page, `variant=${variant}&start=9&duration=400`)
      for (const value of [10, 9, 10, 11, 8]) await set(page, value)
      await settle(page)
      await expect(live(page).locator('.an-sr-only')).toHaveText('8')
      await expect(digits(live(page))).toHaveCount(1)
      expect(await difference(page)).toBeLessThan(0.03)
    })

    test('fit keeps the number inside its box, during a change too', async ({
      page,
    }) => {
      await open(page, `variant=${variant}&fit=260&start=99999&duration=300`)
      const number = live(page).locator('.an-root')
      expect(await width(number)).toBeLessThanOrEqual(260)
      const growing = await widestDuring(page, () => set(page, 100000))
      expect(growing).toBeLessThanOrEqual(0.5)
      const shrinking = await widestDuring(page, () => set(page, 99999))
      expect(shrinking).toBeLessThanOrEqual(0.5)
    })

    test('reduced motion swaps the digits with no animation', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await open(page, `variant=${variant}&fit=260&start=99999`)
      await set(page, 100000)
      await expect(live(page).locator('.an-sr-only')).toHaveText('100000')
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
      await expect(live(page).locator('[data-animating]')).toHaveCount(0)
      await expect(digits(live(page))).toHaveCount(6)
    })

    test('no accessibility violations', async ({ page }) => {
      await open(page, `variant=${variant}&start=42`)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations).toEqual([])
    })
  })
}

test('fit sizes the number before the first paint, with no resize after', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const sizes: string[] = []
    Object.assign(window, { sizes })
    const sample = () => {
      const number = document.querySelector('[data-testid="live"] .an-root')
      if (number) sizes.push(getComputedStyle(number).fontSize)
      if (sizes.length < 20) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await open(page, 'fit=260&start=99999&duration=3000')
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as never as { sizes: string[] }).sizes.length,
      ),
    )
    .toBe(20)
  const sizes = await page.evaluate(
    () => (window as never as { sizes: string[] }).sizes,
  )
  expect(new Set(sizes).size).toBe(1)
  // Five digits of 0.69em in 260px.
  expect(Number.parseFloat(sizes[0] ?? '')).toBeCloseTo(260 / (5 * 0.69), 1)
})

test('fit never grows the number past the inherited size', async ({ page }) => {
  await open(page, 'fit=600&start=7')
  await expect(live(page).locator('.an-root')).toHaveCSS('font-size', '96px')
})

test('durationMs sets how long a change takes', async ({ page }) => {
  await open(page, 'start=1&duration=1234')
  await set(page, 2)
  const durations = await page.evaluate(() =>
    document.getAnimations().map((a) => a.effect?.getTiming().duration),
  )
  expect(durations.length).toBeGreaterThan(0)
  expect(new Set(durations)).toEqual(new Set([1234]))
})

test('negative numbers keep their sign through a change', async ({ page }) => {
  await open(page, 'start=1&duration=100')
  await set(page, -12)
  await settle(page)
  await expect(digits(live(page))).toHaveCount(3)
  expect(await difference(page)).toBeLessThan(0.03)
})
