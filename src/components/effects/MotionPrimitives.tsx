import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  type TargetAndTransition,
  type Variants,
} from 'motion/react';

/**
 * Critically damped tactile spring for active pills, segmented tabs, and card reorders.
 * Settles smoothly without bouncy overshoot.
 */
export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 34,
  mass: 0.78,
};

/**
 * Silky liquid layout spring for larger containers, modals, and spatial grid shifts.
 */
export const SPRING_LIQUID = {
  type: 'spring' as const,
  stiffness: 210,
  damping: 29,
  mass: 0.9,
};

/**
 * Ultra-smooth Apple-grade expo-out deceleration curve.
 */
export const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const VIEWPORT_REVEAL = {
  once: true,
  amount: 'some' as const,
  margin: '100px 0px 100px 0px',
};

export function createStaggerContainerVariants(
  stagger = 0.065,
  delayChildren = 0.02,
): Variants {
  return {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };
}

export function createStaggerItemVariants(y = 10, duration = 0.42): Variants {
  return {
    hidden: { opacity: 0, y },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration,
        ease: EASE_EDITORIAL,
      },
    },
  };
}

interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'ul' | 'dl';
  stagger?: number;
  delayChildren?: number;
  immediate?: boolean;
}

/**
 * Orchestrates staggered fade-in + subtle upward reveals for child StaggerItems
 * as the container enters the viewport.
 */
export function StaggerContainer({
  children,
  className = '',
  as = 'div',
  stagger = 0.065,
  delayChildren = 0.02,
  immediate = false,
}: StaggerContainerProps) {
  const variants = createStaggerContainerVariants(stagger, delayChildren);
  const commonProps = {
    className,
    variants,
    initial: 'hidden' as const,
    animate: immediate ? ('visible' as const) : undefined,
    whileInView: !immediate ? ('visible' as const) : undefined,
    viewport: !immediate ? VIEWPORT_REVEAL : undefined,
  };

  if (as === 'ul') {
    return <motion.ul {...commonProps}>{children}</motion.ul>;
  }
  if (as === 'dl') {
    return <motion.dl {...commonProps}>{children}</motion.dl>;
  }
  return <motion.div {...commonProps}>{children}</motion.div>;
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'article';
  y?: number;
  duration?: number;
  whileHover?: TargetAndTransition;
}

/**
 * Child element that fades in and slides upward in staggered sequence
 * inside a parent StaggerContainer.
 */
export function StaggerItem({
  children,
  className = '',
  as = 'div',
  y = 14,
  duration = 0.54,
  whileHover,
}: StaggerItemProps) {
  const variants = createStaggerItemVariants(y, duration);
  const commonProps = {
    className: `${className} will-change-transform`.trim(),
    variants,
    whileHover,
  };

  if (as === 'li') {
    return <motion.li {...commonProps}>{children}</motion.li>;
  }
  if (as === 'article') {
    return <motion.article {...commonProps}>{children}</motion.article>;
  }
  return <motion.div {...commonProps}>{children}</motion.div>;
}

interface KineticHeadlineProps {
  lines: string[];
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  staggerMs?: number;
  initialDelay?: number;
  immediate?: boolean;
}

/**
 * Clean line-masked architectural typography reveal.
 * Observes the un-transformed outer heading so masked lines reliably trigger on scroll or anchor jumps.
 */
export function KineticHeadline({
  lines,
  as = 'h2',
  className = '',
  staggerMs = 75,
  initialDelay = 0.02,
  immediate = false,
}: KineticHeadlineProps) {
  const HeadingTag = as;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(containerRef, { once: true, amount: 'some' });
  const shouldReveal = immediate || inView;

  return (
    <div ref={containerRef}>
      <HeadingTag className={className}>
        {lines.map((line, lineIdx) => {
          const delay = initialDelay + lineIdx * (staggerMs / 1000);
          return (
            <span key={lineIdx} className="block overflow-hidden pb-[0.07em] -mb-[0.07em]">
              <motion.span
                className="block will-change-transform"
                initial={{ opacity: 0, y: '88%' }}
                animate={shouldReveal ? { opacity: 1, y: '0%' } : { opacity: 0, y: '88%' }}
                transition={{
                  duration: 0.64,
                  delay,
                  ease: EASE_EDITORIAL,
                }}
              >
                {line}
              </motion.span>
            </span>
          );
        })}
      </HeadingTag>
    </div>
  );
}

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}

export function MotionReveal({
  children,
  className = '',
  delay = 0,
  y = 10,
  immediate = false,
}: MotionRevealProps) {
  return (
    <motion.div
      className={`${className} will-change-transform`.trim()}
      initial={{ opacity: 0, y, filter: 'blur(4px)' }}
      animate={immediate ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined}
      whileInView={!immediate ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined}
      viewport={!immediate ? VIEWPORT_REVEAL : undefined}
      transition={{ duration: 0.44, delay, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.div>
  );
}

interface MagneticWrapProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Tactile cursor-responsive magnetic pull for flagship CTAs (pointer mouse only).
 */
export function MagneticWrap({
  children,
  strength = 0.14,
  className = 'inline-flex',
}: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 220, damping: 24, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 220, damping: 24, mass: 0.6 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    rawX.set(Math.max(-5, Math.min(5, dx)));
    rawY.set(Math.max(-4, Math.min(4, dy)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ScrollCounterProps {
  target: number;
  suffix?: string;
  durationMs?: number;
}

/**
 * Smooth tabular numeric roll-up triggered once when scrolled into view.
 */
export function ScrollCounter({ target, suffix = '', durationMs = 740 }: ScrollCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [value, setValue] = useState(target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!inView || hasAnimated.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      hasAnimated.current = true;
      return;
    }

    hasAnimated.current = true;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 4);
      setValue(progress >= 1 ? target : Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setValue(0);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}
