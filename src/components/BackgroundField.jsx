import React from 'react'
import { moodFieldVars } from '@/hooks/useEmotionTheme.ts'

export function BackgroundField({ mood }) {
  return (
    <div className="field" style={moodFieldVars(mood)} aria-hidden="true">
      <div className="field-orb field-orb-a" />
      <div className="field-orb field-orb-b" />
      <div className="field-orb field-orb-c" />
      <div className="field-grain" />
      <div className="field-vignette" />
    </div>
  )
}

export default BackgroundField
