
import React, { useState, useMemo, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import { GlassCard, GradientText, NeonButton } from './UIComponents';
import { Transaction, TransactionType, AppSettings, Investment } from '../types';
import { ScanLine, Target, TrendingUp, TrendingDown, Plus, Trash2, Zap, DollarSign, Briefcase } from './Icons';

interface AnalyticsProps {
  transactions: Transaction[];
  settings: AppSettings;
  forecast: string | null;
  investments: Investment[];
  onUpdateInvestments: (investments: Investment[]) => void;
}

export const AnalyticsTab: React.FC<AnalyticsProps> = ({ 
  transactions, 
  settings, 
  forecast, 
  investments, 
  onUpdateInvestments 
}) => {
  const [showAddInvestment, setShowAddInvestment] = useState(false);
  const [newInvestment, setNewInvestment] = useState<Partial<Investment>>({ type: 'Stock' });
  const [isMounted, setIsMounted] = useState(false);

  // Prevent chart rendering until layout is computed to avoid width/height 0 warnings
  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Memoize date context and filtered transactions to prevent unnecessary recalculations
  const { currentTransactions, currentMonth, currentYear, daysToRender } = useMemo(() => {
    const now = new Date();
    const cMonth = now.getMonth();
    const cYear = now.getFullYear();
    const daysInMonth = new Date(cYear, cMonth + 1, 0).getDate();
    // Don't render future days
    const dRender = Math.min(now.getDate(), daysInMonth);

    const filtered = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === cMonth && d.getFullYear() === cYear;
    });

    return { 
      currentTransactions: filtered, 
      currentMonth: cMonth, 
      currentYear: cYear, 
      daysToRender: dRender 
    };
  }, [transactions]);

  // --- Transactions Logic (Memoized) ---
  const categoryData = useMemo(() => {
    return currentTransactions
      .filter(t => t.type === TransactionType.Expense)
      .reduce((acc, curr) => {
        const existing = acc.find(item => item.name === curr.category);
        if (existing) {
          existing.value += curr.amount;
        } else {
          acc.push({ name: curr.category, value: curr.amount });
        }
        return acc;
      }, [] as { name: string; value: number }[]);
  }, [currentTransactions]);

  const COLORS = ['#00f3ff', '#bc13fe', '#0aff60', '#ff0a54', '#ffffff'];

  // Trend Data Logic (Memoized)
  const trendData = useMemo(() => {
    const trendDataMap = new Map<number, number>();
  
    // Initialize map with 0 for all days up to today
    for (let i = 1; i <= daysToRender; i++) {
        trendDataMap.set(i, 0);
    }

    currentTransactions
      .filter(t => t.type === TransactionType.Expense)
      .forEach(t => {
          const day = new Date(t.date).getDate();
          if (day <= daysToRender) {
               trendDataMap.set(day, (trendDataMap.get(day) || 0) + t.amount);
          }
      });

    let data = Array.from(trendDataMap.keys()).sort((a,b) => a-b).map(day => ({
        date: new Date(currentYear, currentMonth, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        amount: trendDataMap.get(day)
    }));

    // Ensure chart renders even if only 1 day of data exists (e.g. 1st of month)
    // Recharts AreaChart needs at least 2 points to render a line/area visibly
    if (data.length === 1) {
       data = [{ date: 'Start', amount: 0 }, ...data];
    }
    return data;
  }, [currentTransactions, currentYear, currentMonth, daysToRender]);

  const hasSufficientData = currentTransactions.length >= 3;

  const formatCurrency = (value: number) => {
    if (settings.currencyPosition === 'last') {
      return `${value.toLocaleString()}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${value.toLocaleString()}`;
  };

  // --- Investment Logic ---
  
  const handleAddInvestment = () => {
    if (newInvestment.name && newInvestment.initialValue && newInvestment.currentValue) {
      onUpdateInvestments([...investments, {
        id: Date.now().toString(),
        name: newInvestment.name,
        symbol: newInvestment.symbol || '',
        initialValue: Number(newInvestment.initialValue),
        currentValue: Number(newInvestment.currentValue),
        dateInvested: newInvestment.dateInvested || new Date().toISOString(),
        type: newInvestment.type as any
      }]);
      setNewInvestment({ type: 'Stock' });
      setShowAddInvestment(false);
    }
  };

  const removeInvestment = (id: string) => {
    onUpdateInvestments(investments.filter(i => i.id !== id));
  };

  const totalInvested = useMemo(() => investments.reduce((acc, i) => acc + i.initialValue, 0), [investments]);
  const totalValue = useMemo(() => investments.reduce((acc, i) => acc + i.currentValue, 0), [investments]);
  const totalProfit = totalValue - totalInvested;
  const roi = totalInvested > 0 ? ((totalProfit / totalInvested) * 100).toFixed(2) : '0.00';

  // Generate Growth Chart Data (Memoized)
  const investmentChartData = useMemo(() => {
    if (investments.length === 0) return [];

    // Find earliest date
    const dates = investments.map(i => new Date(i.dateInvested).getTime());
    const minDate = Math.min(...dates);
    const nowTime = Date.now();
    const duration = nowTime - minDate;
    
    // Create 12 data points for smooth curve
    const points = 12; 
    const data = [];

    for (let i = 0; i <= points; i++) {
      const time = minDate + (duration * (i / points));
      const dateStr = new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      let investedSum = 0;
      let valueSum = 0;

      investments.forEach(inv => {
        const invTime = new Date(inv.dateInvested).getTime();
        if (invTime <= time) {
          investedSum += inv.initialValue;
          
          // Linear interpolation for value
          // progress 0 at invTime, 1 at now
          const itemDuration = nowTime - invTime;
          const timeSinceInvest = time - invTime;
          
          // prevent div by zero
          const progress = itemDuration > 0 ? Math.min(1, Math.max(0, timeSinceInvest / itemDuration)) : 1;
          
          const estimatedValue = inv.initialValue + ((inv.currentValue - inv.initialValue) * progress);
          valueSum += estimatedValue;
        }
      });

      data.push({
        date: dateStr,
        invested: investedSum,
        value: Math.round(valueSum)
      });
    }
    return data;
  }, [investments]);

  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-medium tracking-wide">
          <GradientText>Analytics</GradientText>
        </h2>
        <div className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-full">Current Month</div>
      </div>

      {/* EXPENSE & TREND SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        
        {/* EXPENSE BREAKDOWN CHART */}
        <GlassCard className="p-4 flex flex-col min-w-0 h-[350px]">
          <h3 className="text-sm font-display font-medium tracking-wide text-gray-400 mb-4 shrink-0">Expense Breakdown</h3>
          <div className="flex-1 w-full min-h-[250px] relative">
             {isMounted && categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#05050a', border: '1px solid #333', borderRadius: '8px', fontSize: '12px' }}
                      itemStyle={{ color: '#fff' }}
                      formatter={(value: any) => formatCurrency(value)}
                      cursor={{ fill: 'transparent' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 space-y-2">
                   <PieChart className="w-12 h-12 opacity-20" />
                   <span className="text-xs">No expense data this month</span>
                </div>
             )}
          </div>
        </GlassCard>

        {/* DAILY TREND CHART */}
        <GlassCard className="p-4 flex flex-col min-w-0 h-[350px]">
          <h3 className="text-sm font-display font-medium tracking-wide text-gray-400 mb-4 shrink-0">Daily Spending Trend</h3>
          <div className="flex-1 w-full min-h-[250px] relative">
            {isMounted && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00f3ff" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#00f3ff" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#666" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false} 
                      minTickGap={20}
                    />
                    <YAxis 
                      stroke="#666" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={formatCurrency} 
                      width={45}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#05050a', border: '1px solid #333', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(value: any) => formatCurrency(value)}
                      cursor={{ stroke: '#00f3ff', strokeWidth: 1 }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#00f3ff" 
                      strokeWidth={2} 
                      fillOpacity={1} 
                      fill="url(#colorAmount)" 
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                    />
                  </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 space-y-2">
                 <div className="w-full h-full border border-dashed border-white/5 rounded-lg flex items-center justify-center">
                    <span className="text-xs">Add transactions to see daily trend</span>
                 </div>
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* FORECAST SECTION */}
      <GlassCard className={`p-6 border-l-4 transition-all duration-500 ${hasSufficientData ? 'border-l-neonBlue' : 'border-l-gray-700'}`}>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
           <div className="flex-1">
               <h3 className="font-display font-medium tracking-wide text-lg mb-2 flex items-center gap-2">
                 {hasSufficientData ? (
                   <span className="text-neonBlue">AI Predictive Forecast</span>
                 ) : (
                   <span className="text-gray-400">Forecast Pending Data</span>
                 )}
               </h3>
               
               {hasSufficientData ? (
                 <p className="text-sm text-gray-300 max-w-2xl leading-relaxed animate-in fade-in duration-700">
                   {forecast || (
                     <span className="flex items-center gap-2 text-neonBlue/70">
                       <ScanLine className="w-4 h-4 animate-spin" /> Computing financial trajectory...
                     </span>
                   )}
                 </p>
               ) : (
                 <div className="text-sm text-gray-500">
                   <p className="mb-2">We need a bit more history to generate accurate predictions.</p>
                   <div className="flex items-center gap-2 text-xs bg-white/5 p-2 rounded-lg inline-flex">
                      <Target className="w-3 h-3" />
                      <span>{currentTransactions.length}/5 transactions analyzed</span>
                   </div>
                 </div>
               )}
           </div>
        </div>
      </GlassCard>

      {/* INVESTMENT PORTFOLIO SECTION */}
      <div className="mt-8 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-display font-medium tracking-wide flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-neonPurple" />
            Portfolio Tracker
          </h2>
          <NeonButton 
             variant="purple" 
             onClick={() => setShowAddInvestment(!showAddInvestment)} 
             className="py-2 px-4 text-xs flex items-center gap-2"
          >
            <Plus size={14} /> Add Asset
          </NeonButton>
        </div>

        {/* Add Asset Form */}
        {showAddInvestment && (
          <GlassCard className="p-4 border-neonPurple/30 animate-in fade-in slide-in-from-top-4">
             <h4 className="font-medium tracking-wide font-display text-neonPurple mb-4 text-sm">New Investment Position</h4>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <input 
                 placeholder="Asset Name (e.g. Tesla, Bitcoin)" 
                 value={newInvestment.name || ''}
                 onChange={e => setNewInvestment({...newInvestment, name: e.target.value})}
                 className="bg-black/30 p-2 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none"
               />
               <input 
                 placeholder="Symbol (Optional)" 
                 value={newInvestment.symbol || ''}
                 onChange={e => setNewInvestment({...newInvestment, symbol: e.target.value})}
                 className="bg-black/30 p-2 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none"
               />
               <div className="relative">
                 <span className="absolute left-3 top-2 text-gray-500 text-xs">Invested</span>
                 <input 
                   type="number"
                   placeholder="Initial Amount" 
                   value={newInvestment.initialValue || ''}
                   onChange={e => setNewInvestment({...newInvestment, initialValue: Number(e.target.value)})}
                   className="w-full bg-black/30 p-2 pt-6 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none"
                 />
               </div>
               <div className="relative">
                 <span className="absolute left-3 top-2 text-gray-500 text-xs">Current Value</span>
                 <input 
                   type="number"
                   placeholder="Current Value" 
                   value={newInvestment.currentValue || ''}
                   onChange={e => setNewInvestment({...newInvestment, currentValue: Number(e.target.value)})}
                   className="w-full bg-black/30 p-2 pt-6 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none"
                 />
               </div>
               <input 
                 type="date"
                 value={newInvestment.dateInvested || ''}
                 onChange={e => setNewInvestment({...newInvestment, dateInvested: e.target.value})}
                 className="bg-black/30 p-2 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none text-gray-300"
               />
               <select
                 value={newInvestment.type}
                 onChange={e => setNewInvestment({...newInvestment, type: e.target.value as any})}
                 className="bg-black/30 p-2 rounded border border-white/10 text-sm focus:border-neonPurple focus:outline-none text-gray-300"
               >
                 <option className="bg-slate-100 text-slate-900" value="Stock">Stock</option>
                 <option className="bg-slate-100 text-slate-900" value="Crypto">Crypto</option>
                 <option className="bg-slate-100 text-slate-900" value="ETF">ETF</option>
                 <option className="bg-slate-100 text-slate-900" value="Real Estate">Real Estate</option>
                 <option className="bg-slate-100 text-slate-900" value="Other">Other</option>
               </select>
             </div>
             <div className="mt-4 flex gap-2">
               <NeonButton variant="purple" onClick={handleAddInvestment} className="w-full py-2 text-sm">Add to Portfolio</NeonButton>
               <button onClick={() => setShowAddInvestment(false)} className="w-full py-2 text-sm text-gray-400 hover:text-white border border-white/10 rounded-xl">Cancel</button>
             </div>
          </GlassCard>
        )}

        {/* Stats & Chart */}
        {investments.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
             {/* Left Column: KPI + Asset List */}
             <div className="space-y-4 min-w-0">
                {/* Total Cards */}
                <div className="grid grid-cols-2 gap-4">
                  <GlassCard className="p-3 text-center">
                    <div className="text-xs text-gray-400 mb-1">Total Value</div>
                    <div className="text-xl font-bold text-white">{formatCurrency(totalValue)}</div>
                  </GlassCard>
                  <GlassCard className="p-3 text-center">
                    <div className="text-xs text-gray-400 mb-1">Total ROI</div>
                    <div className={`text-xl font-bold ${Number(roi) >= 0 ? 'text-neonGreen' : 'text-red-500'}`}>
                      {Number(roi) > 0 ? '+' : ''}{roi}%
                    </div>
                  </GlassCard>
                </div>

                {/* List */}
                <GlassCard className="p-0 overflow-hidden max-h-[400px] overflow-y-auto">
                   <div className="p-3 bg-white/5 border-b border-white/5 font-bold text-xs text-gray-400">Your Assets</div>
                   {investments.map(inv => {
                      const gain = inv.currentValue - inv.initialValue;
                      const gainPercent = ((gain / inv.initialValue) * 100).toFixed(1);
                      const isProfit = gain >= 0;

                      return (
                        <div key={inv.id} className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors group flex justify-between items-center">
                           <div>
                              <div className="font-bold text-sm flex items-center gap-2">
                                {inv.name}
                                <span className="text-[10px] bg-white/10 px-1.5 rounded text-gray-400">{inv.symbol || inv.type}</span>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">Invested: {formatCurrency(inv.initialValue)}</div>
                           </div>
                           <div className="text-right">
                              <div className="font-bold text-sm">{formatCurrency(inv.currentValue)}</div>
                              <div className={`text-xs ${isProfit ? 'text-neonGreen' : 'text-red-400'}`}>
                                 {isProfit ? '+' : ''}{formatCurrency(gain)} ({isProfit ? '+' : ''}{gainPercent}%)
                              </div>
                           </div>
                           <button 
                             onClick={() => removeInvestment(inv.id)}
                             className="ml-3 opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all"
                           >
                             <Trash2 size={14} />
                           </button>
                        </div>
                      );
                   })}
                </GlassCard>
             </div>

             {/* Right Column: Chart */}
             <div className="lg:col-span-2 min-w-0">
                {/* PORTFOLIO CHART */}
                <GlassCard className="p-4 flex flex-col min-w-0 h-[400px]">
                   <h3 className="text-sm font-display font-medium tracking-wide text-gray-400 mb-4 flex justify-between shrink-0">
                     <span>Portfolio Growth</span>
                     <span className="text-neonPurple flex items-center gap-1 text-xs">
                       <Zap size={12} /> Simulated Historical Curve
                     </span>
                   </h3>
                   <div className="flex-1 w-full min-h-[300px] relative">
                     {isMounted ? (
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                           <LineChart data={investmentChartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                              <XAxis 
                                dataKey="date" 
                                stroke="#666" 
                                fontSize={10} 
                                tickLine={false} 
                                axisLine={false} 
                                minTickGap={20}
                              />
                              <YAxis 
                                stroke="#666" 
                                fontSize={10} 
                                tickLine={false} 
                                axisLine={false} 
                                tickFormatter={formatCurrency} 
                                width={45}
                              />
                              <Tooltip 
                                 contentStyle={{ backgroundColor: '#05050a', border: '1px solid #333', borderRadius: '8px', fontSize: '12px' }}
                                 itemStyle={{ color: '#fff' }}
                                 formatter={(value: any, name: string) => [formatCurrency(value), name === 'value' ? 'Current Value' : 'Invested Capital']}
                              />
                              <Legend verticalAlign="top" height={36} iconType="plain" />
                              <Line 
                                name="value" 
                                type="monotone" 
                                dataKey="value" 
                                stroke="#bc13fe" 
                                strokeWidth={3} 
                                dot={false} 
                                activeDot={{ r: 6, fill: '#bc13fe', strokeWidth: 0 }} 
                              />
                              <Line 
                                name="invested" 
                                type="stepAfter" 
                                dataKey="invested" 
                                stroke="#666" 
                                strokeWidth={2} 
                                dot={false} 
                                strokeDasharray="5 5" 
                              />
                           </LineChart>
                        </ResponsiveContainer>
                     ) : (
                         <div className="w-full h-full"></div>
                     )}
                   </div>
                </GlassCard>
             </div>
          </div>
        ) : (
          <GlassCard className="p-8 text-center border-dashed border-white/10 flex flex-col items-center justify-center gap-4">
             <div className="w-16 h-16 rounded-full bg-neonPurple/10 flex items-center justify-center text-neonPurple">
                <Briefcase size={32} />
             </div>
             <div>
               <h3 className="text-lg font-bold text-white">Start Tracking Investments</h3>
               <p className="text-gray-400 text-sm max-w-md mx-auto mt-2">
                 Add your stocks, crypto, or other assets to visualize your net worth growth and ROI over time.
               </p>
             </div>
             <NeonButton variant="purple" onClick={() => setShowAddInvestment(true)}>
               Add First Asset
             </NeonButton>
          </GlassCard>
        )}
      </div>
    </div>
  );
};
