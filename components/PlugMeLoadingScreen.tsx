"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface PlugMeLoadingScreenProps {
  /** Route to navigate to once the loading animation finishes */
  targetRoute: string;
  /** Total time the splash stays on screen, in ms (default 1800) */
  duration?: number;
  /** Called right before navigation fires (optional) */
  onFinish?: () => void;
}

/**
 * Full-screen splash shown after the user clicks "Make".
 * Shows the PlugMe logo, an animated "Hello There 👋" greeting,
 * and a crimson progress bar along the bottom, then routes to
 * the target page once the bar fills.
 */
export default function PlugMeLoadingScreen({
  targetRoute,
  duration = 1800,
  onFinish,
}: PlugMeLoadingScreenProps) {
  const router = useRouter();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Animate the bar from 0 -> 100 over `duration` ms
    const start = performance.now();
    let frame: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);
      if (pct < 100) {
        frame = requestAnimationFrame(tick);
      } else {
        onFinish?.();
        router.push(targetRoute);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, onFinish, router, targetRoute]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black">
      {/* Logo + greeting */}
      <div className="flex flex-col items-center gap-6">
        <div className="relative h-32 w-32 animate-pulse-slow sm:h-40 sm:w-40">
          <Image
            src="/plugme-logo.png"
            alt="PlugMe"
            fill
            priority
            className="object-contain drop-shadow-[0_0_25px_rgba(236,0,80,0.45)]"
          />
        </div>

        <div className="flex items-center gap-2 text-2xl font-semibold text-white sm:text-3xl">
          <span>Hello There</span>
          <span className="inline-block animate-wave origin-[70%_70%]">
            😊
          </span>
        </div>
      </div>

      {/* Crimson progress bar, pinned to the bottom */}
      <div className="absolute bottom-0 left-0 h-1.5 w-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Local keyframes for the emoji wave + logo pulse */}
      <style jsx>{`
        @keyframes wave {
          0%,
          100% {
            transform: rotate(0deg);
          }
          20% {
            transform: rotate(14deg);
          }
          40% {
            transform: rotate(-8deg);
          }
          60% {
            transform: rotate(14deg);
          }
          80% {
            transform: rotate(-4deg);
          }
        }
        .animate-wave {
          animation: wave 1.1s ease-in-out infinite;
        }
        @keyframes pulseSlow {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.9;
          }
        }
        .animate-pulse-slow {
          animation: pulseSlow 1.6s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
