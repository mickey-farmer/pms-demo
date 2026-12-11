import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'path' }
  | { name: 'lesson'; id: string }
  | { name: 'quiz'; key: string }
  | { name: 'cert'; pathId: string }
  | { name: 'badges' }
  | { name: 'team' }
  | { name: 'insights' }
  | { name: 'content' }
  | { name: 'live' }

export function parse(hash: string): Route {
  const [a, b] = hash.replace(/^#\/?/, '').split('/')
  switch (a) {
    case 'path': return { name: 'path' }
    case 'lesson': return b ? { name: 'lesson', id: b } : { name: 'path' }
    case 'quiz': return b ? { name: 'quiz', key: decodeURIComponent(b) } : { name: 'path' }
    case 'cert': return b ? { name: 'cert', pathId: b } : { name: 'path' }
    case 'badges': return { name: 'badges' }
    case 'team': return { name: 'team' }
    case 'insights': return { name: 'insights' }
    case 'content': return { name: 'content' }
    case 'live': return { name: 'live' }
    default: return { name: 'home' }
  }
}

export function href(r: Route): string {
  switch (r.name) {
    case 'lesson': return `#/lesson/${r.id}`
    case 'quiz': return `#/quiz/${encodeURIComponent(r.key)}`
    case 'cert': return `#/cert/${r.pathId}`
    case 'home': return '#/'
    default: return `#/${r.name}`
  }
}

export const go = (r: Route) => {
  window.location.hash = href(r)
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(window.location.hash))
      document.querySelector('main')?.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const isTrainerRoute = (r: Route) => ['team', 'insights', 'content', 'live'].includes(r.name)
