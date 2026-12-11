import clsx from 'clsx'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Avatar, Card } from '@pms/components/ui'
import { PATH_BY_ID, PATHS } from '../../data/curriculum'
import { PROPERTIES, PROPERTY_BY_ID, TEAM, type Learner } from '../../data/team'
import { pathStats } from '../../lib/progress'
import { useAcademy } from '../../store'
import { Bar, DemoNote, PageHead, Stat, localTime } from './shared'

function status(l: Learner) {
  if (l.certifiedAfterDays) return { label: `Certified in ${l.certifiedAfterDays}d`, cls: 'bg-sage-100 text-sage-700' }
  if (l.progress >= 1) return { label: 'Path complete', cls: 'bg-sage-100 text-sage-700' }
  if (l.lastActiveDaysAgo >= 5) return { label: 'Stalled · nudge', cls: 'bg-amber-100 text-amber-800' }
  if (l.avgScore > 0 && l.avgScore < 0.7) return { label: 'Needs support', cls: 'bg-rose-50 text-rose-700' }
  return { label: 'On track', cls: 'bg-mist-100 text-mist-700' }
}

export function TeamPage() {
  const { p } = useAcademy()
  const me = p.name
    ? (() => {
        const path = PATH_BY_ID[p.pathId]
        const s = pathStats(p, path)
        const scores = Object.values(p.quizzes).map((q) => q.best)
        const cert = p.certificates[p.pathId]
        const started = parseISO(p.startedAt)
        return {
          id: 'me', name: `${p.name} (you)`, pronouns: '', property: 'sh', pathId: p.pathId, progress: s.pct,
          avgScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
          startedDaysAgo: differenceInCalendarDays(new Date(), started), lastActiveDaysAgo: 0,
          certifiedAfterDays: cert ? Math.max(1, differenceInCalendarDays(parseISO(cert.date), started) + 1) : undefined,
        } satisfies Learner
      })()
    : null
  const rows = me ? [me, ...TEAM] : TEAM
  const certified = TEAM.filter((l) => l.certifiedAfterDays)
  const ttc = certified.reduce((s, l) => s + l.certifiedAfterDays!, 0) / certified.length
  const active = TEAM.filter((l) => l.lastActiveDaysAgo <= 2).length
  const scored = TEAM.filter((l) => l.avgScore > 0)
  const avg = scored.reduce((s, l) => s + l.avgScore, 0) / scored.length
  const now = new Date().toISOString()

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <PageHead title="Team progress" sub="One cohort across five properties and four languages. Time to competence is the headline number: days from first lesson to certification." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Time to competence" value={`${ttc.toFixed(1)}d`} hint="Avg. days to certification · target 14d" tone="sage" />
        <Stat label="Certified agents" value={`${certified.length}/${TEAM.filter((l) => l.pathId === 'fda').length}`} hint="On the Front Desk Agent path" />
        <Stat label="Active this week" value={`${active}/${TEAM.length}`} hint="Active in the last 2 days" />
        <Stat label="Avg. quiz score" value={`${Math.round(avg * 100)}%`} hint="Best attempt per quiz" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {PROPERTIES.map((pr) => {
          const n = TEAM.filter((l) => l.property === pr.id).length
          return (
            <Card key={pr.id} className="p-3">
              <p className="truncate text-sm font-semibold">{pr.name}</p>
              <p className="truncate text-xs text-muted">{pr.city}</p>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="tabular-nums text-mist-700">{localTime(now, pr.tz)} local</span>
                <span className="rounded bg-mist-50 px-1.5 py-0.5 font-medium">{pr.lang}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{n} learner{n === 1 ? '' : 's'}</p>
            </Card>
          )
        })}
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-mist-50/60 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">Learner</th>
              <th className="hidden px-4 py-2.5 font-medium md:table-cell">Property</th>
              <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Path</th>
              <th className="px-4 py-2.5 font-medium sm:w-48">Progress</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Avg. score</th>
              <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Last active</th>
              <th className="hidden px-4 py-2.5 font-medium md:table-cell">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((l) => {
              const st = status(l)
              const [first, last = ''] = l.name.split(' ')
              return (
                <tr key={l.id} className={clsx(l.id === 'me' && 'bg-sage-50/50')}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar first={first} last={last} className="size-8 text-xs max-sm:hidden" />
                      <div className="leading-tight">
                        <p className="font-medium">{l.name}</p>
                        {l.pronouns && <p className="text-xs text-muted">{l.pronouns}</p>}
                        <p className="text-xs text-muted md:hidden">{PROPERTY_BY_ID[l.property].name}</p>
                        <span className={clsx('mt-1 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium md:hidden', st.cls)}>{st.label}</span>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-2.5 text-muted md:table-cell">{PROPERTY_BY_ID[l.property].name}</td>
                  <td className="hidden px-4 py-2.5 lg:table-cell">{PATHS.find((x) => x.id === l.pathId)?.role}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2"><Bar value={l.progress} /><span className="w-9 text-right text-xs tabular-nums text-muted">{Math.round(l.progress * 100)}%</span></div>
                  </td>
                  <td className="hidden px-4 py-2.5 tabular-nums sm:table-cell">{l.avgScore ? `${Math.round(l.avgScore * 100)}%` : '–'}</td>
                  <td className="hidden px-4 py-2.5 text-muted lg:table-cell">{l.lastActiveDaysAgo === 0 ? 'Today' : `${l.lastActiveDaysAgo}d ago`}</td>
                  <td className="hidden px-4 py-2.5 md:table-cell"><span className={clsx('whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', st.cls)}>{st.label}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
      <DemoNote>Cohort data is sample data for the demo. Your own row is live: it updates as you work through the learner side.</DemoNote>
    </div>
  )
}
