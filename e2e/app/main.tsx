import {
  AnimatedNumber,
  type AnimatedNumberVariant,
} from '@present-day/animated-number'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const params = new URLSearchParams(window.location.search)
const variant = (params.get('variant') ?? 'fade') as AnimatedNumberVariant
const fit = params.get('fit')
const duration = params.get('duration')
const durationMs = duration ? Number(duration) : undefined

function App() {
  const [value, setValue] = useState(Number(params.get('start') ?? 8))
  const [draft, setDraft] = useState('')
  return (
    <>
      <h1>Animated number</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setValue(Number(draft))
        }}
      >
        <label>
          Value{' '}
          <input value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button type="submit">Set</button>
        <button type="button" onClick={() => setValue((n) => n + 1)}>
          Add one
        </button>
        <button type="button" onClick={() => setValue((n) => n - 1)}>
          Take one
        </button>
      </form>
      <div
        className="numbers"
        data-fit={fit ? '' : undefined}
        style={fit ? { width: Number(fit) } : undefined}
      >
        <div data-testid="live">
          <AnimatedNumber
            value={value}
            variant={variant}
            durationMs={durationMs}
            fit={!!fit}
          />
        </div>
        {/* Remounted for each value, so it always shows a number that loaded with it. */}
        <div data-testid="loaded">
          <AnimatedNumber
            key={value}
            value={value}
            variant={variant}
            durationMs={durationMs}
            fit={!!fit}
          />
        </div>
      </div>
    </>
  )
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
