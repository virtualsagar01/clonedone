import { useEffect, useState } from 'react';
import { Lottie } from 'lottie-react';

interface LottieIconProps {
  file: string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
}

export function LottieIcon({ file, className = 'w-12 h-12', loop = true, autoplay = true }: LottieIconProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  return (
    <Lottie
      src={`/lottie/${file}`}
      className={className}
      loop={reducedMotion ? false : loop}
      autoplay={autoplay}
      aria-hidden="true"
    />
  );
}
