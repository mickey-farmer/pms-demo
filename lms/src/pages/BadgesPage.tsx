import { Card } from '@pms/components/ui'
import { BADGES, MODULES, PATHS } from '../data/curriculum'
import { useAcademy } from '../store'
import { Medal } from '../components/bits'

export function BadgesPage() {
  const { p } = useAcademy()
  const howTo = (id: string) => {
    const m = MODULES.find((x) => x.badge === id)
    if (m) return `Pass the “${m.title}” quiz`
    const path = PATHS.find((x) => x.badge === id)
    return path?.certification ? `Pass the ${path.title} certification` : `Finish every ${path?.title} module`
  }
  const count = BADGES.filter((b) => p.badges[b.id]).length
  return (
    <div className="space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Badges</h1>
        <p className="text-sm text-muted">{count} of {BADGES.length} earned. Badges show you can do the job, not just that you’ve read about it.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
        {BADGES.map((b) => {
          const earned = p.badges[b.id]
          return (
            <Card key={b.id} className="flex flex-col items-center p-6 text-center">
              <Medal id={b.id} earned={!!earned} size="lg" />
              <p className="mt-4 font-semibold">{b.name}</p>
              <p className="text-sm text-muted">{b.blurb}</p>
              <p className="mt-3 text-xs font-medium text-sage-700">{earned ? `Earned ${earned}` : howTo(b.id)}</p>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
