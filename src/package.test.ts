import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..')

interface PackEntry {
  files: { path: string }[]
}

describe('the published package', () => {
  let files: string[] = []

  beforeAll(() => {
    execFileSync('bun', ['run', 'build'], { cwd: root, stdio: 'ignore' })
    const out = execFileSync('npm', ['pack', '--dry-run', '--json'], {
      cwd: root,
      encoding: 'utf8',
    })
    const [entry] = JSON.parse(out) as PackEntry[]
    files = entry?.files.map((f) => f.path) ?? []
  }, 120_000)

  it('ships the stylesheet, both module formats and their types', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'dist/styles.css',
        'dist/index.js',
        'dist/index.mjs',
        'dist/index.d.ts',
        'dist/index.d.mts',
        'package.json',
        'README.md',
        'LICENSE',
      ]),
    )
  })

  it('ships nothing from the source, tests or stories', () => {
    expect(
      files.filter((f) => /^(src|stories|docs|\.storybook)\//.test(f)),
    ).toEqual([])
  })

  it('resolves every export to a shipped file', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    const targets: string[] = []
    const walk = (node: unknown) => {
      if (typeof node === 'string') targets.push(node.replace(/^\.\//, ''))
      else if (node && typeof node === 'object')
        Object.values(node).forEach(walk)
    }
    walk(pkg.exports)
    for (const target of targets) expect(files).toContain(target)
  })

  it.each([
    ['dist/index.mjs', 'import "./styles.css";'],
    ['dist/index.js', 'require("./styles.css");'],
  ])('%s is a client module that links its stylesheet', (file, link) => {
    const code = readFileSync(join(root, file), 'utf8')
    expect(code.startsWith(`"use client";\n${link}`)).toBe(true)
  })

  it('uses the stable class names the stylesheet defines', () => {
    const css = readFileSync(join(root, 'dist/styles.css'), 'utf8')
    for (const name of ['an-root', 'an-flip', 'an-flap-top', 'an-sr-only'])
      expect(css).toContain(`.${name}`)
    expect(css).not.toMatch(/_[a-zA-Z0-9]{5,}\b.*\{/)
  })
})
