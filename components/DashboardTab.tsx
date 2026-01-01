
import React, { useState, useMemo } from 'react';
import { GlassCard, GradientText, NeonButton } from './UIComponents';
import { Transaction, TransactionType, Budget, AppSettings, Tab, IncomeSource } from '../types';
import { TrendingUp, TrendingDown, Wallet, Zap, CreditCard, Target, Edit2, Save, Filter, X, CalendarDays, Tag, FileText, Clock, AlertTriangle, AlertCircle } from './Icons';

interface DashboardProps {
  transactions: Transaction[];
  insight: string;
  budgets: Budget[];
  onUpdateBudgets: (budgets: Budget[]) => void;
  settings: AppSettings;
  onNavigate: (tab: Tab) => void;
  incomeSources: IncomeSource[];
}

export const DashboardTab: React.FC<DashboardProps> = ({ transactions, insight, budgets, onUpdateBudgets, settings, onNavigate, incomeSources }) => {
  const [filterType, setFilterType] = useState<TransactionType | 'All'>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  
  // Date Helpers
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // --- Time-Aware Logic ---
  
  // 1. Current Month Transactions (Strictly for stats)
  const monthlyTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  // 2. Previous Month Transactions (For Comparison)
  const prevMonthTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      // Logic for previous month rollover
      const targetMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const targetYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
  });

  // 3. Current Month Totals
  const monthlyIncomeTransactions = monthlyTransactions
    .filter(t => t.type === TransactionType.Income)
    .reduce((acc, t) => acc + t.amount, 0);

  const monthlyBurn = monthlyTransactions
    .filter(t => t.type === TransactionType.Expense || t.type === TransactionType.Investment)
    .reduce((acc, t) => acc + t.amount, 0);

  // 4. Previous Month Totals
  const prevMonthIncome = prevMonthTransactions
    .filter(t => t.type === TransactionType.Income)
    .reduce((acc, t) => acc + t.amount, 0);

  const prevMonthBurn = prevMonthTransactions
    .filter(t => t.type === TransactionType.Expense || t.type === TransactionType.Investment)
    .reduce((acc, t) => acc + t.amount, 0);

  // 5. Total Cumulative Balance (Lifetime)
  const totalBalance = transactions
    .filter(t => new Date(t.date) <= now)
    .reduce((acc, t) => {
      return t.type === TransactionType.Income ? acc + t.amount : acc - t.amount;
    }, 0);

  // Calculate Planned/Expected Income from Settings (Fallback if no tx)
  const plannedIncome = incomeSources.reduce((acc, src) => {
    const amount = Number(src.amount) || 0;
    if (src.frequency === 'Monthly') return acc + amount;
    if (src.frequency === 'Yearly') return acc + (amount / 12);
    return acc;
  }, 0);

  const displayIncome = monthlyIncomeTransactions > 0 ? monthlyIncomeTransactions : plannedIncome;
  const isUsingPlannedIncome = monthlyIncomeTransactions === 0 && plannedIncome > 0;

  // --- Intelligent Growth/Trend Calculation ---
  // Compare Net Cashflow (Income - Expense) of Current Month vs Previous Month
  // Or Compare Spending Trend if income is stable. Let's use Net Flow for general health.
  
  const currentNetFlow = monthlyIncomeTransactions - monthlyBurn;
  const prevNetFlow = prevMonthIncome - prevMonthBurn;

  let growthPercentage = 0;
  let showGrowth = true;
  let isPositiveTrend = true; // Does "Positive" mean more money or less spending? 
  // Context: "Total Balance" card. Positive % usually means balance grew more than last month, or balance is up.
  // Let's compare the *Spending Velocity* instead, as users care if they are spending MORE or LESS.
  
  // Logic: Compare Spend vs Spend. 
  // If Spending went UP, trend is Negative (Red). If Spending went DOWN, trend is Positive (Green).
  
  if (prevMonthBurn > 0) {
      const diff = monthlyBurn - prevMonthBurn;
      growthPercentage = (Math.abs(diff) / prevMonthBurn) * 100;
      // If current spend > prev spend, it's a "cost increase" (Red). 
      // EXCEPT if we are early in the month. 
      // To be smart: compare Daily Average.
      
      const daysPassed = now.getDate();
      const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate(); // Days in prev month
      
      const curDailyAvg = monthlyBurn / (daysPassed || 1);
      const prevDailyAvg = prevMonthBurn / prevMonthDays;
      
      // Re-calculate growth based on Run Rate
      growthPercentage = prevDailyAvg > 0 ? ((curDailyAvg - prevDailyAvg) / prevDailyAvg) * 100 : 0;
      
      // If daily avg is higher, we are burning faster (Bad/Red)
      isPositiveTrend = growthPercentage <= 0; 
  } else {
      showGrowth = false;
  }
  
  const growthColor = isPositiveTrend ? 'text-neonBlue border-neonBlue/20' : 'text-red-500 border-red-500/20';
  const growthSign = growthPercentage > 0 ? '+' : ''; // + means increased speed (bad), - means decreased speed (good)

  // --- Filtering Logic ---

  // Dashboard Overview Filter: Exclude future transactions
  const dashboardTransactions = transactions.filter(t => new Date(t.date) <= now);

  // Extract unique categories based on current type filter
  const uniqueCategories = useMemo(() => {
     const relevantTransactions = filterType === 'All' 
        ? dashboardTransactions 
        : dashboardTransactions.filter(t => t.type === filterType);
     return Array.from(new Set(relevantTransactions.map(t => t.category))).sort();
  }, [dashboardTransactions, filterType]);

  const handleFilterTypeChange = (type: TransactionType | 'All') => {
      setFilterType(type);
      setFilterCategory('All'); // Reset category when type changes
  };

  // Filter Transactions for Display List
  const filteredTransactions = dashboardTransactions
    .filter(t => {
      const matchesType = filterType === 'All' || t.type === filterType;
      const matchesCategory = filterCategory === 'All' || t.category === filterCategory;
      return matchesType && matchesCategory;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10); // Show top 10 matching

  const calculateSpent = (category: string) => {
    return monthlyTransactions
      .filter(t => (t.type === TransactionType.Expense || t.type === TransactionType.Investment) && t.category === category)
      .reduce((acc, t) => acc + t.amount, 0);
  };

  const formatCurrency = (amount: number) => {
    if (settings.currencyPosition === 'last') {
      return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
  };
  
  const formatBudget = (amount: number) => {
     if (settings.currencyPosition === 'last') {
      return `${amount.toLocaleString()}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${amount.toLocaleString()}`;
  }

  return (
    <div className="space-y-6">
      {/* Top Section Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Total Balance Card */}
        <GlassCard className="p-6 relative overflow-hidden flex flex-col justify-between h-full min-h-[160px] sm:col-span-2 lg:col-span-1">
           <div className="absolute top-0 right-0 p-4 opacity-10">
              <Wallet size={100} className="text-neonBlue" />
           </div>
           <div>
             <h2 className="text-gray-400 text-sm font-medium mb-1">Total Balance</h2>
             <div className="text-4xl md:text-5xl font-display font-medium text-white tracking-tight">
               {formatCurrency(totalBalance)}
             </div>
           </div>
           <div className="mt-4 flex gap-2">
              {showGrowth ? (
                <div className={`bg-white/10 px-3 py-1 rounded-full text-xs border ${growthColor} flex items-center gap-1`}>
                  {isPositiveTrend ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                  {Math.abs(growthPercentage).toFixed(1)}% {isPositiveTrend ? 'less' : 'more'} spending vs avg
                </div>
              ) : (
                <div className="bg-white/10 px-3 py-1 rounded-full text-xs border border-gray-500/20 text-gray-400">
                  Initializing trend...
                </div>
              )}
           </div>
        </GlassCard>

        {/* AI Insight Pill & Stats */}
        <div className="flex flex-col gap-4">
           <GlassCard className="p-4 flex items-start gap-3 border-neonPurple/30 flex-1">
            <Zap className="w-6 h-6 text-neonPurple shrink-0 mt-1" />
            <div>
              <h3 className="text-xs font-bold text-neonPurple uppercase tracking-wider mb-1">AI Insight</h3>
              <p className="text-sm text-gray-300 leading-relaxed font-regular">
                {insight}
              </p>
            </div>
           </GlassCard>

           {/* Stats Grid - Nested Grid */}
           <div className="grid grid-cols-2 gap-4 flex-1">
             <GlassCard className="p-4 flex flex-col justify-center">
               <div className="flex items-center gap-2 mb-2 text-gray-400">
                 <TrendingDown className="w-4 h-4 text-red-400" />
                 <span className="text-xs font-medium">Monthly Burn</span>
               </div>
               <p className="text-xl font-bold text-white">{formatCurrency(monthlyBurn)}</p>
             </GlassCard>
             <GlassCard className="p-4 flex flex-col justify-center relative overflow-hidden">
               <div className="flex items-center gap-2 mb-2 text-gray-400 relative z-10">
                 <TrendingUp className="w-4 h-4 text-emerald-400" />
                 <span className="text-xs font-medium">Income</span>
               </div>
               <p className="text-xl font-bold text-white relative z-10">{formatCurrency(displayIncome)}</p>
               {isUsingPlannedIncome && (
                  <span className="text-[10px] text-gray-500 absolute bottom-2 right-3 italic relative z-10">Est.</span>
               )}
               {isUsingPlannedIncome && (
                   <div className="absolute top-0 right-0 w-8 h-8 bg-emerald-500/10 rounded-bl-xl z-0" />
               )}
             </GlassCard>
           </div>
        </div>

        {/* Action Quick Links */}
        <div className="grid grid-cols-2 lg:flex lg:flex-col gap-4 h-full">
           <GlassCard 
              className="p-4 flex flex-col lg:flex-row items-center lg:items-center justify-center lg:justify-start gap-2 lg:gap-4 cursor-pointer hover:bg-white/10 transition-colors h-full lg:h-auto"
              onClick={() => onNavigate(Tab.Goals)}
           >
              <div className="w-10 h-10 rounded-full bg-neonBlue/20 flex items-center justify-center text-neonBlue mb-1 lg:mb-0">
                 <Target size={20} />
              </div>
              <div className="text-center lg:text-left">
                 <h4 className="font-bold text-sm lg:text-base text-white">Set Goals</h4>
                 <p className="text-[10px] lg:text-xs text-gray-400">Optimize savings</p>
              </div>
           </GlassCard>
           
           <GlassCard 
              className="p-4 flex flex-col lg:flex-row items-center lg:items-center justify-center lg:justify-start gap-2 lg:gap-4 cursor-pointer hover:bg-white/10 transition-colors h-full lg:h-auto"
              onClick={() => onNavigate(Tab.Cards)}
           >
              <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 mb-1 lg:mb-0">
                 <CreditCard size={20} />
              </div>
              <div className="text-center lg:text-left">
                 <h4 className="font-bold text-sm lg:text-base text-white">Manage Cards</h4>
                 <p className="text-[10px] lg:text-xs text-gray-400">Link new methods</p>
              </div>
           </GlassCard>
        </div>
      </div>

      {/* Main Split View: Budgets & Transactions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        
        {/* Budgets Column (Left) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-display font-medium tracking-wide flex items-center gap-2">
              <Target className="w-5 h-5 text-neonBlue" />
              Budgets
            </h3>
          </div>
          
          <div className="space-y-3">
            {budgets.map((budget) => {
               const spent = calculateSpent(budget.category);
               const percentage = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
               
               const isOver = spent > budget.limit;
               const isWarning = !isOver && percentage >= 80;
               const remaining = budget.limit - spent;
               
               let statusColor = 'text-emerald-400';
               let strokeColorClass = 'text-neonBlue';
               let glowColor = 'from-neonBlue/10';
               let stateText = `${formatBudget(remaining)} left`;

               if (isOver) {
                 statusColor = 'text-red-500 font-bold';
                 strokeColorClass = 'text-red-500';
                 glowColor = 'from-red-500/10';
                 stateText = `${formatBudget(Math.abs(remaining))} over`;
               } else if (isWarning) {
                 statusColor = 'text-yellow-400 font-bold';
                 strokeColorClass = 'text-yellow-400';
                 glowColor = 'from-yellow-500/10';
               }

               // Ring calculations
               const radius = 24;
               const circumference = 2 * Math.PI * radius;
               const strokeDashoffset = circumference - (Math.min(percentage, 100) / 100) * circumference;

               return (
                 <GlassCard key={budget.category} className="p-4 relative overflow-hidden group hover:border-white/20 transition-all flex items-center justify-between gap-4">
                   <div className="flex-1 z-10">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-sm md:text-base text-white">{budget.category}</span>
                      </div>
                      
                      <div className="flex items-baseline gap-1 mb-1">
                        <span className="text-sm font-bold text-white">{formatBudget(spent)}</span>
                        <span className="text-xs text-gray-500">/ {formatBudget(budget.limit)}</span>
                      </div>

                      <div className={`text-xs font-medium ${statusColor} flex items-center gap-1`}>
                        {isOver && <AlertCircle size={12} />}
                        {isWarning && <AlertTriangle size={12} />}
                        {stateText}
                      </div>
                   </div>

                   {/* Progress Ring */}
                   <div className="relative w-14 h-14 shrink-0 flex items-center justify-center z-10">
                      <svg className="w-full h-full transform -rotate-90">
                        {/* Background Ring */}
                        <circle
                          cx="28"
                          cy="28"
                          r={radius}
                          stroke="currentColor"
                          strokeWidth="5"
                          fill="transparent"
                          className="text-gray-800"
                        />
                        {/* Foreground Ring */}
                        <circle
                          cx="28"
                          cy="28"
                          r={radius}
                          stroke="currentColor"
                          strokeWidth="5"
                          fill="transparent"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          className={`transition-all duration-1000 ease-out ${strokeColorClass} ${isOver ? 'animate-pulse' : ''}`}
                        />
                      </svg>
                      <div className={`absolute text-[10px] font-bold ${strokeColorClass}`}>
                        {percentage.toFixed(0)}%
                      </div>
                   </div>

                   {/* Background Glow */}
                   <div 
                     className={`absolute top-0 bottom-0 right-0 w-2/3 bg-gradient-to-l ${glowColor} to-transparent blur-2xl pointer-events-none transition-colors duration-500 opacity-20`} 
                   />
                 </GlassCard>
               );
            })}
            {budgets.length === 0 && (
               <div className="text-center py-6 text-gray-500 text-sm border border-dashed border-white/10 rounded-xl">
                 No budgets set. Go to Settings to add one.
               </div>
            )}
          </div>
        </div>

        {/* Recent Transactions Column (Right) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-display font-medium tracking-wide">Recent Activity</h3>
            <button 
              onClick={() => setShowFilters(!showFilters)} 
              className={`p-2 rounded-lg transition-colors border ${showFilters || filterType !== 'All' || filterCategory !== 'All' ? 'bg-neonBlue/20 text-neonBlue border-neonBlue/50' : 'text-gray-400 border-transparent hover:bg-white/5 hover:text-white'}`}
            >
              <Filter size={18} />
            </button>
          </div>

          {/* Filter Controls */}
          {showFilters && (
            <GlassCard className="p-3 mb-4 animate-in fade-in slide-in-from-top-2">
               <div className="space-y-3">
                 <div className="flex flex-wrap gap-2">
                   {['All', TransactionType.Expense, TransactionType.Income].map(type => (
                     <button
                       key={type}
                       onClick={() => handleFilterTypeChange(type as any)}
                       className={`flex-1 min-w-[80px] py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${filterType === type ? 'bg-neonBlue text-black shadow-[0_0_10px_rgba(0,243,255,0.4)]' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                     >
                       {type}
                     </button>
                   ))}
                 </div>
                 
                 <div>
                   <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
                     <button 
                        onClick={() => setFilterCategory('All')}
                        className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filterCategory === 'All' ? 'bg-neonPurple/20 border-neonPurple text-neonPurple' : 'border-white/10 text-gray-400 hover:border-white/30'}`}
                     >
                       All Categories
                     </button>
                     {uniqueCategories.map(cat => (
                        <button 
                          key={cat}
                          onClick={() => setFilterCategory(cat)}
                          className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filterCategory === cat ? 'bg-neonPurple/20 border-neonPurple text-neonPurple' : 'border-white/10 text-gray-400 hover:border-white/30'}`}
                        >
                          {cat}
                        </button>
                     ))}
                   </div>
                 </div>
                 
                 {(filterType !== 'All' || filterCategory !== 'All') && (
                   <button 
                     onClick={() => { setFilterType('All'); setFilterCategory('All'); }}
                     className="text-[10px] text-gray-500 flex items-center gap-1 hover:text-white w-full justify-center pt-1 border-t border-white/5"
                   >
                     <X size={10} /> Clear Filters
                   </button>
                 )}
               </div>
            </GlassCard>
          )}

          <div className="space-y-3">
            {filteredTransactions.map((t) => {
              const isIncome = t.type === TransactionType.Income;
              return (
                <GlassCard 
                  key={t.id} 
                  className="p-4 flex justify-between items-center hover:bg-white/10 transition-colors group cursor-pointer"
                  onClick={() => setSelectedTransaction(t)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                      isIncome ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {isIncome ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm md:text-base">{t.merchant}</h4>
                      <p className="text-xs text-gray-400">{t.category} • {new Date(t.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`font-mono font-bold text-sm md:text-base ${
                     isIncome ? 'text-emerald-400' : 'text-white'
                  }`}>
                    {isIncome ? '+' : '-'}{formatCurrency(t.amount)}
                  </span>
                </GlassCard>
              );
            })}
            {filteredTransactions.length === 0 && (
              <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl">
                <Filter className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No transactions match your filters.</p>
                {(filterType !== 'All' || filterCategory !== 'All') && (
                   <button 
                     onClick={() => { setFilterType('All'); setFilterCategory('All'); }}
                     className="text-neonBlue text-xs mt-2 hover:underline"
                   >
                     Clear Filters
                   </button>
                 )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {selectedTransaction && (
         <div 
           className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
           onClick={() => setSelectedTransaction(null)}
         >
            <GlassCard 
              className="w-full max-w-md p-6 relative border-neonBlue/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] flex flex-col gap-6"
              onClick={(e) => e.stopPropagation()}
            >
               <button 
                  onClick={() => setSelectedTransaction(null)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
               >
                  <X size={24} />
               </button>

               <div className="flex flex-col items-center justify-center pt-2">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg ${
                    selectedTransaction.type === TransactionType.Income ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {selectedTransaction.type === TransactionType.Income ? <TrendingUp size={32} /> : <TrendingDown size={32} />}
                  </div>
                  <h3 className="text-xl font-display font-medium tracking-wide text-white text-center">{selectedTransaction.merchant}</h3>
                  <div className={`text-3xl font-mono font-bold mt-2 ${
                     selectedTransaction.type === TransactionType.Income ? 'text-emerald-400' : 'text-white'
                  }`}>
                     {selectedTransaction.type === TransactionType.Income ? '+' : '-'}{formatCurrency(selectedTransaction.amount)}
                  </div>
                  <span className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1 bg-white/5 px-3 py-1 rounded-full">
                    {selectedTransaction.type}
                  </span>
               </div>

               <div className="bg-white/5 rounded-xl p-4 space-y-4 border border-white/5">
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                     <CalendarDays className="text-neonBlue shrink-0" size={18} />
                     <div className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Date</span>
                        <span>{new Date(selectedTransaction.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                     </div>
                  </div>
                  
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                     <Clock className="text-neonPurple shrink-0" size={18} />
                     <div className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Time</span>
                        <span>{new Date(selectedTransaction.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                     </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-300">
                     <Tag className="text-neonBlue shrink-0" size={18} />
                     <div className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Category</span>
                        <span>{selectedTransaction.category}</span>
                     </div>
                  </div>

                  {selectedTransaction.description && (
                     <div className="flex items-start gap-3 text-sm text-gray-300 pt-2 border-t border-white/5">
                        <FileText className="text-gray-400 shrink-0 mt-0.5" size={18} />
                        <div className="flex flex-col">
                           <span className="text-[10px] text-gray-500 font-bold uppercase">Notes</span>
                           <span className="italic text-gray-400">"{selectedTransaction.description}"</span>
                        </div>
                     </div>
                  )}
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <NeonButton variant="blue" className="w-full text-xs py-3" onClick={() => setSelectedTransaction(null)}>
                     Edit Details
                  </NeonButton>
                  <button 
                     className="w-full text-xs py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-red-400 font-medium"
                     onClick={() => alert("Delete functionality would go here")}
                  >
                     Delete
                  </button>
               </div>
            </GlassCard>
         </div>
      )}
    </div>
  );
};
