'use client'

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { useEffect } from 'react'

/** Número que corre de 0 até o valor quando aparece (ou muda). */
export function CountUp({
  value,
  format,
  duration = 1.2,
  delay = 0,
  className,
}: {
  value: number
  format: (value: number) => string
  duration?: number
  delay?: number
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  const motionValue = useMotionValue(reduceMotion ? value : 0)
  const text = useTransform(motionValue, format)

  useEffect(() => {
    if (reduceMotion) {
      motionValue.set(value)
      return
    }
    const controls = animate(motionValue, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
    })
    return () => controls.stop()
  }, [value, duration, delay, motionValue, reduceMotion])

  return <motion.span className={className}>{text}</motion.span>
}
