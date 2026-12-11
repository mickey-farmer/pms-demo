import clsx from 'clsx'
import { Award, BarChart3, BookOpenCheck, ExternalLink, FileCheck2, GraduationCap, Home as HomeIcon, Menu, RotateCcw, Users, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useToast } from '@pms/components/Toast'
import { DRAFTS } from './data/team'
import { PATH_BY_ID } from './data/curriculum'
import { go, href, isTrainerRoute, useRoute, type Route } from './lib/router'
import { pathStats, pmsUrl } from './lib/progress'
import { useAcademy } from './store'
import { Ring } from './components/bits'
import { Home } from './pages/Home'
import { PathPage } from './pages/PathPage'
import { LessonPage } from './pages/LessonPage'
import { QuizPage } from './pages/QuizPage'
import { CertPage } from './pages/CertPage'
import { BadgesPage } from './pages/BadgesPage'
import { TeamPage } from './pages/trainer/TeamPage'
import { InsightsPage } from './pages/trainer/InsightsPage'
import { ContentPage } from './pages/trainer/ContentPage'
import { LivePage } from './pages/trainer/LivePage'

type NavItem = { route: Route; label: string; icon: typeof HomeIcon; match: Route['name'][]; count?: number }

export default function App() {
  const route = useRoute()
  const { p, reset } = useAcademy()
  const toast = useToast()
  const trainer = isTrainerRoute(route)
  const path = PATH_BY_ID[p.pathId]
  const st = pathStats(p, path)
  const pending = DRAFTS.filter((d) => !p.reviews[d.id]).length
  const [menu, setMenu] = useState(false)
  // Close the phone menu whenever the page changes.
  useEffect(() => setMenu(false), [route])

  const learnerNav: NavItem[] = [
    { route: { name: 'home' }, label: 'Home', icon: HomeIcon, match: ['home'] },
    { route: { name: 'path' }, label: 'My path', icon: GraduationCap, match: ['path', 'lesson', 'quiz', 'cert'] },
    { route: { name: 'badges' }, label: 'Badges', icon: Award, match: ['badges'] },
  ]
  const trainerNav: NavItem[] = [
    { route: { name: 'team' }, label: 'Team progress', icon: Users, match: ['team'] },
    { route: { name: 'insights' }, label: 'Insights', icon: BarChart3, match: ['insights'] },
    { route: { name: 'content' }, label: 'Content ops', icon: FileCheck2, match: ['content'], count: pending },
    { route: { name: 'live' }, label: 'Live clinics', icon: Video, match: ['live'] },
  ]
  const nav = trainer ? trainerNav : learnerNav

  // Onboarding takes the whole screen.
  if (!p.name && !trainer) return <main className="h-full overflow-y-auto"><Home /></main>

  return (
    <div className="flex h-full">
      {menu && <div className="fade-in fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setMenu(false)} />}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-4 py-5 transition-transform print:hidden lg:static lg:w-60 lg:translate-x-0 lg:bg-white/70',
          menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-2.5 px-2">
          <img src="./favicon.svg" alt="" className="size-9" />
          <div className="leading-tight">
            <p className="font-display text-[17px] font-semibold">Front Desk Academy</p>
            <p className="text-[11px] text-muted">Tidewater learning</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-lg bg-mist-50 p-1 text-sm">
          {(['Learner', 'Trainer'] as const).map((m) => {
            const on = (m === 'Trainer') === trainer
            return (
              <button key={m} onClick={() => go(m === 'Trainer' ? { name: 'team' } : { name: 'home' })}
                className={clsx('rounded-md py-1.5 font-medium transition', on ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink')}>
                {m}
              </button>
            )
          })}
        </div>

        {!trainer && p.name && (
          <a href={href({ name: 'path' })} className="mt-4 flex items-center gap-3 rounded-xl bg-gradient-to-br from-sage-50 to-mist-50 p-3">
            <Ring value={st.pct} size={44} stroke={5}><span className="text-[11px] font-semibold tabular-nums">{Math.round(st.pct * 100)}%</span></Ring>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">{path.role}</p>
              <p className="text-xs text-muted">{st.done}/{st.lessons.length} lessons · {st.modulesPassed}/{path.modules.length} quizzes</p>
            </div>
          </a>
        )}

        <nav className="mt-5 space-y-0.5">
          {nav.map((n) => {
            const on = n.match.includes(route.name)
            return (
              <a key={n.label} href={href(n.route)}
                className={clsx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition', on ? 'bg-mist-100/80 font-medium text-mist-800' : 'text-ink/70 hover:bg-mist-50 hover:text-ink')}>
                <n.icon className={clsx('size-[18px]', on ? 'text-mist-600' : 'text-muted')} />
                {n.label}
                {!!n.count && <span className="ml-auto rounded-full bg-mist-600 px-1.5 text-[11px] font-semibold text-white">{n.count}</span>}
              </a>
            )
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <a href={pmsUrl()} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted hover:bg-mist-50 hover:text-ink">
            <BookOpenCheck className="size-3.5" /> Open Tidewater PMS <ExternalLink className="ml-auto size-3" />
          </a>
          <button
            onClick={() => {
              if (!confirm('Reset all Academy progress? This clears your name, badges and certificate.')) return
              reset()
              go({ name: 'home' })
              toast({ tone: 'info', title: 'Progress reset', body: 'Start fresh from onboarding.' })
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted hover:bg-mist-50 hover:text-ink"
          >
            <RotateCcw className="size-3.5" /> Reset my progress
          </button>
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-sage-600 text-xs font-semibold text-white">
              {trainer ? 'TR' : (p.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium">{trainer ? 'Training team' : p.name}</p>
              <p className="text-[11px] text-muted">{trainer ? 'Enablement' : path.role}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white/80 px-3 backdrop-blur lg:hidden print:hidden">
        <button onClick={() => setMenu(true)} className="-ml-1 rounded-lg p-2 hover:bg-mist-50" aria-label="Open menu"><Menu className="size-5" /></button>
        <img src="./favicon.svg" alt="" className="size-7" />
        <p className="font-display text-[16px] font-semibold">Front Desk Academy</p>
        {!trainer && p.name && (
          <a href={href({ name: 'path' })} className="ml-auto flex items-center gap-1.5 text-xs font-medium text-sage-700">
            <Ring value={st.pct} size={28} stroke={4} />{Math.round(st.pct * 100)}%
          </a>
        )}
        {trainer && <span className="ml-auto rounded-full bg-mist-100 px-2 py-0.5 text-xs font-medium text-mist-700">Trainer</span>}
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div key={JSON.stringify(route)} className="fade-in mx-auto max-w-7xl">
          {route.name === 'home' && <Home />}
          {route.name === 'path' && <PathPage />}
          {route.name === 'lesson' && <LessonPage id={route.id} />}
          {route.name === 'quiz' && <QuizPage quizKey={route.key} />}
          {route.name === 'cert' && <CertPage pathId={route.pathId} />}
          {route.name === 'badges' && <BadgesPage />}
          {route.name === 'team' && <TeamPage />}
          {route.name === 'insights' && <InsightsPage />}
          {route.name === 'content' && <ContentPage />}
          {route.name === 'live' && <LivePage />}
        </div>
      </main>
      </div>
    </div>
  )
}
