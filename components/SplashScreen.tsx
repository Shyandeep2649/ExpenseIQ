
import React, { useEffect, useState } from 'react';
import { ScanLine } from './Icons';

export const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [opacity, setOpacity] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setOpacity(0);
      setTimeout(onComplete, 1000); // Wait for fade out
    }, 2500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-1000"
      style={{ opacity, pointerEvents: opacity === 0 ? 'none' : 'auto' }}
    >
      <div className="relative">
        <div className="absolute -inset-4 bg-neonBlue/20 rounded-full blur-xl animate-pulse-slow"></div>
        <ScanLine className="w-20 h-20 text-neonBlue animate-float" />
      </div>
      <h1 className="mt-8 text-4xl font-display font-semibold tracking-wide text-white">
        EXPENSE<span className="text-neonBlue">IQ</span>
      </h1>
      <div className="mt-4 w-48 h-1 bg-gray-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-neonBlue to-neonPurple animate-[width_2s_ease-in-out_forwards] w-0"></div>
      </div>
      <p className="mt-2 text-xs text-gray-500 font-mono">INITIALIZING AI SYSTEMS...</p>
    </div>
  );
};
