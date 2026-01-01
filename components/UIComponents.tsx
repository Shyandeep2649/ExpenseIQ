
import React from 'react';

export const GlassCard: React.FC<{ 
  children: React.ReactNode, 
  className?: string,
  onClick?: (e?: any) => void 
}> = ({ children, className = '', onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl ${className}`}
  >
    {children}
  </div>
);

export const NeonButton: React.FC<{ 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'blue' | 'purple' | 'green' | 'danger',
  className?: string,
  disabled?: boolean
}> = ({ children, onClick, variant = 'blue', className = '', disabled=false }) => {
  const colors = {
    blue: 'bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)] hover:bg-cyan-400 text-black',
    purple: 'bg-purple-600 shadow-[0_0_15px_rgba(147,51,234,0.5)] hover:bg-purple-500 text-white',
    green: 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)] hover:bg-emerald-400 text-black',
    danger: 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] hover:bg-red-400 text-white',
  };

  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`${colors[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 transform hover:scale-[1.02] active:scale-95 ${className}`}
    >
      {children}
    </button>
  );
};

export const GradientText: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className = '' }) => (
  <span className={`bg-clip-text text-transparent bg-gradient-to-r from-neonBlue via-purple-400 to-neonPurple ${className}`}>
    {children}
  </span>
);
