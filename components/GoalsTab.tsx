
import React, { useState } from 'react';
import { GlassCard, NeonButton, GradientText } from './UIComponents';
import { Target, CalendarDays, Save, ChevronRight } from './Icons';
import { AppSettings } from '../types';

export const GoalsTab: React.FC<{ settings: AppSettings; onBack: () => void }> = ({ settings, onBack }) => {
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  const handleSubmit = () => {
    // In a real app, this would save to state/backend
    onBack();
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in slide-in-from-right-8 duration-300">
      <div className="flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <ChevronRight className="rotate-180" />
        </button>
        <h2 className="text-2xl font-display font-medium tracking-wide">
          Set <GradientText>Financial Goals</GradientText>
        </h2>
      </div>

      <GlassCard className="max-w-xl mx-auto p-6 md:p-8 border-neonBlue/30">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-neonBlue/20 flex items-center justify-center text-neonBlue">
            <Target size={24} />
          </div>
          <div>
            <h3 className="text-lg font-display font-medium tracking-wide text-white">New Savings Goal</h3>
            <p className="text-sm text-gray-400">Define your target and we'll help you reach it.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Goal Name</label>
            <input 
              type="text" 
              placeholder="e.g. New Car, Vacation, Emergency Fund"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Target Amount</label>
            <div className="relative">
              <div className="absolute left-3 top-3.5 text-gray-500 font-bold text-sm pointer-events-none">
                {settings.currencySymbol}
              </div>
              <input 
                type="number" 
                placeholder="0.00"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Target Date</label>
            <div className="relative">
              <CalendarDays className="absolute left-3 top-3.5 text-gray-500" size={16} />
              <input 
                type="date" 
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full bg-black/40 border border-white/20 rounded-xl p-3 pl-10 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="pt-4">
            <NeonButton 
              variant="blue" 
              className="w-full flex items-center justify-center gap-2"
              onClick={handleSubmit}
            >
              <Save size={18} /> Save Goal
            </NeonButton>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
