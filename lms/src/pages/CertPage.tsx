import { format, parseISO } from 'date-fns'
import { ArrowLeft, Printer } from 'lucide-react'
import { Button } from '@pms/components/ui'
import { MODULE_BY_ID, PATH_BY_ID } from '../data/curriculum'
import { go } from '../lib/router'
import { useAcademy } from '../store'
import { Medal } from '../components/bits'

export function CertPage({ pathId }: { pathId: string }) {
  const { p } = useAcademy()
  const path = PATH_BY_ID[pathId]
  const cert = p.certificates[pathId]
  if (!path?.certification || !cert) {
    return (
      <div className="px-4 py-5 sm:px-8 sm:py-6">
        <button onClick={() => go({ name: 'path' })} className="flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back</button>
        <p className="mt-6 text-lg font-semibold">No certificate yet. Pass the assessment to earn one.</p>
      </div>
    )
  }
  return (
    <div className="px-4 py-5 sm:px-8 sm:py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => go({ name: 'path' })} className="flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Back to path</button>
        <Button onClick={() => window.print()}><Printer className="size-4" /> Print or save as PDF</Button>
      </div>
      <div id="certificate" className="pop-in relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl bg-white px-6 py-10 sm:aspect-[1.414] sm:p-14 shadow-2xl shadow-ink/10 ring-1 ring-line">
        <div className="absolute inset-4 rounded-2xl border-2 border-sage-200" />
        <div className="absolute -right-24 -top-24 size-80 rounded-full bg-mist-50" />
        <div className="absolute -bottom-28 -left-20 size-80 rounded-full bg-sage-50" />
        <div className="relative flex h-full flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <img src="./favicon.svg" alt="" className="size-8" />
            <span className="font-display text-lg font-semibold">Front Desk Academy</span>
          </div>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] sm:mt-10 text-sage-600">Certificate of achievement</p>
          <p className="mt-6 text-sm text-muted">This certifies that</p>
          <p className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">{p.name}</p>
          <p className="mt-5 max-w-lg text-sm text-muted sm:text-base">has shown practical skill in Tidewater PMS reservations, folios, arrivals, departures, guest communication and card security, and has earned the title</p>
          <p className="mt-3 font-display text-2xl font-semibold text-mist-800">{path.certification.title}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">{path.modules.map((m) => <Medal key={m} id={MODULE_BY_ID[m].badge} earned size="sm" />)}</div>
          <div className="mt-10 grid w-full gap-4 text-sm sm:mt-auto sm:grid-cols-3 sm:items-end sm:gap-0">
            <div className="sm:text-left">
              <p className="font-medium">{format(parseISO(cert.date), 'MMMM d, yyyy')}</p>
              <p className="text-xs text-muted">Date awarded</p>
            </div>
            <div>
              <p className="font-medium tabular-nums">{Math.round(cert.score * 100)}%</p>
              <p className="text-xs text-muted">Assessment score</p>
            </div>
            <div className="sm:text-right">
              <p className="font-mono font-medium">{cert.code}</p>
              <p className="text-xs text-muted">Credential ID · valid for PMS v1.x</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
