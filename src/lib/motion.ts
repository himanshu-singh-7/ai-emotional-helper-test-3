export const EASE_OUT = [0.23, 1, 0.32, 1]
export const EASE_IN_OUT = [0.77, 0, 0.175, 1]
export const EASE_DRAWER = [0.32, 0.72, 0, 1]

export const SPRING_SNAPPY = {
  type: 'spring',
  duration: 0.34,
  bounce: 0.12,
}

export const SPRING_GENTLE = {
  type: 'spring',
  duration: 0.48,
  bounce: 0.14,
}

export const SPRING_TILT = {
  stiffness: 190,
  damping: 26,
  mass: 0.6,
}

export const VIEWPORT_REVEAL = {
  once: true,
  amount: 0.2,
}

export const POPOVER_MOTION = {
  initial: { opacity: 0, scale: 0.95, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: -3 },
  transition: { duration: 0.18, ease: EASE_OUT },
}

export const ACCORDION_MOTION = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.22, ease: EASE_OUT },
}

export const CHIP_MOTION = {
  initial: { opacity: 0, scale: 0.94, y: 4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.94, y: 2 },
  transition: { duration: 0.16, ease: EASE_OUT },
}
