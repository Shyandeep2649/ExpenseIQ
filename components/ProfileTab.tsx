
import React, { useState, useMemo } from 'react';
import { GlassCard, NeonButton } from './UIComponents';
import { 
  User, RefreshCw, CalendarDays, Plus, Play, Pause, Trash2, Zap, AlertTriangle, 
  Filter, Briefcase, LogOut, Cloud, Database, Lock, Info, Server, Smartphone, Check,
  Crown, ChevronRight, TrendingUp, TrendingDown, FileText, MessageSquare, Mail, Activity,
  Settings 
} from './Icons';
import { Subscription, AppSettings, UserProfile, UsageType, Transaction, TransactionType } from '../types';

interface ProfileProps {
  subscriptions: Subscription[];
  onUpdateSubscriptions: (subs: Subscription[]) => void;
  settings: AppSettings;
  onNavigateToSettings: () => void;
  userProfile: UserProfile;
  onUpdateProfile: (p: UserProfile) => void;
  activePlan: string;
  onNavigateToPlans: () => void;
  transactions: Transaction[];
  onUpdateSettings: (s: AppSettings) => void;
}

const ToggleRow: React.FC<{ label: string; checked: boolean; onChange: () => void; icon?: React.ReactNode; disabled?: boolean }> = ({ label, checked, onChange, icon, disabled }) => (
  <button 
    type="button"
    disabled={disabled}
    className={`w-full flex justify-between items-center py-3 border-b border-white/5 last:border-0 px-1 rounded-lg text-left group ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/5 transition-colors'}`} 
    onClick={onChange}
  >
    <div className="flex items-center gap-3">
      {icon && <div className={`transition-colors ${disabled ? 'text-gray-600' : 'text-gray-400 group-hover:text-white'}`}>{icon}</div>}
      <span className={`text-sm transition-colors ${disabled ? 'text-gray-500' : 'text-gray-200 group-hover:text-white'}`}>{label}</span>
    </div>
    <div 
      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${disabled ? 'bg-gray-800' : checked ? 'bg-neonBlue' : 'bg-gray-700'}`}
    >
      <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'} ${disabled ? 'bg-gray-500' : ''}`} />
    </div>
  </button>
);

const UsageOption: React.FC<{ label: string; value: UsageType; current: UsageType; onSelect: (v: UsageType) => void }> = ({ label, value, current, onSelect }) => (
   <button
      onClick={() => onSelect(value)}
      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
        current === value 
        ? 'bg-neonBlue/10 border-neonBlue text-neonBlue shadow-[0_0_10px_rgba(0,243,255,0.2)]' 
        : 'bg-black/20 border-white/10 text-gray-400 hover:border-white/30'
      }`}
   >
     {label}
   </button>
);

const SupportOption: React.FC<{ icon: React.ReactNode; label: string; onClick?: () => void }> = ({ icon, label, onClick }) => (
   <button 
     onClick={onClick}
     className="w-full flex justify-between items-center p-4 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group"
   >
      <div className="flex items-center gap-3">
         <div className="text-gray-400 group-hover:text-neonBlue transition-colors">{icon}</div>
         <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">{label}</span>
      </div>
      <ChevronRight size={14} className="text-gray-600 group-hover:text-white" />
   </button>
);

export const ProfileTab: React.FC<ProfileProps> = ({ 
  subscriptions, 
  onUpdateSubscriptions, 
  settings,
  onNavigateToSettings,
  userProfile,
  onUpdateProfile,
  activePlan,
  onNavigateToPlans,
  transactions,
  onUpdateSettings
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newSub, setNewSub] = useState<Partial<Subscription>>({ 
    frequency: 'Monthly', 
    currency: settings.currencyCode,
    status: 'Active',
    category: ''
  });
  
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'Name' | 'Cost' | 'Category'>('Name');

  const [viewMode, setViewMode] = useState<'Day' | 'Week' | 'Custom'>('Day');
  const [transTypeFilter, setTransTypeFilter] = useState<'All' | 'Debit' | 'Credit'>('All');
  const [customDate, setCustomDate] = useState(new Date().toISOString().split('T')[0]);
  const [customEndDate, setCustomEndDate] = useState('');
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  // Filter transactions for Profile Overview as well
  const currentTransactions = useMemo(() => {
    return transactions.filter(t => new Date(t.date) <= new Date());
  }, [transactions]);

  const updateSubStatus = (id: string, status: 'Active' | 'Paused' | 'Cancelled') => {
    onUpdateSubscriptions(subscriptions.map(s => s.id === id ? { ...s, status } : s));
  };

  const deleteSub = (id: string) => {
    onUpdateSubscriptions(subscriptions.filter(s => s.id !== id));
  };

  const handleAddSub = () => {
    if (newSub.name && newSub.cost) {
      onUpdateSubscriptions([...subscriptions, {
        id: Date.now().toString(),
        name: newSub.name,
        cost: Number(newSub.cost),
        currency: settings.currencyCode,
        renewalDate: new Date().toISOString(),
        status: 'Active',
        frequency: newSub.frequency as 'Monthly',
        category: newSub.category || 'Subscription',
        ...newSub
      } as Subscription]);
      setIsAdding(false);
      setNewSub({ frequency: 'Monthly', currency: settings.currencyCode, status: 'Active', category: '' });
    }
  };

  const formatCurrency = (amount: number) => {
    if (settings.currencyPosition === 'last') {
      return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
  };

  const filteredSubscriptions = useMemo(() => {
    return subscriptions
      .filter(s => filterCategory === 'All' || s.category === filterCategory)
      .sort((a, b) => {
        if (sortBy === 'Name') return a.name.localeCompare(b.name);
        if (sortBy === 'Cost') return b.cost - a.cost;
        if (sortBy === 'Category') return a.category.localeCompare(b.category);
        return 0;
      });
  }, [subscriptions, filterCategory, sortBy]);

  const uniqueCategories = useMemo(() => {
    return ['All', ...Array.from(new Set(subscriptions.map(s => s.category))).sort()];
  }, [subscriptions]);

  const togglePermission = (type: 'readSms' | 'readEmail') => {
    const isCurrentlyActive = settings.activeScans[type];
    
    if (isCurrentlyActive) {
       const newActiveScans = { ...settings.activeScans, [type]: false };
       const anyActive = newActiveScans.readSms || newActiveScans.readEmail;
       const newStatus = anyActive ? settings.detectionStatus : 'Disabled';
       onUpdateSettings({ ...settings, activeScans: newActiveScans, detectionStatus: newStatus });
    } else {
       const hasPermission = settings.permissions[type];
       if (hasPermission) {
           onUpdateSettings({ ...settings, activeScans: { ...settings.activeScans, [type]: true }, detectionStatus: 'Active' });
       } else {
           const confirmed = window.confirm(
              `Allow ExpenseIQ to access your ${type === 'readSms' ? 'SMS messages' : 'Emails'}?\n\n` + 
              `We only scan for financial transaction data (banks, receipts). No personal messages are stored or read.`
           );
           if (confirmed) {
               onUpdateSettings({ ...settings, permissions: { ...settings.permissions, [type]: true }, activeScans: { ...settings.activeScans, [type]: true }, detectionStatus: 'Active' });
           }
       }
    }
  };

  const filterTransactions = () => {
    let filtered = [...currentTransactions];
    const today = new Date().toISOString().split('T')[0];

    if (viewMode === 'Day') {
      filtered = filtered.filter(t => t.date.startsWith(today));
    } else if (viewMode === 'Week') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      filtered = filtered.filter(t => new Date(t.date) >= sevenDaysAgo);
    } else if (viewMode === 'Custom') {
      if (customDate) {
        if (customEndDate) {
           const start = new Date(customDate);
           const end = new Date(customEndDate);
           end.setHours(23, 59, 59, 999);
           filtered = filtered.filter(t => {
             const d = new Date(t.date);
             return d >= start && d <= end;
           });
        } else {
           filtered = filtered.filter(t => t.date.startsWith(customDate));
        }
      }
    }

    if (transTypeFilter === 'Debit') {
      filtered = filtered.filter(t => t.type === TransactionType.Expense || t.type === TransactionType.Investment);
    } else if (transTypeFilter === 'Credit') {
      filtered = filtered.filter(t => t.type === TransactionType.Income);
    }

    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const renderTransactionItem = (t: Transaction) => {
    const isIncome = t.type === TransactionType.Income;
    return (
      <div key={t.id} className="flex justify-between items-center p-3 hover:bg-white/5 rounded-lg border border-transparent hover:border-white/5 transition-colors">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            isIncome ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {isIncome ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          </div>
          <div>
            <div className="text-sm font-bold text-gray-200">{t.merchant}</div>
            <div className="text-[10px] text-gray-500">{t.category}</div>
          </div>
        </div>
        <div className={`text-sm font-mono font-bold ${
          isIncome ? 'text-emerald-400' : 'text-gray-200'
        }`}>
          {isIncome ? '+' : '-'}{formatCurrency(t.amount)}
        </div>
      </div>
    );
  };

  const renderTransactionOverview = () => {
    const displayTransactions = filterTransactions();
    
    // Group Expense and Investment as "Debit" (Outflow)
    const totalDebit = displayTransactions
      .filter(t => t.type === TransactionType.Expense || t.type === TransactionType.Investment)
      .reduce((acc, t) => acc + t.amount, 0);
      
    // Income as "Credit" (Inflow)
    const totalCredit = displayTransactions
      .filter(t => t.type === TransactionType.Income)
      .reduce((acc, t) => acc + t.amount, 0);
      
    const netBalance = totalCredit - totalDebit;

    return (
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
           <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200">
             <FileText size={16} className="text-neonBlue" /> Transaction Overview
           </h4>
           <div className="flex bg-black/40 p-1 rounded-lg border border-white/10 w-full sm:w-auto">
              {(['Day', 'Week', 'Custom'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                    viewMode === mode ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
           </div>
        </div>

        {viewMode === 'Custom' && (
           <div className="flex gap-2 animate-in fade-in slide-in-from-top-2">
              <div className="relative flex-1">
                 <CalendarDays className="absolute left-2.5 top-2.5 text-gray-500" size={14} />
                 <input 
                   type="date" 
                   value={customDate}
                   onChange={(e) => setCustomDate(e.target.value)}
                   className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-8 pr-2 text-xs text-white focus:outline-none focus:border-neonBlue transition-colors [color-scheme:dark]"
                 />
              </div>
              <div className="relative flex-1">
                 <input 
                   type="date" 
                   value={customEndDate}
                   onChange={(e) => setCustomEndDate(e.target.value)}
                   className="w-full bg-black/40 border border-white/10 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-neonBlue transition-colors [color-scheme:dark] placeholder-gray-500"
                   placeholder="End Date (Optional)"
                 />
              </div>
           </div>
        )}

        <div className="flex gap-2 border-b border-white/5 pb-4">
           {(['All', 'Debit', 'Credit'] as const).map(type => (
             <button
               key={type}
               onClick={() => setTransTypeFilter(type)}
               className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                 transTypeFilter === type 
                   ? 'bg-neonBlue/10 border-neonBlue text-neonBlue' 
                   : 'bg-transparent border-white/10 text-gray-500 hover:border-white/30'
               }`}
             >
               {type}
             </button>
           ))}
        </div>

        {viewMode !== 'Week' && (
           <div className="grid grid-cols-3 gap-2">
             <div className="bg-red-500/10 border border-red-500/20 p-2 rounded-lg text-center">
                <div className="text-[10px] text-red-400 uppercase font-bold">Expense</div>
                <div className="text-sm font-bold text-white">{formatCurrency(totalDebit)}</div>
             </div>
             <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg text-center">
                <div className="text-[10px] text-emerald-400 uppercase font-bold">Income</div>
                <div className="text-sm font-bold text-white">{formatCurrency(totalCredit)}</div>
             </div>
             <div className="bg-white/5 border border-white/10 p-2 rounded-lg text-center">
                <div className="text-[10px] text-gray-400 uppercase font-bold">Net</div>
                <div className={`text-sm font-bold ${netBalance >= 0 ? 'text-neonBlue' : 'text-yellow-400'}`}>
                   {netBalance >= 0 ? '+' : ''}{formatCurrency(netBalance)}
                </div>
             </div>
           </div>
        )}

        <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 pr-1 space-y-1">
           {viewMode === 'Week' ? (
              (() => {
                 const grouped: Record<string, Transaction[]> = {};
                 const days = [];
                 for(let i=0; i<7; i++) {
                   const d = new Date();
                   d.setDate(d.getDate() - i);
                   const dateStr = d.toISOString().split('T')[0];
                   days.push(dateStr);
                   grouped[dateStr] = displayTransactions.filter(t => t.date.startsWith(dateStr));
                 }

                 return days.map(dateStr => {
                    const dayTrans = grouped[dateStr] || [];
                    const dayDebit = dayTrans.filter(t => t.type === TransactionType.Expense || t.type === TransactionType.Investment).reduce((a, b) => a + b.amount, 0);
                    const dayCredit = dayTrans.filter(t => t.type === TransactionType.Income).reduce((a, b) => a + b.amount, 0);
                    const isExpanded = expandedDay === dateStr;

                    const hasData = dayTrans.length > 0;

                    return (
                      <div key={dateStr} className="border border-white/5 rounded-lg overflow-hidden bg-white/[0.02]">
                         <button 
                           onClick={() => setExpandedDay(isExpanded ? null : dateStr)}
                           className={`w-full flex justify-between items-center p-3 transition-colors ${isExpanded ? 'bg-white/5' : 'hover:bg-white/5'}`}
                           disabled={!hasData}
                         >
                            <div className="flex items-center gap-3">
                               <div className={`text-xs font-bold ${hasData ? 'text-white' : 'text-gray-600'}`}>
                                 {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                               </div>
                               {hasData && (
                                 <div className="flex gap-2 text-[10px]">
                                   {dayDebit > 0 && <span className="text-red-400">-{Math.round(dayDebit)}</span>}
                                   {dayCredit > 0 && <span className="text-emerald-400">+{Math.round(dayCredit)}</span>}
                                 </div>
                               )}
                            </div>
                            {hasData && <ChevronRight size={14} className={`text-gray-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />}
                         </button>
                         
                         {isExpanded && hasData && (
                            <div className="border-t border-white/5 bg-black/20 p-2 space-y-1">
                               {dayTrans.map(renderTransactionItem)}
                            </div>
                         )}
                      </div>
                    );
                 });
              })()
           ) : (
              displayTransactions.length > 0 ? (
                 displayTransactions.map(renderTransactionItem)
              ) : (
                 <div className="text-center py-8 text-gray-500 text-xs italic">
                    No transactions found for this period.
                 </div>
              )
           )}
        </div>
      </GlassCard>
    );
  };

  return (
    <div className="space-y-6 pb-24">
      {/* 1. Header & Account Info */}
      <GlassCard className="p-6 relative">
        <button 
          onClick={onNavigateToSettings}
          className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors z-10"
          aria-label="Open Settings"
        >
          <Settings size={20} />
        </button>

        <div className="flex flex-col md:flex-row gap-6">
          <div className="shrink-0 flex flex-col items-center">
             <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-neonBlue to-purple-600 p-[2px] mb-3">
               <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                 <User className="w-10 h-10 text-white" />
               </div>
             </div>
             <div className="px-3 py-1 bg-white/5 rounded-full border border-white/5 text-[10px] font-bold text-gray-300 flex items-center gap-1">
               <span className={`w-1.5 h-1.5 rounded-full ${userProfile.accountStatus === 'Signed In' ? 'bg-neonGreen' : 'bg-gray-500'}`} />
               {userProfile.accountStatus}
             </div>
          </div>
          
          <div className="flex-1 space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:pr-12">
               <div>
                 <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1 block">Profile Name</label>
                 <input 
                   value={userProfile.name}
                   onChange={e => onUpdateProfile({...userProfile, name: e.target.value})}
                   className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-neonBlue transition-colors"
                 />
               </div>
               <div>
                 <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1 block">Email ID</label>
                 <input 
                   value={userProfile.email}
                   readOnly={userProfile.accountStatus === 'Signed In'}
                   onChange={e => onUpdateProfile({...userProfile, email: e.target.value})}
                   className={`w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none transition-colors ${userProfile.accountStatus === 'Signed In' ? 'opacity-50 cursor-not-allowed' : 'focus:border-neonBlue'}`}
                 />
               </div>
             </div>
             
             <div className="flex justify-end pt-2">
                <button 
                  onClick={() => onUpdateProfile({...userProfile, accountStatus: userProfile.accountStatus === 'Signed In' ? 'Guest' : 'Signed In'})}
                  className="flex items-center gap-2 text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                >
                  <LogOut size={14} /> {userProfile.accountStatus === 'Signed In' ? 'Sign Out' : 'Sign In'}
                </button>
             </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
         <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200 mb-3">
           <Info size={16} className="text-neonBlue" /> About You
         </h4>
         <textarea 
           value={userProfile.bio}
           onChange={e => onUpdateProfile({...userProfile, bio: e.target.value.slice(0, 300)})}
           placeholder="Briefly describe how you use this expense tracker..."
           className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-300 focus:outline-none focus:border-neonBlue transition-colors min-h-[80px] resize-none"
         />
         <div className="text-right text-[10px] text-gray-500 mt-1">
           {userProfile.bio.length}/300 characters
         </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <GlassCard className="p-5 h-full flex flex-col">
           <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200 mb-4">
             <Briefcase size={16} className="text-neonPurple" /> Usage Preferences
           </h4>
           <p className="text-xs text-gray-400 mb-4">How do you primarily use ExpenseIQ?</p>
           <div className="flex flex-wrap gap-2">
             <UsageOption label="Personal" value="Personal" current={userProfile.primaryUsage} onSelect={(v) => onUpdateProfile({...userProfile, primaryUsage: v})} />
             <UsageOption label="Family" value="Family" current={userProfile.primaryUsage} onSelect={(v) => onUpdateProfile({...userProfile, primaryUsage: v})} />
             <UsageOption label="Business" value="Business" current={userProfile.primaryUsage} onSelect={(v) => onUpdateProfile({...userProfile, primaryUsage: v})} />
             <UsageOption label="Demo" value="Testing" current={userProfile.primaryUsage} onSelect={(v) => onUpdateProfile({...userProfile, primaryUsage: v})} />
           </div>
         </GlassCard>

         <GlassCard className="p-5 h-full relative overflow-hidden flex flex-col justify-between">
           <div className="absolute top-0 right-0 w-24 h-24 bg-neonBlue/5 rounded-full blur-2xl pointer-events-none"></div>
           <div>
              <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200 mb-4">
                <Zap size={16} className="text-yellow-400" /> Subscription Status
              </h4>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-2xl font-display font-medium tracking-wide text-white">{activePlan}</span>
                <span className="text-xs text-gray-400 px-2 py-0.5 rounded border border-white/10 bg-white/5">Active</span>
              </div>
              <p className="text-xs text-gray-500">
                {activePlan === 'Basic' ? 'Upgrade to unlock AI insights.' : 'Next renewal on Dec 31, 2024'}
              </p>
           </div>
           
           <button 
              onClick={onNavigateToPlans}
              className="w-full flex justify-between items-center py-3 border-t border-white/10 mt-3 group"
           >
              <div className="flex items-center gap-3">
                 <div className="text-gray-400 group-hover:text-neonBlue transition-colors">
                   <Crown size={16} />
                 </div>
                 <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                   {activePlan === 'Premium' ? 'View current plan' : 'View upgrade options'}
                 </span>
              </div>
              <ChevronRight size={14} className="text-gray-600 group-hover:text-white transition-colors" />
           </button>
         </GlassCard>
      </div>

      {renderTransactionOverview()}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <GlassCard className="p-5">
           <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200 mb-4">
             <Cloud size={16} className="text-cyan-400" /> Data & Backup
           </h4>
           <div className="space-y-1">
             <ToggleRow 
               label="Enable Cloud Backup" 
               checked={userProfile.enableCloudBackup} 
               onChange={() => onUpdateProfile({...userProfile, enableCloudBackup: !userProfile.enableCloudBackup})}
               icon={<Server size={14} />} 
               disabled={userProfile.storeLocalOnly}
             />
             <div className="flex justify-between items-center py-3 border-b border-white/5">
                <div className="flex items-center gap-3 text-gray-400">
                  <Database size={14} />
                  <span className="text-xs">Last Backup</span>
                </div>
                <span className="text-xs text-gray-500">
                  {userProfile.lastBackup ? new Date(userProfile.lastBackup).toLocaleDateString() : 'Never'}
                </span>
             </div>
             <ToggleRow 
               label="Sync Across Devices" 
               checked={userProfile.syncDevices} 
               onChange={() => onUpdateProfile({...userProfile, syncDevices: !userProfile.syncDevices})}
               icon={<Smartphone size={14} />} 
               disabled={userProfile.storeLocalOnly}
             />
           </div>
           <button 
             disabled={userProfile.storeLocalOnly}
             className={`mt-4 w-full py-2 rounded-lg border text-xs font-bold transition-colors ${
                userProfile.storeLocalOnly 
                  ? 'bg-gradient-to-r from-orange-600/20 to-amber-600/20 border-orange-500/30 text-orange-400 cursor-not-allowed'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
             }`}
           >
             Backup Now
           </button>
         </GlassCard>

         <GlassCard className="p-5">
           <h4 className="flex items-center gap-2 font-display font-medium tracking-wide text-sm text-gray-200 mb-4">
             <Lock size={16} className="text-emerald-400" /> Privacy Controls
           </h4>
           
           <div className="mb-4 bg-white/5 rounded-lg p-3 border border-white/5">
             <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold text-gray-300 flex items-center gap-2">
                   <Activity size={12} className={settings.detectionStatus === 'Active' ? 'text-neonGreen' : 'text-gray-500'} />
                   Detection Status
                </div>
                <div className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                   settings.detectionStatus === 'Active' ? 'bg-neonGreen/20 text-neonGreen border-transparent' : 
                   settings.detectionStatus === 'Failed' ? 'bg-red-500/20 text-red-500 border-transparent' : 
                   settings.detectionStatus === 'Disabled' ? 'bg-gradient-to-r from-orange-600/20 to-amber-600/20 text-orange-400 border-orange-500/30' :
                   'bg-gray-700 text-gray-400 border-transparent'
                }`}>
                   {settings.detectionStatus}
                </div>
             </div>
             {settings.lastScanTime && (
                <div className="text-[10px] text-gray-500 text-right">
                   Last Scan: {new Date(settings.lastScanTime).toLocaleTimeString()}
                </div>
             )}
           </div>

           <div className="space-y-1">
             <ToggleRow 
               label="SMS Transaction Scan" 
               checked={settings.activeScans?.readSms || false} 
               onChange={() => togglePermission('readSms')}
               icon={<MessageSquare size={14} />}
             />
             <ToggleRow 
               label="Email Receipt Scan" 
               checked={settings.activeScans?.readEmail || false} 
               onChange={() => togglePermission('readEmail')}
               icon={<Mail size={14} />}
             />
             <div className="h-px bg-white/5 my-2"></div>
             <ToggleRow 
               label="Store Local Only" 
               checked={userProfile.storeLocalOnly} 
               onChange={() => {
                  const newValue = !userProfile.storeLocalOnly;
                  onUpdateProfile({
                      ...userProfile, 
                      storeLocalOnly: newValue,
                      enableCloudBackup: newValue ? false : userProfile.enableCloudBackup,
                      syncDevices: newValue ? false : userProfile.syncDevices
                  });
               }}
             />
             <ToggleRow 
               label="Anonymous Analytics" 
               checked={userProfile.allowAnalytics} 
               onChange={() => onUpdateProfile({...userProfile, allowAnalytics: !userProfile.allowAnalytics})}
             />
           </div>
           <div className="mt-4 pt-2 border-t border-white/10">
              <button 
                onClick={() => window.confirm("Are you sure? This will wipe all data.") && console.log("Clear data")}
                className="w-full py-2 flex items-center justify-center gap-2 text-xs font-bold text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                <Trash2 size={14} /> Clear All Data
              </button>
           </div>
         </GlassCard>
      </div>

      <GlassCard className="p-4 flex flex-wrap gap-4 justify-between items-center text-[10px] text-gray-500 uppercase tracking-widest border-t-0 border-x-0 rounded-none bg-transparent shadow-none">
         <span>Version 1.0.0</span>
         <span>Build #Release</span>
         <span>Storage: {userProfile.storeLocalOnly ? 'Local' : 'Hybrid'}</span>
         <span className="flex items-center gap-1"><Zap size={10} /> Gemini AI Active</span>
      </GlassCard>

      <div className="pt-6 border-t border-white/10">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-display font-medium tracking-wide flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-neonGreen" />
            Recurring Payments
          </h3>
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="w-8 h-8 rounded-full bg-neonGreen/20 text-neonGreen flex items-center justify-center hover:bg-neonGreen/30"
          >
            <Plus size={18} />
          </button>
        </div>

        {subscriptions.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center animate-in fade-in slide-in-from-left-2 duration-300 mb-4">
             <div className="flex items-center bg-white/5 rounded-lg border border-white/5 pl-2 pr-1 py-1">
                <Filter size={12} className="text-gray-400 mr-2" />
                <select 
                   value={filterCategory}
                   onChange={(e) => setFilterCategory(e.target.value)}
                   className="bg-transparent text-xs text-white focus:outline-none border-none cursor-pointer"
                >
                   {uniqueCategories.map(cat => (
                      <option key={cat} value={cat} className="bg-darkBg">{cat}</option>
                   ))}
                </select>
             </div>
             
             <div className="flex items-center bg-white/5 rounded-lg border border-white/5 pl-2 pr-1 py-1">
                <span className="text-[10px] uppercase font-bold text-gray-500 mr-2">Sort By</span>
                <select 
                   value={sortBy}
                   onChange={(e) => setSortBy(e.target.value as any)}
                   className="bg-transparent text-xs text-white focus:outline-none border-none cursor-pointer"
                >
                   <option value="Name" className="bg-darkBg">Name</option>
                   <option value="Cost" className="bg-darkBg">Cost</option>
                   <option value="Category" className="bg-darkBg">Category</option>
                </select>
             </div>
          </div>
        )}

        {isAdding && (
          <GlassCard className="p-4 border-neonGreen/30 animate-in fade-in slide-in-from-top-4 mb-4">
            <h4 className="font-bold mb-3 text-sm text-neonGreen">Add New Recurring Payment</h4>
            <div className="space-y-3">
              <input 
                placeholder="Service Name (e.g. Netflix)"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neonGreen transition-colors"
                value={newSub.name || ''}
                onChange={e => setNewSub({...newSub, name: e.target.value})}
              />
              <input 
                placeholder="Category (e.g. Entertainment)"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neonGreen transition-colors"
                value={newSub.category || ''}
                onChange={e => setNewSub({...newSub, category: e.target.value})}
              />
              <div className="flex gap-2">
                <input 
                  type="number"
                  placeholder="Cost"
                  className="w-1/2 bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neonGreen transition-colors"
                  value={newSub.cost || ''}
                  onChange={e => setNewSub({...newSub, cost: Number(e.target.value)})}
                />
                <select 
                  className="w-1/2 bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-300 focus:outline-none focus:border-neonGreen transition-colors"
                  value={newSub.frequency}
                  onChange={e => setNewSub({...newSub, frequency: e.target.value as any})}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>
              <NeonButton variant="green" className="w-full py-2 text-sm" onClick={handleAddSub}>Track Payment</NeonButton>
            </div>
          </GlassCard>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
           {subscriptions.length === 0 && !isAdding && (
              <div className="text-center text-gray-500 py-8 col-span-full">No recurring payments tracked.</div>
           )}
           {filteredSubscriptions.map(sub => (
             <GlassCard key={sub.id} className={`p-4 transition-all border-l-4 flex flex-col h-full justify-between ${
               sub.status === 'Active' ? 'border-l-neonGreen' : 
               sub.status === 'Paused' ? 'border-l-yellow-500' : 'border-l-red-500'
             }`}>
               <div className="flex justify-between items-start mb-3">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center font-bold text-gray-400">
                     {sub.name.charAt(0)}
                   </div>
                   <div>
                     <div className="flex items-center gap-2">
                       <h4 className="font-bold">{sub.name}</h4>
                       {sub.isAiDetected && (
                         <span className="bg-neonPurple/20 text-neonPurple text-[10px] px-1.5 rounded flex items-center gap-0.5">
                           <Zap size={8} /> AI
                         </span>
                       )}
                     </div>
                     
                     <div className="flex flex-wrap gap-2 mt-1">
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-gray-300 border border-white/5 flex items-center gap-1">
                            <Briefcase size={8} className="text-gray-400" />
                            {sub.category}
                        </span>
                     </div>

                     <div className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                        <CalendarDays size={10} /> {sub.frequency} • Next: {new Date(sub.renewalDate).toLocaleDateString()}
                     </div>
                   </div>
                 </div>
                 <div className="text-right">
                   <div className="font-bold text-lg">{formatCurrency(sub.cost)}</div>
                   <div className={`text-[10px] uppercase font-bold ${
                     sub.status === 'Active' ? 'text-neonGreen' : 
                     sub.status === 'Paused' ? 'text-yellow-500' : 'text-red-500'
                   }`}>{sub.status}</div>
                 </div>
               </div>

               <div className="flex gap-2 pt-2 border-t border-white/5 mt-2">
                 {sub.status === 'Active' ? (
                   <button 
                      onClick={() => updateSubStatus(sub.id, 'Paused')}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-yellow-400"
                   >
                     <Pause size={12} /> Pause
                   </button>
                 ) : (
                   <button 
                      onClick={() => updateSubStatus(sub.id, 'Active')}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-green-400"
                   >
                     <Play size={12} /> Resume
                   </button>
                 )}
                 <button 
                    onClick={() => deleteSub(sub.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-white/5 hover:bg-red-500/20 text-xs text-red-400"
                 >
                   <Trash2 size={12} /> Remove
                 </button>
               </div>
             </GlassCard>
           ))}
        </div>

        {subscriptions.length > 0 && (
          <GlassCard className="p-4 bg-gradient-to-r from-purple-900/20 to-blue-900/20 mt-6">
             <h4 className="flex items-center gap-2 text-sm font-bold text-gray-300 mb-2">
               <AlertTriangle size={14} className="text-yellow-400" /> Spending Impact
             </h4>
             <p className="text-xs text-gray-400">
               Recurring costs consume <span className="text-white font-bold">{
                 settings.dailyExpenseLimit > 0 ? Math.round((subscriptions.filter(s => s.status === 'Active').reduce((acc, s) => acc + s.cost, 0) / (settings.dailyExpenseLimit * 30)) * 100) : 0
               }%</span> of your monthly budget capacity (based on daily limit).
             </p>
          </GlassCard>
        )}
      </div>

      <div className="pt-6 border-t border-white/10">
         <GlassCard className="p-0 overflow-hidden">
            <SupportOption icon={<User size={18} />} label="Invite a Friend" />
            <SupportOption icon={<Zap size={18} />} label="Rate App" />
            <SupportOption icon={<MessageSquare size={18} />} label="Query / Feedback" />
            <SupportOption icon={<Info size={18} />} label="FAQs" />
            <SupportOption icon={<Smartphone size={18} />} label="About App" />
         </GlassCard>
      </div>
    </div>
  );
};
