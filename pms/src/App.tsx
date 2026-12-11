import clsx from 'clsx'
import { BedDouble, CalendarDays, Command, LayoutDashboard, ListChecks, Plus, RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { CommandPalette } from './components/CommandPalette'
import { useToast } from './components/Toast'
import { Button, Kbd } from './components/ui'
import { HOTEL, ROOMS } from './data/hotel'
import { NewReservation, type BookingDraft } from './features/NewReservation'
import { ReservationDrawer } from './features/ReservationDrawer'
import { CalendarPage } from './pages/CalendarPage'
import { Dashboard } from './pages/Dashboard'
import { ReservationsPage } from './pages/ReservationsPage'
import { RoomsPage } from './pages/RoomsPage'
import { useStore } from './store'

export type View = 'dashboard' | 'calendar' | 'reservations' | 'rooms'

const NAV: { id: View; label: string; icon: typeof CalendarDays }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'reservations', label: 'Reservations', icon: ListChecks },
  { id: 'rooms', label: 'Rooms', icon: BedDouble },
]

const viewFromHash = (): View => {
  const h = window.location.hash.replace('#/', '') as View
  return NAV.some((n) => n.id === h) ? h : 'dashboard'
}

export default function App() {
  const store = useStore()
  const toast = useToast()
  const [view, setView] = useState<View>(viewFromHash)
  const [draft, setDraft] = useState<BookingDraft | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [palette, setPalette] = useState(false)

  const nav = useCallback((v: View) => {
    setView(v)
    window.location.hash = `/${v}`
  }, [])
  const newRes = useCallback(() => setDraft({}), [])

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      } else if (!typing && !draft && !palette && e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        newRes()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [draft, palette, newRes])

  const inHouse = store.reservations.filter((r) => r.status === 'checked_in').length
  const arrivalsLeft = store.reservations.filter((r) => r.checkIn === store.today && r.status === 'confirmed').length

  return (
    <div className="flex h-full">
      {/* sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-white/70 px-4 py-5">
        <div className="flex items-center gap-2.5 px-2">
          <img src="./favicon.svg" alt="" className="size-9" />
          <div className="leading-tight">
            <p className="font-display text-[17px] font-semibold">Tidewater</p>
            <p className="text-[11px] text-muted">Property management</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-gradient-to-br from-sage-50 to-mist-50 p-3">
          <p className="text-sm font-semibold">{HOTEL.name}</p>
          <p className="text-xs text-muted">{HOTEL.city} · {ROOMS.length} rooms</p>
          <div className="mt-2 flex gap-3 text-xs">
            <span><b className="tabular-nums">{inHouse}</b> <span className="text-muted">in house</span></span>
            <span><b className="tabular-nums">{arrivalsLeft}</b> <span className="text-muted">arriving</span></span>
          </div>
        </div>

        <Button variant="primary" className="mt-5 w-full" onClick={newRes}>
          <Plus className="size-4" /> New reservation <Kbd>N</Kbd>
        </Button>

        <nav className="mt-5 space-y-0.5">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => nav(n.id)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition',
                view === n.id ? 'bg-mist-100/80 font-medium text-mist-800' : 'text-ink/70 hover:bg-mist-50 hover:text-ink',
              )}
            >
              <n.icon className={clsx('size-[18px]', view === n.id ? 'text-mist-600' : 'text-muted')} />
              {n.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <button
            onClick={() => {
              store.reset()
              toast({ tone: 'info', title: 'Demo data reset', body: 'Fresh bookings generated around today.' })
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted hover:bg-mist-50 hover:text-ink"
          >
            <RotateCcw className="size-3.5" /> Reset demo data
          </button>
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-sage-600 text-xs font-semibold text-white">FD</span>
            <div className="leading-tight">
              <p className="text-sm font-medium">Front desk</p>
              <p className="text-[11px] text-muted">Shift lead</p>
            </div>
          </div>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white/60 px-8 backdrop-blur">
          <button onClick={() => setPalette(true)} className="flex h-9 w-96 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm text-muted hover:border-mist-300">
            <Search className="size-4" />
            Search guests, codes, rooms…
            <span className="ml-auto flex items-center gap-0.5"><Kbd><Command className="inline size-3" /></Kbd><Kbd>K</Kbd></span>
          </button>
          <span className="ml-auto text-xs text-muted">Check-in {HOTEL.checkInTime} · Check-out {HOTEL.checkOutTime}</span>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          {view === 'dashboard' && <Dashboard onOpen={setOpenId} onNav={nav} />}
          {view === 'calendar' && <CalendarPage onBook={setDraft} onOpen={setOpenId} />}
          {view === 'reservations' && <ReservationsPage onOpen={setOpenId} />}
          {view === 'rooms' && <RoomsPage onOpen={setOpenId} onBook={(roomId) => setDraft({ roomId })} />}
        </main>
      </div>

      {draft && (
        <NewReservation
          draft={draft}
          onClose={() => setDraft(null)}
          onOpenReservation={(id) => {
            setDraft(null)
            setOpenId(id)
          }}
        />
      )}
      {openId && <ReservationDrawer id={openId} onClose={() => setOpenId(null)} />}
      {palette && <CommandPalette onClose={() => setPalette(false)} onNav={nav} onNew={newRes} onOpen={setOpenId} />}
    </div>
  )
}
