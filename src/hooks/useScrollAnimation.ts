'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

interface UseScrollAnimationOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

interface UseScrollAnimationReturn<T extends HTMLElement> {
  ref: RefObject<T | null>;
  isVisible: boolean;
}

export function useScrollAnimation<T extends HTMLElement = HTMLDivElement>(
  options: UseScrollAnimationOptions = {}
): UseScrollAnimationReturn<T> {
  const { threshold = 0.1, rootMargin = '0px', triggerOnce = true } = options;
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, triggerOnce]);

  return { ref, isVisible };
}

// Hook for staggered animations on multiple children
interface UseStaggeredAnimationOptions extends UseScrollAnimationOptions {
  staggerDelay?: number;
  childCount: number;
}

export function useStaggeredAnimation<T extends HTMLElement = HTMLDivElement>(
  options: UseStaggeredAnimationOptions
): UseScrollAnimationReturn<T> & { getDelay: (index: number) => number } {
  const { staggerDelay = 100, childCount, ...scrollOptions } = options;
  const { ref, isVisible } = useScrollAnimation<T>(scrollOptions);

  const getDelay = (index: number): number => {
    return index * staggerDelay;
  };

  return { ref, isVisible, getDelay };
}
