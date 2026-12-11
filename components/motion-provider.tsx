'use client';
import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

/** One place that tells every Motion animation to honour the visitor's reduced-motion setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>{children}</MotionConfig>;
}
