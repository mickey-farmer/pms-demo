import clsx from 'clsx'
import { CalendarPlus, Globe2, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Card } from '@pms/components/ui'
import { useToast } from '@pms/components/Toast'
import { CLINICS, PROPERTIES } from '../../data/team'
import { PageHead, localTime } from './shared'

/** Local hour at a property, used to mark sessions that land outside a sensible working window. */
function localHour(iso: string, tz: string) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(iso)))
}

export function LivePage() {
  const toast = useToast()
  const [mine, setMine] = useState<Record<string, boolean>>({})
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <PageHead
        title="Live clinics"
        sub="Short, hands-on problem-solving sessions, scheduled in rotation so every property gets one inside its working day, and run in the local language where we have a host."
      />

      <div className="space-y-4">
        {CLINICS.map((c) => {
          const seatsLeft = c.seats - c.booked - (mine[c.id] ? 1 : 0)
          return (
            <Card key={c.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-mist-50 px-1.5 py-0.5 text-xs font-semibold text-mist-700">{c.lang}</span>
                    <p className="font-semibold">{c.title}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    Hosted by {c.host} · {c.minutes} min · {localTime(c.startUTC, tz, true)} your time
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-xs text-muted"><Users className="size-3.5" /> {seatsLeft} seats left</span>
                  <Button
                    size="sm"
                    variant={mine[c.id] ? 'secondary' : 'primary'}
                    onClick={() => {
                      setMine((m) => ({ ...m, [c.id]: !m[c.id] }))
                      if (!mine[c.id]) toast({ tone: 'success', title: 'Seat saved', body: `${c.title} · a calendar invite is on its way.` })
                    }}
                  >
                    <CalendarPlus className="size-3.5" /> {mine[c.id] ? 'Booked' : 'Save my seat'}
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {PROPERTIES.map((pr) => {
                  const h = localHour(c.startUTC, pr.tz)
                  const ok = h >= 7 && h <= 20
                  return (
                    <div key={pr.id} className={clsx('rounded-lg px-2.5 py-2 text-xs', ok ? 'bg-sage-50' : 'bg-stone-100 text-muted')}>
                      <p className="truncate font-medium">{pr.name}</p>
                      <p className="tabular-nums">{localTime(c.startUTC, pr.tz, true)}</p>
                      {!ok && <p className="text-[11px]">Outside shift · recording</p>}
                    </div>
                  )
                })}
              </div>
            </Card>
          )
        })}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted"><Globe2 className="size-3.5" /> Times are converted from UTC for each property. Anyone outside a session’s window gets the recording and a written recap.</p>
    </div>
  )
}
