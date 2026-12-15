import React from 'react'
import { moodFieldVars } from '@/hooks/useEmotionTheme.ts'

export function BackgroundField({ mood }) {
  return (
    <div className="field" style={moodFieldVars(mood)} aria-hidden="true">
      <div className="field-wash" style={{ opacity: mood ? 1 : 0.45 }} />
    </div>
  )
}

export default BackgroundField
