import React from 'react'
import { Leaf, Wind, Cloud, Flame, Sun, Waves, Circle, CircleDot } from 'lucide-react'

const ICONS = {
  leaf: Leaf,
  wind: Wind,
  cloud: Cloud,
  flame: Flame,
  sun: Sun,
  waves: Waves,
  dot: CircleDot,
}

export function MoodIcon({ name = 'dot', className, strokeWidth = 1.5 }) {
  const Icon = ICONS[name] || Circle
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}

export default MoodIcon
