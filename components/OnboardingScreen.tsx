
import React, { useState } from 'react';
import { GlassCard, NeonButton, GradientText } from './UIComponents';
import { ScanLine, PieChart, TrendingUp, User, ArrowRight, Check, ShieldCheck } from './Icons';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);

  const steps = [
    {
      title: "Smart Tracking",
      desc: "AI-powered transaction parsing from SMS and Emails. Never manually enter a receipt again.",
      icon: <ScanLine size={64} className="text-neonBlue animate-pulse-slow" />,
      color: "text-neonBlue",
      bgGlow: "bg-neonBlue/20"
    },
    {
      title: "Crystal Clear Clarity",
      desc: "Visualize income vs expenses with beautiful, interactive charts that make finance fun.",
      icon: <PieChart size={64} className="text-neonPurple animate-float" />,
      color: "text-neonPurple",
      bgGlow: "bg-neonPurple/20"
    },
    {
      title: "Future Ready Insights",
      desc: "Predictive forecasts and AI-driven advice to help you grow your wealth faster.",
      icon: <TrendingUp size={64} className="text-neonGreen animate-pulse-slow" />,
      color: "text-neonGreen",
      bgGlow: "bg-neonGreen/20"
    },
    {
      title: "Select Your Profile",
      desc: "Help us personalize your experience.",
      icon: <User size={64} className="text-white animate-float" />,
      color: "text-white",
      bgGlow: "bg-white/10"
    }
  ];

  const profiles = [
    { id: 'Professional', label: 'Professional', desc: 'Managing salary & investments' },
    { id: 'Student', label: 'Student', desc: 'Budgeting limited allowances' },
    { id: 'Other', label: 'Other', desc: 'Flexible financial freedom' }
  ];

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      if (selectedProfile) {
        localStorage.setItem('expenseiq_profile_type', selectedProfile);
        onComplete();
      }
    }
  };

  const currentStepData = steps[step];

  return (
    <div className="min-h-screen bg-darkBg flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Dynamic Background Effects */}
      <div className={`absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] transition-colors duration-1000 ${currentStepData.bgGlow}`}></div>
      <div className={`absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] transition-colors duration-1000 ${step % 2 === 0 ? 'bg-purple-900/20' : 'bg-blue-900/20'}`}></div>

      <GlassCard className="w-full max-w-md p-8 border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] z-10 flex flex-col min-h-[500px] relative">
        
        {/* Progress Indicator */}
        <div className="flex gap-2 mb-8 justify-center">
            {steps.map((_, idx) => (
                <div 
                    key={idx} 
                    className={`h-1 rounded-full transition-all duration-300 ${idx === step ? 'w-8 bg-white' : 'w-2 bg-white/20'}`} 
                />
            ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in slide-in-from-right-8 duration-500 key={step}">
            
            {step < 3 ? (
                <>
                    <div className={`w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-8 border border-white/10 shadow-lg`}>
                        {currentStepData.icon}
                    </div>
                    
                    <h2 className="text-3xl font-display font-medium tracking-wide text-white mb-4">
                        {currentStepData.title}
                    </h2>
                    
                    <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                        {currentStepData.desc}
                    </p>
                </>
            ) : (
                <div className="w-full">
                    <h2 className="text-2xl font-display font-medium tracking-wide text-white mb-2">
                        {currentStepData.title}
                    </h2>
                    <p className="text-gray-400 text-xs mb-6">
                        {currentStepData.desc}
                    </p>

                    <div className="space-y-3">
                        {profiles.map((profile) => (
                            <button
                                key={profile.id}
                                onClick={() => setSelectedProfile(profile.id)}
                                className={`w-full p-4 rounded-xl border text-left transition-all duration-300 group relative overflow-hidden ${
                                    selectedProfile === profile.id 
                                    ? 'bg-neonBlue/10 border-neonBlue shadow-[0_0_15px_rgba(0,243,255,0.2)]' 
                                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/30'
                                }`}
                            >
                                <div className="flex justify-between items-center relative z-10">
                                    <div>
                                        <div className={`font-bold text-sm ${selectedProfile === profile.id ? 'text-white' : 'text-gray-300'}`}>
                                            {profile.label}
                                        </div>
                                        <div className="text-[10px] text-gray-500 mt-0.5">
                                            {profile.desc}
                                        </div>
                                    </div>
                                    {selectedProfile === profile.id && (
                                        <div className="w-6 h-6 rounded-full bg-neonBlue flex items-center justify-center text-black">
                                            <Check size={14} strokeWidth={3} />
                                        </div>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>

        {/* Navigation */}
        <div className="mt-8 pt-6 border-t border-white/5">
            <NeonButton 
                onClick={handleNext}
                className="w-full flex items-center justify-center gap-2"
                variant={step === 3 ? 'green' : 'blue'}
                disabled={step === 3 && !selectedProfile}
            >
                {step === 3 ? 'Get Started' : 'Next'} 
                {step < 3 && <ArrowRight size={18} />}
            </NeonButton>
        </div>

      </GlassCard>
    </div>
  );
};
