
import React from 'react';
import { GlassCard, NeonButton, GradientText } from './UIComponents';
import { Crown, CheckCircle2 } from './Icons';
import { UserPlan, AppSettings } from '../types';

interface PlansProps {
  settings: AppSettings;
  activePlan: string;
  onUpdatePlan: (plan: string) => void;
}

export const PlansTab: React.FC<PlansProps> = ({ settings, activePlan, onUpdatePlan }) => {
  // Simulated exchange rates relative to USD
  const exchangeRates: Record<string, number> = {
    'USD': 1,
    'EUR': 0.92,
    'GBP': 0.79,
    'JPY': 150.50,
    'INR': 83.50,
  };

  const calculatePrice = (basePriceUSD: number) => {
    if (basePriceUSD === 0) return 'Free';
    const rate = exchangeRates[settings.currencyCode] || 1;
    const converted = basePriceUSD * rate;
    // JPY typically doesn't use decimals
    const decimals = settings.currencyCode === 'JPY' ? 0 : 2;
    const amountStr = converted.toFixed(decimals);

    if (settings.currencyPosition === 'last') {
      return `${amountStr}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${amountStr}`;
  };

  const handlePurchase = (planName: string) => {
    // In a real app, this would trigger a payment gateway
    onUpdatePlan(planName);
  };

  const plans: UserPlan[] = [
    { 
      name: 'Basic', 
      price: calculatePrice(0), 
      duration: 'Forever', 
      features: ['Manual Tracking', 'Basic Charts', '1 Account', 'Standard Support'], 
      active: activePlan === 'Basic' 
    },
    { 
      name: 'Pro', 
      price: calculatePrice(4.99), 
      duration: 'per month', 
      features: ['Auto-Sync (SMS/Email)', 'Unlimited Accounts', 'Budget Alerts', 'PDF Exports'], 
      active: activePlan === 'Pro',
      isPopular: true
    },
    { 
      name: 'Premium', 
      price: calculatePrice(12.99), 
      duration: 'per month', 
      features: ['AI Financial Advisor', 'Investment Tracking', 'Tax Reports', 'Priority Support', 'Predictive Analysis'], 
      active: activePlan === 'Premium' 
    },
  ];

  const getTickColor = (plan: UserPlan) => {
    // If the plan is active (purchased), green ticks
    if (plan.active) return 'text-neonGreen';
    // If it's the Basic plan and inactive (user upgraded), gray ticks
    if (plan.name === 'Basic') return 'text-gray-600';
    // If it's Pro/Premium and inactive (not yet purchased), orange ticks
    return 'text-orange-500';
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] w-full pb-24 space-y-6">
      <div className="text-center py-2">
        <h2 className="text-2xl md:text-3xl font-display font-medium tracking-wide">
          Upgrade your <GradientText>Flow</GradientText>
        </h2>
        <p className="text-gray-400 text-sm mt-2 max-w-lg mx-auto">
          Choose the plan that fits your financial journey. Unlock the full power of AI finance.
        </p>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-4 px-2 md:px-0 items-stretch">
        {plans.map((plan) => (
          <div key={plan.name} className="relative flex">
             {/* Glow effect for popular plan */}
             {plan.isPopular && (
               <div className="absolute -inset-1 bg-gradient-to-r from-neonBlue to-neonPurple rounded-2xl blur opacity-30"></div>
             )}
             
             <GlassCard className={`p-5 relative overflow-hidden flex flex-col h-full w-full ${plan.name === 'Premium' ? 'border-neonPurple/50' : ''}`}>
               {plan.isPopular && (
                 <div className="absolute top-0 right-0 bg-gradient-to-l from-neonBlue to-cyan-700 text-black text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                   Popular
                 </div>
               )}
               
               <div className="mb-3">
                 <h3 className={`text-lg font-bold flex items-center gap-2 ${plan.name === 'Premium' ? 'text-neonPurple' : 'text-white'}`}>
                   {plan.name === 'Premium' && <Crown size={18} />}
                   {plan.name}
                 </h3>
                 <div className="flex items-baseline gap-1 mt-1">
                   <span className="text-2xl font-display font-medium tracking-wide text-white">{plan.price}</span>
                   <span className="text-gray-500 text-[10px]">{plan.duration}</span>
                 </div>
               </div>

               <div className="flex-1 space-y-2 mb-6">
                 {plan.features.map((feat, idx) => (
                   <div key={idx} className="flex items-start gap-2">
                     <CheckCircle2 className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${getTickColor(plan)}`} />
                     <span className="text-xs text-gray-300">{feat}</span>
                   </div>
                 ))}
               </div>

               <NeonButton 
                 variant={plan.name === 'Premium' ? 'purple' : plan.active ? 'green' : 'blue'}
                 className="w-full text-xs py-2.5 mt-auto"
                 disabled={plan.active}
                 onClick={() => handlePurchase(plan.name)}
               >
                 {plan.active ? 'Current Plan' : `Upgrade to ${plan.name}`}
               </NeonButton>
             </GlassCard>
          </div>
        ))}
      </div>

      <div className="text-center text-[10px] text-gray-500 mt-4">
        <p>Cancel anytime. Secure payment via GlassPay.</p>
        <p className="mt-1">Need help? <a href="#" className="text-neonBlue underline">Contact Support</a></p>
      </div>
    </div>
  );
};
