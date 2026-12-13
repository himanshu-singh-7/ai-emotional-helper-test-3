export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'now'
  if (min < 60) return `${min}m`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days}d`
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function clockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function dayBucket(ts: number): 'Today' | 'Yesterday' | 'This week' | 'Earlier' {
  const now = new Date()
  const date = new Date(ts)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (ts >= startOfToday) return 'Today'
  if (ts >= startOfToday - 86400000) return 'Yesterday'
  if (ts >= startOfToday - 6 * 86400000) return 'This week'
  return 'Earlier'
}

export function dayPart(): 'late night' | 'morning' | 'afternoon' | 'evening' {
  const h = new Date().getHours()
  if (h < 5) return 'late night'
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

export function greeting(): string {
  switch (dayPart()) {
    case 'late night':
      return 'It’s late.'
    case 'morning':
      return 'Morning.'
    case 'afternoon':
      return 'Afternoon.'
    default:
      return 'Evening.'
  }
}
