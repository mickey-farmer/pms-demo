import clsx from 'clsx'
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@pms/components/ui'
import { BADGE_BY_ID, LESSON_BY_ID, MODULE_BY_ID, PATH_BY_ID, QUESTION_BY_ID } from '../data/curriculum'
import { go } from '../lib/router'
import { MODULE_PASS, useAcademy } from '../store'
import { Medal } from '../components/bits'

export function QuizPage({ quizKey }: { quizKey: string }) {
  const { p, recordQuiz } = useAcademy()
  const isCert = quizKey.startsWith('cert:')
  const path = isCert ? PATH_BY_ID[quizKey.slice(5)] : undefined
  const mod = isCert ? undefined : MODULE_BY_ID[quizKey]
  const ids = isCert ? path!.certification!.questions : mod?.quiz ?? []
  const pass = isCert ? path!.certification!.passMark : MODULE_PASS
  const title = isCert ? path!.certification!.title : `${mod?.title} quiz`

  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [answers, setAnswers] = useState<{ id: string; correct: boolean }[]>([])
  const [result, setResult] = useState<{ score: number; earned: string[] } | null>(null)

  if (!ids.length) return <p className="p-8">Quiz not found.</p>
  const locked = isCert && !path!.modules.every((m) => p.quizzes[m]?.passedAt)
  if (locked) {
    return (
      <div className="px-4 py-5 sm:px-8 sm:py-6">
        <button onClick={() => go({ name: 'path' })} className="flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back to path</button>
        <p className="mt-6 text-lg font-semibold">The certification unlocks once every module quiz is passed.</p>
      </div>
    )
  }

  const q = QUESTION_BY_ID[ids[i]]
  const restart = () => { setI(0); setPick(null); setSubmitted(false); setAnswers([]); setResult(null) }

  function submit() {
    if (pick === null) return
    setSubmitted(true)
    setAnswers((a) => [...a, { id: q.id, correct: pick === q.answer }])
  }
  function next() {
    if (i < ids.length - 1) {
      setI(i + 1)
      setPick(null)
      setSubmitted(false)
      return
    }
    const score = answers.filter((a) => a.correct).length / ids.length
    setResult({ score, earned: recordQuiz(quizKey, score, answers) })
  }

  if (result) {
    const passed = result.score >= pass
    const missed = answers.filter((a) => !a.correct).map((a) => QUESTION_BY_ID[a.id])
    const reviewLessons = [...new Set(missed.map((m) => m.lessonId))]
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 text-center sm:px-8 sm:py-10">
        <div className={clsx('mx-auto flex size-20 items-center justify-center rounded-full text-3xl font-semibold tabular-nums', passed ? 'bg-sage-100 text-sage-700' : 'bg-amber-50 text-amber-700')}>
          {Math.round(result.score * 100)}%
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold">{passed ? (isCert ? 'You’re certified!' : 'Module passed!') : 'Almost there'}</h1>
        <p className="mt-1 text-muted">
          {answers.filter((a) => a.correct).length} of {ids.length} correct · {Math.round(pass * 100)}% needed to pass
        </p>

        {result.earned.length > 0 && (
          <div className="pop-in mx-auto mt-6 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-sage-200 bg-gradient-to-b from-sage-50 to-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">Badge earned</p>
            <div className="flex gap-4">{result.earned.map((b) => <Medal key={b} id={b} earned size="lg" shine />)}</div>
            {result.earned.map((b) => <p key={b} className="font-semibold">{BADGE_BY_ID[b].name}</p>)}
          </div>
        )}

        {reviewLessons.length > 0 && (
          <div className="mt-6 rounded-2xl border border-line bg-white p-4 text-left">
            <p className="text-sm font-semibold">Worth a second look</p>
            <ul className="mt-2 space-y-1">
              {reviewLessons.map((l) => (
                <li key={l}><button onClick={() => go({ name: 'lesson', id: l })} className="text-sm text-mist-700 hover:underline">{LESSON_BY_ID[l].title} →</button></li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          {!passed && <Button onClick={restart}><RotateCcw className="size-4" /> Try again</Button>}
          {passed && isCert && <Button variant="sage" onClick={() => go({ name: 'cert', pathId: path!.id })}>View certificate</Button>}
          <Button variant={passed && !isCert ? 'sage' : 'secondary'} onClick={() => go({ name: 'path' })}>Back to path</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 sm:px-8 sm:py-6">
      <button onClick={() => go({ name: 'path' })} className="flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back to path</button>
      <div className="mt-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        <span className="text-sm tabular-nums text-muted">{i + 1} / {ids.length}</span>
      </div>
      <div className="mt-3 flex gap-1">
        {ids.map((_, k) => (
          <span key={k} className={clsx('h-1.5 flex-1 rounded-full', k < answers.length ? (answers[k].correct ? 'bg-sage-400' : 'bg-amber-400') : k === i ? 'bg-mist-400' : 'bg-mist-100')} />
        ))}
      </div>

      <div key={q.id} className="pop-in mt-6 rounded-2xl border border-line bg-white p-6">
        <p className="text-lg font-medium">{q.prompt}</p>
        <div className="mt-4 space-y-2">
          {q.options.map((o, k) => (
            <button
              key={k}
              disabled={submitted}
              onClick={() => setPick(k)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition',
                !submitted && pick === k && 'border-mist-400 bg-mist-50 ring-4 ring-mist-100',
                !submitted && pick !== k && 'border-line hover:border-mist-300',
                submitted && k === q.answer && 'border-sage-300 bg-sage-50',
                submitted && pick === k && k !== q.answer && 'border-amber-300 bg-amber-50',
                submitted && pick !== k && k !== q.answer && 'border-line opacity-50',
              )}
            >
              <span className={clsx('flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold', submitted && k === q.answer ? 'border-sage-500 bg-sage-500 text-white' : submitted && pick === k ? 'border-amber-400 bg-amber-400 text-white' : 'border-line')}>
                {submitted && k === q.answer ? <Check className="size-3.5" /> : submitted && pick === k ? <X className="size-3.5" /> : String.fromCharCode(65 + k)}
              </span>
              {o}
            </button>
          ))}
        </div>
        {submitted && (
          <div className={clsx('fade-in mt-4 rounded-xl px-4 py-3 text-sm', pick === q.answer ? 'bg-sage-50 text-sage-800' : 'bg-amber-50 text-amber-900')}>
            <strong>{pick === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explain}{' '}
            {pick !== q.answer && <span className="text-xs">Covered in “{LESSON_BY_ID[q.lessonId].title}”.</span>}
          </div>
        )}
      </div>
      <div className="mt-4 flex justify-end">
        {!submitted ? (
          <Button variant="primary" disabled={pick === null} onClick={submit}>Check answer</Button>
        ) : (
          <Button variant="primary" onClick={next}>{i < ids.length - 1 ? <>Next question <ArrowRight className="size-4" /></> : 'See results'}</Button>
        )}
      </div>
    </div>
  )
}
