import React from 'react';
import { GlassCard, NeonButton } from './UIComponents';
import { FileText } from './Icons';

export const ReportsTab: React.FC = () => {
  return (
    <div className="space-y-6 pb-24">
      <h2 className="text-2xl font-display font-bold text-white">Reports</h2>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {['Daily', 'Weekly', 'Monthly', 'Yearly'].map(period => (
          <GlassCard key={period} className="p-6 flex flex-col items-center justify-center gap-3 hover:bg-white/10 cursor-pointer border-neonBlue/20 transition-all hover:scale-105">
             <FileText className="w-8 h-8 text-neonBlue" />
             <span className="font-bold">{period}</span>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="p-6 md:p-8">
        <h3 className="font-bold mb-4 text-lg">Export Data</h3>
        <p className="text-sm text-gray-400 mb-6 max-w-xl">
          Download your complete financial history in your preferred format for external analysis or record keeping.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
           <NeonButton variant="blue" className="w-full sm:w-auto text-sm">Download PDF Summary</NeonButton>
           <NeonButton variant="green" className="w-full sm:w-auto text-sm">Export CSV / Excel</NeonButton>
        </div>
      </GlassCard>
    </div>
  );
};