import clsx from 'clsx'
import { ArrowUpRight, Check, CircleAlert, Info, Lightbulb, RotateCcw, TriangleAlert, X } from 'lucide-react'
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { Button } from '@pms/components/ui'
import { RATE_PLANS, ROOM_TYPES } from '@pms/data/hotel'
import { Folio } from '@pms/features/NewReservation'
import { fmtDate, fmtMoney } from '@pms/lib/format'
import { depositDue, quote } from '@pms/lib/pricing'
import { pmsUrl } from '../lib/progress'
import type { Block } from '../types'

/** Tiny inline formatter: **bold**, *italic* and `code`. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**')) return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
        if (part.startsWith('`')) return <code key={i} className="rounded bg-mist-50 px-1 py-0.5 font-mono text-[0.85em] text-mist-800">{part.slice(1, -1)}</code>
        if (part.startsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>
        return <Fragment key={i}>{part}</Fragment>
      })}
    </>
  )
}

function Panel({ label, icon, children, done }: { label: string; icon: ReactNode; children: ReactNode; done?: boolean }) {
  return (
    <div className={clsx('rounded-2xl border bg-white p-5 transition', done ? 'border-sage-200' : 'border-mist-200 shadow-sm shadow-mist-700/5')}>
      <p className={clsx('mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider', done ? 'text-sage-600' : 'text-mist-600')}>
        {done ? <Check className="size-3.5" /> : icon} {label}
      </p>
      {children}
    </div>
  )
}

function Feedback({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className={clsx('fade-in mt-3 flex gap-2 rounded-xl px-3.5 py-2.5 text-sm', ok ? 'bg-sage-50 text-sage-800' : 'bg-amber-50 text-amber-900')}>
      {ok ? <Check className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
      <div>{children}</div>
    </div>
  )
}

export function BlockView({ block, onAttempt, done }: { block: Block; onAttempt: () => void; done: boolean }) {
  switch (block.kind) {
    case 'text':
      return <p className="text-[15px] leading-relaxed text-ink/85"><Rich text={block.body} /></p>
    case 'callout': {
      const Icon = block.tone === 'tip' ? Lightbulb : block.tone === 'warn' ? TriangleAlert : Info
      return (
        <div className={clsx('flex gap-3 rounded-2xl border p-4', block.tone === 'tip' && 'border-sage-200 bg-sage-50', block.tone === 'warn' && 'border-amber-200 bg-amber-50', block.tone === 'info' && 'border-mist-200 bg-mist-50')}>
          <Icon className={clsx('mt-0.5 size-5 shrink-0', block.tone === 'tip' && 'text-sage-600', block.tone === 'warn' && 'text-amber-600', block.tone === 'info' && 'text-mist-600')} />
          <div className="text-sm leading-relaxed">
            <p className="font-semibold">{block.title}</p>
            <p className="mt-0.5 text-ink/80"><Rich text={block.body} /></p>
          </div>
        </div>
      )
    }
    case 'steps':
      return (
        <ol className="space-y-2.5">
          {block.items.map((s, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-mist-100 text-xs font-semibold text-mist-700">{i + 1}</span>
              <span className="text-ink/85"><Rich text={s} /></span>
            </li>
          ))}
        </ol>
      )
    case 'table':
      return (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs text-muted">
              <tr>{block.head.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {block.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j} className={clsx('px-4 py-2.5', j === 0 && 'font-medium')}><Rich text={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'check':
      return <CheckBlock q={block.q} onAttempt={onAttempt} done={done} />
    case 'order':
      return <OrderBlock prompt={block.prompt} items={block.items} onAttempt={onAttempt} done={done} />
    case 'scenario':
      return <ScenarioBlock prompt={block.prompt} options={block.options} onAttempt={onAttempt} done={done} />
    case 'folio':
      return <FolioBlock block={block} onAttempt={onAttempt} done={done} />
    case 'numeric':
      return <NumericBlock block={block} onAttempt={onAttempt} done={done} />
    case 'sandbox':
      return (
        <a href={pmsUrl(block.view)} target="_blank" rel="noreferrer" onClick={onAttempt} className="group flex items-center gap-4 rounded-2xl border border-dashed border-mist-300 bg-gradient-to-r from-mist-50 to-sage-50 p-4 transition hover:border-mist-400">
          <img src="./favicon.svg" alt="" className="size-10" />
          <div className="flex-1">
            <p className="text-sm font-semibold">{block.title}</p>
            <p className="text-sm text-muted">{block.body}</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-medium text-mist-700 group-hover:underline">Open PMS <ArrowUpRight className="size-4" /></span>
        </a>
      )
  }
}

function CheckBlock({ q, onAttempt, done }: { q: { prompt: string; options: string[]; answer: number; explain: string }; onAttempt: () => void; done: boolean }) {
  const [pick, setPick] = useState<number | null>(null)
  return (
    <Panel label="Quick check" icon={<Lightbulb className="size-3.5" />} done={done && pick === null}>
      <p className="font-medium">{q.prompt}</p>
      <div className="mt-3 grid gap-2">
        {q.options.map((o, i) => {
          const chosen = pick === i
          const show = pick !== null
          return (
            <button
              key={i}
              disabled={show}
              onClick={() => {
                setPick(i)
                onAttempt()
              }}
              className={clsx(
                'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition',
                !show && 'border-line hover:border-mist-300 hover:bg-mist-50',
                show && i === q.answer && 'border-sage-300 bg-sage-50',
                show && chosen && i !== q.answer && 'border-amber-300 bg-amber-50',
                show && !chosen && i !== q.answer && 'border-line opacity-60',
              )}
            >
              <span className={clsx('flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold', show && i === q.answer ? 'border-sage-500 bg-sage-500 text-white' : 'border-line')}>
                {show && i === q.answer ? <Check className="size-3" /> : String.fromCharCode(65 + i)}
              </span>
              {o}
            </button>
          )
        })}
      </div>
      {pick !== null && (
        <Feedback ok={pick === q.answer}>
          <strong>{pick === q.answer ? 'Nice.' : 'Not quite.'}</strong> {q.explain}
          {pick !== q.answer && <button className="ml-2 underline" onClick={() => setPick(null)}>Try again</button>}
        </Feedback>
      )}
    </Panel>
  )
}

function shuffle<T>(xs: T[], seed: number) {
  const a = [...xs]
  let s = seed
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  // never show it already solved
  return a.join('|') === xs.join('|') ? [...a.slice(1), a[0]] : a
}

function OrderBlock({ prompt, items, onAttempt, done }: { prompt: string; items: string[]; onAttempt: () => void; done: boolean }) {
  const pool = useMemo(() => shuffle(items, prompt.length * 31 + items.length), [items, prompt])
  const [seq, setSeq] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const correct = seq.every((s, i) => s === items[i])
  const complete = seq.length === items.length
  return (
    <Panel label="Put it in order" icon={<RotateCcw className="size-3.5" />} done={done && !checked && seq.length === 0}>
      <p className="font-medium">{prompt}</p>
      <p className="mt-0.5 text-xs text-muted">Tap the items in order.</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          {pool.map((it) => {
            const used = seq.includes(it)
            return (
              <button key={it} disabled={used || checked} onClick={() => setSeq([...seq, it])} className={clsx('block w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition', used ? 'border-dashed border-line text-muted/50' : 'border-line bg-white hover:border-mist-300 hover:bg-mist-50')}>
                {it}
              </button>
            )
          })}
        </div>
        <ol className="space-y-2">
          {items.map((_, i) => {
            const v = seq[i]
            const ok = checked && v === items[i]
            const bad = checked && v !== items[i]
            return (
              <li key={i} className={clsx('flex min-h-[42px] items-center gap-3 rounded-xl border px-3.5 py-2 text-sm', !v && 'border-dashed border-line bg-paper', v && !checked && 'border-mist-200 bg-mist-50', ok && 'border-sage-300 bg-sage-50', bad && 'border-amber-300 bg-amber-50')}>
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-muted ring-1 ring-line">{i + 1}</span>
                {v ?? <span className="text-muted/60">…</span>}
              </li>
            )
          })}
        </ol>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="primary" disabled={!complete || checked} onClick={() => { setChecked(true); onAttempt() }}>Check order</Button>
        <Button size="sm" variant="ghost" onClick={() => { setSeq([]); setChecked(false) }}><RotateCcw className="size-3.5" /> Reset</Button>
      </div>
      {checked && <Feedback ok={correct}>{correct ? 'Perfect order.' : <>Close. The right order is: {items.map((x, i) => `${i + 1}. ${x}`).join(' → ')}</>}</Feedback>}
    </Panel>
  )
}

function ScenarioBlock({ prompt, options, onAttempt, done }: { prompt: string; options: { text: string; correct: boolean; feedback: string }[]; onAttempt: () => void; done: boolean }) {
  const [tried, setTried] = useState<number[]>([])
  const solved = tried.some((i) => options[i].correct)
  return (
    <Panel label="What would you do?" icon={<Info className="size-3.5" />} done={done && tried.length === 0}>
      <p className="font-medium">{prompt}</p>
      <div className="mt-3 space-y-2">
        {options.map((o, i) => {
          const t = tried.includes(i)
          return (
            <div key={i}>
              <button
                disabled={t || solved}
                onClick={() => {
                  setTried([...tried, i])
                  onAttempt()
                }}
                className={clsx('w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition', !t && !solved && 'border-line hover:border-mist-300 hover:bg-mist-50', !t && solved && 'border-line opacity-50', t && o.correct && 'border-sage-300 bg-sage-50', t && !o.correct && 'border-amber-300 bg-amber-50')}
              >
                {t && (o.correct ? <Check className="mr-1.5 inline size-4 text-sage-600" /> : <X className="mr-1.5 inline size-4 text-amber-600" />)}
                {o.text}
              </button>
              {t && <p className={clsx('fade-in mt-1.5 px-3.5 text-sm', o.correct ? 'text-sage-800' : 'text-amber-900')}>{o.feedback}</p>}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function FolioBlock({ block, onAttempt, done }: { block: Extract<Block, { kind: 'folio' }>; onAttempt: () => void; done: boolean }) {
  const q = quote(block.stay)
  const target = block.ask === 'total' ? q.total : depositDue(q, 'first', block.stay.ratePlan)
  const [value, setValue] = useState('')
  const [result, setResult] = useState<null | boolean>(null)
  const [reveal, setReveal] = useState(false)
  const check = () => {
    const n = Number(value.replace(/[$,\s]/g, ''))
    setResult(Math.abs(n - target) <= 0.05)
    onAttempt()
  }
  return (
    <Panel label="Folio practice · checked by the PMS pricing engine" icon={<Lightbulb className="size-3.5" />} done={done && result === null}>
      <p className="font-medium">{block.prompt}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
        <span className="rounded-full bg-paper px-2 py-0.5">{ROOM_TYPES[block.stay.roomTypeId].name}</span>
        <span className="rounded-full bg-paper px-2 py-0.5">{fmtDate(block.stay.checkIn, 'EEE MMM d')} → {fmtDate(block.stay.checkOut, 'EEE MMM d')}</span>
        <span className="rounded-full bg-paper px-2 py-0.5">{block.stay.adults} adults</span>
        <span className="rounded-full bg-paper px-2 py-0.5">{RATE_PLANS[block.stay.ratePlan].name}</span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="relative w-48">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => { setValue(e.target.value); setResult(null) }}
            onKeyDown={(e) => e.key === 'Enter' && value && check()}
            placeholder="0.00"
            className="h-10 w-full rounded-lg border border-line bg-white pl-7 pr-3 text-sm tabular-nums outline-none focus:border-mist-400 focus:ring-4 focus:ring-mist-100"
          />
        </div>
        <Button size="md" variant="primary" disabled={!value} onClick={check}>Check</Button>
        <Button size="md" variant="ghost" onClick={() => { setReveal(!reveal); onAttempt() }}>{reveal ? 'Hide' : 'Show'} working</Button>
      </div>
      {result !== null && (
        <Feedback ok={result}>
          {result ? <>Spot on: <strong>{fmtMoney(target)}</strong>. That’s exactly what the PMS charges.</> : <>Not quite. Check the weekend nights, the fees, and that tax applies to room nights <em>plus</em> fees.</>}
        </Feedback>
      )}
      {reveal && (
        <div className="fade-in mt-4 rounded-xl border border-line bg-paper/60 p-4">
          <Folio q={q} />
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-sm font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{fmtMoney(q.total)}</span>
          </div>
          {block.ask === 'deposit' && (
            <div className="mt-1 flex justify-between text-sm">
              <span className="text-muted">First-night deposit (first night × 1.151)</span>
              <span className="font-semibold tabular-nums">{fmtMoney(target)}</span>
            </div>
          )}
        </div>
      )}
    </Panel>
  )
}

function NumericBlock({ block, onAttempt, done }: { block: Extract<Block, { kind: 'numeric' }>; onAttempt: () => void; done: boolean }) {
  const [value, setValue] = useState('')
  const [reveal, setReveal] = useState(false)
  const [result, setResult] = useState<null | boolean>(null)
  const check = () => {
    const n = Number(value.replace(/[$,%\s]/g, ''))
    setResult(Math.abs(n - block.answer) <= block.tolerance)
    onAttempt()
  }
  return (
    <Panel label="Work it out" icon={<Lightbulb className="size-3.5" />} done={done && result === null}>
      <p className="font-medium">{block.prompt}</p>
      <div className="mt-3 flex items-center gap-2">
        <div className="relative w-48">
          {block.prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">{block.prefix}</span>}
          <input inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value); setResult(null) }} onKeyDown={(e) => e.key === 'Enter' && value && check()} placeholder="0.00" className={clsx('h-10 w-full rounded-lg border border-line bg-white pr-3 text-sm tabular-nums outline-none focus:border-mist-400 focus:ring-4 focus:ring-mist-100', block.prefix ? 'pl-7' : 'pl-3')} />
        </div>
        <Button variant="primary" disabled={!value} onClick={check}>Check</Button>
      </div>
      {result !== null && (
        <Feedback ok={result}>
          {result ? <><strong>Correct.</strong> {block.explain}</> : reveal ? <><strong>Answer:</strong> {block.explain}</> : <><strong>Not quite.</strong> Check the formula table above. <button className="underline" onClick={() => setReveal(true)}>Show the answer</button></>}
        </Feedback>
      )}
    </Panel>
  )
}
