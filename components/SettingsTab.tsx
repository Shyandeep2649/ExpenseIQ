
import React, { useState, useRef } from 'react';
import { GlassCard, NeonButton, GradientText } from './UIComponents';
import { AppSettings, IncomeSource, Budget, Transaction, TransactionType } from '../types';
import { Settings, Globe, Bell, ShieldCheck, Briefcase, DollarSign, Plus, Trash2, AlertCircle, Edit2, Save, CheckCircle2, MapPin, RefreshCw, Smartphone, Mail, MessageSquare, ChevronRight, CalendarDays, Paperclip, Download, X, Wallet, Check } from './Icons';

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (s: AppSettings) => void;
  incomeSources: IncomeSource[];
  onUpdateIncome: (s: IncomeSource[]) => void;
  budgets: Budget[];
  onUpdateBudgets: (b: Budget[]) => void;
  transactions: Transaction[];
  onScanMessages: () => void;
  onBack: () => void;
  onAddTransaction: (t: Transaction | Transaction[]) => void;
  onUpdateTransaction: (t: Transaction) => void;
}

export const SettingsTab: React.FC<SettingsProps> = ({ 
  settings, onUpdateSettings, 
  incomeSources, onUpdateIncome,
  budgets, onUpdateBudgets,
  transactions,
  onScanMessages,
  onBack,
  onAddTransaction,
  onUpdateTransaction
}) => {
  const [activeSection, setActiveSection] = useState<'General' | 'Financial' | 'Data' | 'AI'>('General');
  const [newIncome, setNewIncome] = useState<Partial<IncomeSource>>({ 
    type: 'Salary', 
    frequency: 'Monthly', 
    name: '', 
    amount: undefined,
    startDate: new Date().toISOString().split('T')[0],
    attachment: undefined,
    attachmentName: undefined
  });
  
  // Edit State for Income
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [editIncomeForm, setEditIncomeForm] = useState<Partial<IncomeSource>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const [newBudget, setNewBudget] = useState<{ category: string; limit: string }>({ category: '', limit: '' });
  const [isEditingBudgets, setIsEditingBudgets] = useState(false);
  const [isDetectingCurrency, setIsDetectingCurrency] = useState(false);
  
  // State for inline editing budgets
  const [editingBudgetCategory, setEditingBudgetCategory] = useState<string | null>(null);
  const [editingBudgetLimit, setEditingBudgetLimit] = useState<string>('');

  // State for AI Review
  const [reviewEditingId, setReviewEditingId] = useState<string | null>(null);
  const [reviewEditCategory, setReviewEditCategory] = useState<string>('');

  const currencies = [
    { code: 'USD', symbol: '$' },
    { code: 'EUR', symbol: '€' },
    { code: 'GBP', symbol: '£' },
    { code: 'JPY', symbol: '¥' },
    { code: 'INR', symbol: '₹' },
  ];

  const handleCurrencyChange = (code: string) => {
    const selected = currencies.find(c => c.code === code);
    if (selected) {
      onUpdateSettings({ ...settings, currencyCode: selected.code, currencySymbol: selected.symbol });
    }
  };

  const handleAutoDetectCurrency = async () => {
    setIsDetectingCurrency(true);

    const supportedCurrencies: Record<string, string> = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'INR': '₹'
    };

    // Mapping for accurate fallback detection
    const countryToCurrency: Record<string, string> = {
      'US': 'USD',
      'GB': 'GBP', 'UK': 'GBP',
      'JP': 'JPY',
      'IN': 'INR',
      // Eurozone
      'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR', 'ES': 'EUR', 'NL': 'EUR', 
      'BE': 'EUR', 'AT': 'EUR', 'PT': 'EUR', 'FI': 'EUR', 'IE': 'EUR', 
      'GR': 'EUR', 'LU': 'EUR', 'CY': 'EUR', 'EE': 'EUR', 'LV': 'EUR',
      'LT': 'EUR', 'MT': 'EUR', 'SK': 'EUR', 'SI': 'EUR'
    };

    // Default safe fallback as requested
    let detectedCurrencyCode = 'INR';

    try {
      let detectedCountryCode: string | null = null;

      // 1. Try Primary IP Lookup (ipwho.is)
      try {
        const response = await fetch('https://ipwho.is/');
        if (response.ok) {
           const data = await response.json();
           if (data.success && data.country_code) {
             detectedCountryCode = data.country_code;
           }
        }
      } catch (e) {
        // Silent failure, proceed to next method
      }

      // 2. Try Secondary IP Lookup (ipapi.co) if primary failed
      if (!detectedCountryCode) {
        try {
          const response = await fetch('https://ipapi.co/json/');
          if (response.ok) {
            const data = await response.json();
             // ipapi.co returns 'country_code' (e.g. US) or 'country' (US)
            if (data.country_code) {
              detectedCountryCode = data.country_code;
            } else if (data.country && data.country.length === 2) {
              detectedCountryCode = data.country;
            }
          }
        } catch (e) {
          // Silent failure
        }
      }

      // 3. Fallback to Device Locale
      if (!detectedCountryCode) {
        try {
          const locale = navigator.language || (navigator.languages && navigator.languages[0]);
          if (locale) {
            // e.g. "en-US", "en-GB", "ja-JP"
            const parts = locale.split('-');
            if (parts.length > 1) {
               detectedCountryCode = parts[parts.length - 1].toUpperCase();
            }
          }
        } catch (e) {
           // Silent failure
        }
      }

      // 4. Determine Currency based on Country
      if (detectedCountryCode) {
         // Specific rule for India
         if (detectedCountryCode === 'IN') {
            detectedCurrencyCode = 'INR';
         } 
         // Map other supported countries
         else if (countryToCurrency[detectedCountryCode]) {
            detectedCurrencyCode = countryToCurrency[detectedCountryCode];
         }
      }

    } catch (globalError) {
       // Absolute failsafe
       detectedCurrencyCode = 'INR';
    } finally {
      // 5. Apply Settings
      const symbol = supportedCurrencies[detectedCurrencyCode] || '₹';
      
      onUpdateSettings({
        ...settings,
        currencyCode: detectedCurrencyCode,
        currencySymbol: symbol
      });

      setIsDetectingCurrency(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean = false) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (isEdit) {
            setEditIncomeForm(prev => ({ ...prev, attachment: result, attachmentName: file.name }));
        } else {
            setNewIncome(prev => ({ ...prev, attachment: result, attachmentName: file.name }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAttachment = (isEdit: boolean = false) => {
    if (isEdit) {
        setEditIncomeForm(prev => ({ ...prev, attachment: undefined, attachmentName: undefined }));
        if (editFileInputRef.current) editFileInputRef.current.value = '';
    } else {
        setNewIncome(prev => ({ ...prev, attachment: undefined, attachmentName: undefined }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const addIncomeSource = () => {
    if (newIncome.name && newIncome.amount) {
      const dateStr = newIncome.startDate || new Date().toISOString().split('T')[0];
      const isoDate = dateStr.includes('T') ? dateStr : new Date(dateStr).toISOString();

      const txsToAdd: Transaction[] = [];

      // Create the main Income Transaction
      const incomeTx: Transaction = {
        id: 'inc-' + Date.now().toString(),
        amount: Number(newIncome.amount),
        currency: settings.currencyCode,
        category: newIncome.type || 'Income',
        merchant: newIncome.name,
        date: isoDate,
        type: TransactionType.Income,
        isRecurring: newIncome.frequency !== 'One-time',
        description: `Income source added: ${newIncome.frequency}`
      };
      
      txsToAdd.push(incomeTx);

      // Check for Backdated Income
      const startDateObj = new Date(dateStr);
      const today = new Date();
      // Normalize to midnight for comparison
      const startDay = new Date(startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate());
      const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      if (startDay < todayDay) {
        // It's in the past
        const userBalanceStr = window.prompt(
            `You are adding a past income source (Date: ${dateStr}).\n\n` +
            `To keep your records accurate, please enter your CURRENT TOTAL WALLET BALANCE so we can adjust it correctly:`, 
            ""
        );

        if (userBalanceStr !== null && userBalanceStr.trim() !== "" && !isNaN(Number(userBalanceStr))) {
             const targetBalance = Number(userBalanceStr);
             
             // Calculate what the system thinks the balance is currently (sum of all valid txs up to now)
             // We use all transactions because 'current' implies the state before this new addition
             const currentSystemBalance = transactions.reduce((acc, t) => t.type === TransactionType.Income ? acc + t.amount : acc - t.amount, 0);
             
             // The system will add 'incomeTx.amount' momentarily.
             // We need: (currentSystemBalance + incomeTx.amount + Adjustment) = targetBalance
             // Adjustment = targetBalance - (currentSystemBalance + incomeTx.amount)
             
             const projectedBalance = currentSystemBalance + incomeTx.amount;
             const adjustmentNeeded = targetBalance - projectedBalance;

             if (Math.abs(adjustmentNeeded) > 0.01) {
                 txsToAdd.push({
                    id: 'bal-adj-' + Date.now(),
                    amount: Math.abs(adjustmentNeeded),
                    currency: settings.currencyCode,
                    category: 'Balance Correction',
                    merchant: 'System Adjustment',
                    date: new Date().toISOString(), // Adjustment happens NOW
                    type: adjustmentNeeded > 0 ? TransactionType.Income : TransactionType.Expense,
                    description: 'Manual balance correction for backdated income'
                 });
             }
        }
      }
      
      // 1. Add to Income Sources list
      onUpdateIncome([...incomeSources, { 
        id: Date.now().toString(), 
        name: newIncome.name, 
        amount: Number(newIncome.amount), 
        type: newIncome.type as any, 
        frequency: newIncome.frequency as any,
        startDate: dateStr,
        attachment: newIncome.attachment,
        attachmentName: newIncome.attachmentName
      }]);

      // 2. Add Transactions (Income + Potential Adjustment)
      onAddTransaction(txsToAdd);

      // Reset Form
      setNewIncome({ 
        type: 'Salary', 
        frequency: 'Monthly', 
        name: '', 
        amount: undefined,
        startDate: new Date().toISOString().split('T')[0],
        attachment: undefined,
        attachmentName: undefined
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const startEditIncome = (src: IncomeSource) => {
      setEditingIncomeId(src.id);
      setEditIncomeForm({ ...src });
  };

  const cancelEditIncome = () => {
      setEditingIncomeId(null);
      setEditIncomeForm({});
  };

  const saveEditedIncome = () => {
      if (editingIncomeId && editIncomeForm.name && editIncomeForm.amount) {
          onUpdateIncome(incomeSources.map(src => 
              src.id === editingIncomeId ? { ...src, ...editIncomeForm } as IncomeSource : src
          ));
          setEditingIncomeId(null);
          setEditIncomeForm({});
      }
  };

  const removeIncome = (id: string) => {
    onUpdateIncome(incomeSources.filter(i => i.id !== id));
  };

  const addBudget = () => {
    if (newBudget.category && newBudget.limit) {
      if (!budgets.some(b => b.category.toLowerCase() === newBudget.category.trim().toLowerCase())) {
        onUpdateBudgets([...budgets, { category: newBudget.category.trim(), limit: Number(newBudget.limit) }]);
        setNewBudget({ category: '', limit: '' });
      }
    }
  };

  const removeBudget = (category: string) => {
    onUpdateBudgets(budgets.filter(b => b.category !== category));
  };

  const handleBudgetChange = (category: string, limit: number) => {
    onUpdateBudgets(budgets.map(b => b.category === category ? { ...b, limit } : b));
  };

  const togglePermission = (type: 'readSms' | 'readEmail') => {
    // Safety check: ensure activeScans object exists to prevent crashes
    const currentActiveScans = settings.activeScans || { readSms: false, readEmail: false };
    const isCurrentlyActive = currentActiveScans[type];
    
    if (isCurrentlyActive) {
       // Turning OFF scan
       const newActiveScans = { ...currentActiveScans, [type]: false };
       const anyActive = newActiveScans.readSms || newActiveScans.readEmail;
       
       // If no scans are active, status goes to Disabled.
       // If some scans remain, we keep current status (likely Active, or Failed if it was failing)
       const newStatus = anyActive ? settings.detectionStatus : 'Disabled';

       onUpdateSettings({
         ...settings,
         activeScans: newActiveScans,
         detectionStatus: newStatus
       });
    } else {
       // Turning ON scan
       const hasPermission = settings.permissions[type];
       if (hasPermission) {
           // Permission already granted, just enable the scan
           onUpdateSettings({
               ...settings,
               activeScans: { ...currentActiveScans, [type]: true },
               detectionStatus: 'Active'
           });
       } else {
           // Request permission via confirmation dialog
           const confirmed = window.confirm(
              `Allow ExpenseIQ to access your ${type === 'readSms' ? 'SMS messages' : 'Emails'}?\n\n` + 
              `We only scan for financial transaction data (banks, receipts). No personal messages are stored or read.`
           );
           
           if (confirmed) {
               onUpdateSettings({
                   ...settings,
                   permissions: { ...settings.permissions, [type]: true },
                   activeScans: { ...currentActiveScans, [type]: true },
                   detectionStatus: 'Active'
               });
           }
       }
    }
  };

  const calculateSpent = (category: string) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    return transactions
      .filter(t => 
        t.type === TransactionType.Expense && 
        t.category === category &&
        new Date(t.date).getMonth() === currentMonth &&
        new Date(t.date).getFullYear() === currentYear
      )
      .reduce((acc, t) => acc + t.amount, 0);
  };

  const formatCurrency = (amount: number) => {
    if (settings.currencyPosition === 'last') {
      return `${amount.toLocaleString()}${settings.currencySymbol}`;
    }
    return `${settings.currencySymbol}${amount.toLocaleString()}`;
  };

  // --- AI Review Handlers ---
  const handleConfirmReview = (t: Transaction) => {
    onUpdateTransaction({ ...t, needsReview: false });
  };

  const handleStartReviewEdit = (t: Transaction) => {
    setReviewEditingId(t.id);
    setReviewEditCategory(t.category);
  };

  const handleSaveReviewEdit = (t: Transaction) => {
    onUpdateTransaction({ ...t, category: reviewEditCategory, needsReview: false });
    setReviewEditingId(null);
    setReviewEditCategory('');
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'General':
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 grid grid-cols-1 sm:grid-cols-2 gap-6 md:space-y-0">
             <GlassCard className="p-4 h-full flex flex-col">
                <h3 className="flex items-center gap-2 font-display font-medium tracking-wide mb-4 text-white">
                  <Globe className="w-5 h-5 text-neonBlue" /> Currency & Format
                </h3>
                <div className="flex gap-2 flex-wrap mb-4">
                  {currencies.map(c => (
                    <button
                      key={c.code}
                      onClick={() => handleCurrencyChange(c.code)}
                      className={`px-4 py-2 rounded-xl border ${settings.currencyCode === c.code ? 'bg-neonBlue text-black border-neonBlue' : 'border-white/20 text-gray-400 hover:border-white'}`}
                    >
                      {c.symbol} {c.code}
                    </button>
                  ))}
                </div>

                <button 
                    onClick={handleAutoDetectCurrency}
                    disabled={isDetectingCurrency}
                    className="flex items-center gap-2 text-xs text-neonBlue hover:text-white transition-colors disabled:opacity-50 mb-4"
                >
                    {isDetectingCurrency ? <RefreshCw className="animate-spin" size={12} /> : <MapPin size={12} />}
                    {isDetectingCurrency ? "Locating..." : "Auto-detect from location"}
                </button>
                
                <div className="mt-auto border-t border-white/10 pt-4">
                  <label className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-2 block">Symbol Position</label>
                  <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
                    <button
                      onClick={() => onUpdateSettings({ ...settings, currencyPosition: 'first' })}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${settings.currencyPosition === 'first' ? 'bg-white/10 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                      First ({settings.currencySymbol}1,234)
                    </button>
                    <button
                      onClick={() => onUpdateSettings({ ...settings, currencyPosition: 'last' })}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${settings.currencyPosition === 'last' ? 'bg-white/10 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                      Last (1,234{settings.currencySymbol})
                    </button>
                  </div>
                </div>
             </GlassCard>

             <GlassCard className="p-4 space-y-4 h-full">
                <h3 className="flex items-center gap-2 font-display font-medium tracking-wide mb-2 text-white">
                  <Bell className="w-5 h-5 text-neonPurple" /> Notifications
                </h3>
                {Object.entries(settings.notifications).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                    <span className="capitalize text-gray-300">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <button 
                      onClick={() => onUpdateSettings({
                        ...settings, 
                        notifications: { ...settings.notifications, [key]: !val }
                      })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${val ? 'bg-neonGreen' : 'bg-gray-700'}`}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform ${val ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>
                ))}
             </GlassCard>
          </div>
        );

      case 'Financial':
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
             <GlassCard className="p-4 max-w-lg">
               <h3 className="font-bold text-gray-400 mb-2">Daily Expense Limit</h3>
               <div className="flex items-center gap-2">
                 {settings.currencyPosition === 'first' && (
                   <span className="text-2xl font-bold text-neonBlue">{settings.currencySymbol}</span>
                 )}
                 <input 
                   type="number" 
                   value={settings.dailyExpenseLimit || ''}
                   placeholder="0"
                   onChange={(e) => onUpdateSettings({...settings, dailyExpenseLimit: Number(e.target.value)})}
                   className={`bg-transparent text-2xl font-bold text-white focus:outline-none w-full border-b border-white/20 focus:border-neonBlue ${settings.currencyPosition === 'last' ? 'text-right' : ''}`}
                 />
                 {settings.currencyPosition === 'last' && (
                   <span className="text-2xl font-bold text-neonBlue">{settings.currencySymbol}</span>
                 )}
               </div>
             </GlassCard>

             {/* Grid items-start ensures cards don't stretch to match height */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6 items-start">
               <GlassCard className="p-4 flex flex-col">
                 <h3 className="flex items-center gap-2 font-display font-medium tracking-wide mb-4 text-white">
                    <Briefcase className="w-5 h-5 text-emerald-400" /> Income Sources
                 </h3>
                 <div className="space-y-3 mb-4 flex-1">
                   {incomeSources.map(src => {
                     const isEditing = editingIncomeId === src.id;

                     if (isEditing) {
                        return (
                            <div key={src.id} className="bg-white/10 p-3 rounded-lg border border-neonBlue/50 space-y-2 animate-in fade-in">
                                <input 
                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-neonBlue transition-colors" 
                                    value={editIncomeForm.name} 
                                    onChange={(e) => setEditIncomeForm({...editIncomeForm, name: e.target.value})}
                                    placeholder="Name"
                                />
                                <div className="flex gap-2">
                                    <input 
                                        type="number"
                                        className="w-1/2 bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-neonBlue transition-colors" 
                                        value={editIncomeForm.amount} 
                                        onChange={(e) => setEditIncomeForm({...editIncomeForm, amount: Number(e.target.value)})}
                                        placeholder="Amount"
                                    />
                                    <select 
                                        className="w-1/2 bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-gray-300 focus:outline-none focus:border-neonBlue transition-colors"
                                        value={editIncomeForm.type}
                                        onChange={(e) => setEditIncomeForm({...editIncomeForm, type: e.target.value as any})}
                                    >
                                        <option value="Salary">Salary</option>
                                        <option value="Freelance">Freelance</option>
                                        <option value="Rental">Rental</option>
                                        <option value="Investment">Investment</option>
                                    </select>
                                </div>
                                <div className="flex gap-2">
                                    <select 
                                        className="w-1/2 bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-gray-300 focus:outline-none focus:border-neonBlue transition-colors"
                                        value={editIncomeForm.frequency}
                                        onChange={(e) => setEditIncomeForm({...editIncomeForm, frequency: e.target.value as any})}
                                    >
                                        <option value="Monthly">Monthly</option>
                                        <option value="Yearly">Yearly</option>
                                        <option value="One-time">One-time</option>
                                    </select>
                                    <input 
                                        type="date"
                                        className="w-1/2 bg-black/40 border border-white/10 rounded-lg p-2 text-sm text-gray-300 focus:outline-none focus:border-neonBlue transition-colors [color-scheme:dark]"
                                        value={editIncomeForm.startDate}
                                        onChange={(e) => setEditIncomeForm({...editIncomeForm, startDate: e.target.value})}
                                    />
                                </div>
                                
                                {/* Edit File Attachment */}
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="file" 
                                        ref={editFileInputRef}
                                        className="hidden" 
                                        onChange={(e) => handleFileUpload(e, true)}
                                    />
                                    <button 
                                        onClick={() => editFileInputRef.current?.click()}
                                        className="flex items-center gap-1 text-[10px] bg-white/5 hover:bg-white/10 px-2 py-1 rounded text-gray-300"
                                    >
                                        <Paperclip size={10} /> {editIncomeForm.attachmentName ? 'Change Slip' : 'Attach Slip'}
                                    </button>
                                    {editIncomeForm.attachmentName && (
                                        <div className="flex items-center gap-1 text-[10px] text-neonBlue bg-neonBlue/10 px-2 py-1 rounded">
                                            <span className="truncate max-w-[80px]">{editIncomeForm.attachmentName}</span>
                                            <button onClick={() => removeAttachment(true)}><X size={10} /></button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-2 pt-2">
                                    <button onClick={saveEditedIncome} className="flex-1 bg-neonGreen/20 text-neonGreen text-xs font-bold py-1.5 rounded flex items-center justify-center gap-1">
                                        <CheckCircle2 size={12} /> Save
                                    </button>
                                    <button onClick={cancelEditIncome} className="flex-1 bg-white/5 text-gray-400 text-xs font-bold py-1.5 rounded">
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        );
                     }

                     return (
                        <div key={src.id} className="flex flex-col bg-white/5 p-3 rounded-lg border border-transparent hover:border-white/10 transition-colors">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="font-bold flex items-center gap-2">
                                        {src.name}
                                        {src.attachment && (
                                            <a href={src.attachment} download={src.attachmentName || 'salary_slip'} className="text-gray-500 hover:text-neonBlue transition-colors" title="Download Slip">
                                                <Paperclip size={12} />
                                            </a>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-400">
                                        {src.type} • {src.frequency}
                                    </div>
                                    <div className="text-[10px] text-gray-500 mt-0.5">
                                        Started: {src.startDate ? new Date(src.startDate).toLocaleDateString() : 'N/A'}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-mono text-emerald-400 font-bold">+{formatCurrency(src.amount)}</div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-white/5">
                                <button onClick={() => startEditIncome(src)} className="text-gray-500 hover:text-neonBlue transition-colors p-1" title="Edit">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={() => removeIncome(src.id)} className="text-gray-500 hover:text-red-400 transition-colors p-1" title="Delete">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                     );
                   })}
                   {incomeSources.length === 0 && <div className="text-gray-500 text-sm italic">No income sources added.</div>}
                 </div>
                 
                 <div className="mt-auto space-y-2 pt-4 border-t border-white/10">
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        placeholder="Source Name" 
                        value={newIncome.name || ''}
                        onChange={e => setNewIncome({...newIncome, name: e.target.value})}
                        className="bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:outline-none focus:border-neonBlue transition-colors col-span-2 placeholder-gray-500" 
                      />
                      <input 
                        type="number"
                        placeholder="Amount" 
                        value={newIncome.amount || ''}
                        onChange={e => setNewIncome({...newIncome, amount: Number(e.target.value)})}
                        className="bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:outline-none focus:border-neonBlue transition-colors col-span-1 placeholder-gray-500" 
                      />
                      <input 
                        type="date"
                        value={newIncome.startDate}
                        onChange={e => setNewIncome({...newIncome, startDate: e.target.value})}
                        className="bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:outline-none focus:border-neonBlue transition-colors col-span-1 [color-scheme:dark] text-gray-300" 
                      />
                      <select
                         value={newIncome.type}
                         onChange={e => setNewIncome({...newIncome, type: e.target.value as any})}
                         className="bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:outline-none focus:border-neonBlue transition-colors text-gray-300"
                      >
                         <option value="Salary">Salary</option>
                         <option value="Freelance">Freelance</option>
                         <option value="Rental">Rental</option>
                         <option value="Investment">Investment</option>
                         <option value="Passive">Passive</option>
                      </select>
                      <select
                         value={newIncome.frequency}
                         onChange={e => setNewIncome({...newIncome, frequency: e.target.value as any})}
                         className="bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:outline-none focus:border-neonBlue transition-colors text-gray-300"
                      >
                         <option value="Monthly">Monthly</option>
                         <option value="Yearly">Yearly</option>
                         <option value="One-time">One-time</option>
                      </select>
                      
                      {/* Attachment Input */}
                      <div className="col-span-2 flex items-center gap-2">
                         <input 
                            type="file" 
                            ref={fileInputRef}
                            className="hidden" 
                            onChange={(e) => handleFileUpload(e, false)}
                         />
                         <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2 px-3 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-gray-400 hover:text-white hover:border-white/30 w-full transition-colors"
                         >
                            <Paperclip size={14} /> 
                            {newIncome.attachmentName ? newIncome.attachmentName : 'Attach Salary Slip (Optional)'}
                         </button>
                         {newIncome.attachmentName && (
                            <button onClick={() => removeAttachment(false)} className="text-gray-500 hover:text-red-400">
                                <X size={16} />
                            </button>
                         )}
                      </div>
                    </div>
                    <NeonButton variant="green" onClick={addIncomeSource} className="w-full py-2 text-sm">Add Income Source</NeonButton>
                 </div>
               </GlassCard>

               <GlassCard className="p-4 flex flex-col">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="flex items-center gap-2 font-display font-medium tracking-wide text-white">
                        <Wallet className="w-5 h-5 text-neonPurple" /> Monthly Budgets
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">Manage spending limits</p>
                    </div>
                    <button 
                      onClick={() => setIsEditingBudgets(!isEditingBudgets)} 
                      className={`p-2 rounded-lg transition-colors ${isEditingBudgets ? 'bg-neonBlue/20 text-neonBlue' : 'text-gray-400 hover:text-white'}`}
                      title={isEditingBudgets ? "Done" : "Manage Budgets"}
                    >
                      {isEditingBudgets ? <CheckCircle2 size={18} /> : <Edit2 size={18} />}
                    </button>
                  </div>
                  
                  <div className="space-y-2 mb-6 flex-1">
                    {budgets.map(b => {
                      const spent = calculateSpent(b.category);
                      const percentage = b.limit > 0 ? Math.min((spent / b.limit) * 100, 100) : 0;
                      let progressColor = 'bg-neonBlue';
                      if (spent > b.limit) progressColor = 'bg-red-500';
                      else if (percentage >= 80) progressColor = 'bg-yellow-400';

                      const isEditingThis = editingBudgetCategory === b.category;

                      return (
                        <div key={b.category} className="group flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                          <div className="flex items-center gap-3 flex-1">
                             {isEditingBudgets && (
                               <button 
                                 onClick={() => removeBudget(b.category)} 
                                 className="text-red-400 hover:bg-red-500/20 p-1.5 rounded-full transition-colors animate-in zoom-in duration-200"
                                 title="Delete Budget"
                               >
                                 <Trash2 size={14} />
                               </button>
                             )}
                             <div className="flex flex-col flex-1 mr-4">
                                <span className="font-bold text-sm">{b.category}</span>
                                {!isEditingThis && (
                                  <div className="w-full h-1.5 bg-black/50 rounded-full mt-1.5 overflow-hidden">
                                    <div 
                                      className={`h-full ${progressColor} transition-all duration-500 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)]`}
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                )}
                             </div>
                          </div>
                          
                          {isEditingThis ? (
                            <div className="flex items-center gap-2 animate-in fade-in duration-200">
                              <input 
                                type="number"
                                value={editingBudgetLimit}
                                onChange={(e) => setEditingBudgetLimit(e.target.value)}
                                autoFocus
                                onKeyDown={(e) => {
                                  if(e.key === 'Enter') {
                                    handleBudgetChange(b.category, Number(editingBudgetLimit));
                                    setEditingBudgetCategory(null);
                                  }
                                }}
                                className="w-24 bg-black/50 border border-neonBlue/50 rounded-lg px-3 py-1.5 text-right text-white focus:outline-none focus:border-neonBlue transition-colors"
                              />
                              <button 
                                onClick={() => {
                                  handleBudgetChange(b.category, Number(editingBudgetLimit));
                                  setEditingBudgetCategory(null);
                                }}
                                className="p-1.5 bg-neonGreen/20 text-neonGreen rounded-lg hover:bg-neonGreen/30 transition-colors"
                              >
                                <CheckCircle2 size={18} />
                              </button>
                            </div>
                          ) : (
                            <div 
                                className="text-right cursor-pointer hover:bg-white/5 p-1 -mr-1 rounded-lg transition-colors group/edit"
                                onClick={() => {
                                    setEditingBudgetCategory(b.category);
                                    setEditingBudgetLimit(b.limit.toString());
                                }}
                            >
                              <div className="font-display font-bold text-neonBlue flex items-center justify-end gap-2">
                                {formatCurrency(b.limit)}
                                <Edit2 size={10} className="opacity-0 group-hover/edit:opacity-50 text-gray-400" />
                              </div>
                              <div className="text-[10px] text-gray-500">
                                {formatCurrency(spent)} spent
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {budgets.length === 0 && (
                      <div className="text-center py-6 border border-dashed border-white/10 rounded-xl">
                        <p className="text-gray-500 text-sm">No budgets set.</p>
                      </div>
                    )}
                  </div>

                  <div className={`mt-auto transition-all duration-300 ${isEditingBudgets ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                     <h4 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">Add New Category</h4>
                     <div className="flex gap-3 mb-3">
                       <input 
                         placeholder="Category" 
                         value={newBudget.category}
                         onChange={e => setNewBudget({...newBudget, category: e.target.value})}
                         className="flex-1 w-full bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:border-neonBlue focus:outline-none transition-colors placeholder-gray-600" 
                       />
                       <input 
                          type="number"
                          placeholder="Limit" 
                          value={newBudget.limit}
                          onChange={e => setNewBudget({...newBudget, limit: e.target.value})}
                          className="w-1/3 bg-black/40 p-3 rounded-xl border border-white/10 text-sm focus:border-neonBlue focus:outline-none transition-colors placeholder-gray-600"
                       />
                     </div>
                     <NeonButton 
                        variant="blue" 
                        onClick={addBudget} 
                        className="w-full py-3 text-sm flex items-center justify-center gap-2"
                        disabled={!newBudget.category || !newBudget.limit}
                     >
                       <Plus size={16} /> Set Budget
                     </NeonButton>
                  </div>
               </GlassCard>
             </div>
          </div>
        );

      case 'Data':
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
             <GlassCard className="p-6 border-blue-500/20">
               <div className="flex items-center gap-3 mb-4">
                 <ShieldCheck className="w-8 h-8 text-blue-400" />
                 <div>
                    <h3 className="font-display font-medium tracking-wide text-lg text-white">Data Connections</h3>
                    <p className="text-sm text-gray-400">Manage external data sources.</p>
                 </div>
               </div>
               
               <div className="space-y-4">
                 <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                   <div className="flex items-center gap-3">
                     <div className="p-2 bg-neonBlue/10 rounded-lg text-neonBlue">
                       <MessageSquare size={20} />
                     </div>
                     <div>
                       <div className="font-bold text-sm">SMS Access</div>
                       <div className="text-xs text-gray-400">Scan for transaction alerts</div>
                     </div>
                   </div>
                   <button 
                     type="button"
                     onClick={() => togglePermission('readSms')}
                     className={`w-12 h-6 rounded-full p-1 transition-colors ${settings.activeScans?.readSms ? 'bg-neonBlue' : 'bg-gray-700'}`}
                   >
                     <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform ${settings.activeScans?.readSms ? 'translate-x-6' : 'translate-x-0'}`} />
                   </button>
                 </div>

                 <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                   <div className="flex items-center gap-3">
                     <div className="p-2 bg-neonPurple/10 rounded-lg text-neonPurple">
                       <Mail size={20} />
                     </div>
                     <div>
                       <div className="font-bold text-sm">Email Access</div>
                       <div className="text-xs text-gray-400">Detect bills & receipts</div>
                     </div>
                   </div>
                   <button 
                     type="button"
                     onClick={() => togglePermission('readEmail')}
                     className={`w-12 h-6 rounded-full p-1 transition-colors ${settings.activeScans?.readEmail ? 'bg-neonBlue' : 'bg-gray-700'}`}
                   >
                     <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform ${settings.activeScans?.readEmail ? 'translate-x-6' : 'translate-x-0'}`} />
                   </button>
                 </div>
               </div>

               <div className="mt-6 pt-4 border-t border-white/10">
                 <p className="text-xs text-gray-500 mb-4 flex items-start gap-2">
                   <ShieldCheck size={12} className="shrink-0 mt-0.5" />
                   Privacy Note: We only process financial data. Your personal messages are never stored. Analysis happens securely.
                 </p>
                 <NeonButton 
                   onClick={onScanMessages}
                   disabled={!settings.activeScans?.readSms && !settings.activeScans?.readEmail}
                   className="w-full flex items-center justify-center gap-2 py-3"
                 >
                   <RefreshCw size={16} /> Scan & Sync Now
                 </NeonButton>
               </div>
             </GlassCard>

             <GlassCard className="p-4 text-center mt-4">
                <button className="text-red-400 font-bold flex items-center justify-center gap-2 w-full hover:bg-red-500/10 p-2 rounded-lg transition-colors">
                    <Trash2 size={16} /> Clear All Data & Reset
                </button>
            </GlassCard>
          </div>
        );

      case 'AI':
        const pendingReviews = transactions.filter(t => t.needsReview);
        
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
             <GlassCard className="p-6 text-center border-neonBlue/20 max-w-2xl mx-auto min-h-[400px]">
               <ShieldCheck className="w-12 h-12 text-neonBlue mx-auto mb-4" />
               <h3 className="text-lg font-display font-medium tracking-wide mb-2">AI Transaction Review</h3>
               <p className="text-sm text-gray-400 mb-6">
                 Review transactions where the AI detected low confidence. Your corrections help improve accuracy.
               </p>

               {pendingReviews.length > 0 ? (
                 <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-700">
                   {pendingReviews.map(t => {
                     const isEditing = reviewEditingId === t.id;

                     return (
                        <div key={t.id} className="bg-white/5 rounded-xl p-4 text-left border border-white/5 hover:border-white/10 transition-colors">
                          <div className="flex items-start gap-3 mb-3">
                            <AlertCircle className="text-yellow-400 shrink-0 mt-1" size={16} />
                            <div className="flex-1">
                              <div className="flex justify-between items-start">
                                <p className="text-sm font-bold text-white">{t.merchant}</p>
                                <span className="font-mono text-xs text-gray-400">{formatCurrency(t.amount)}</span>
                              </div>
                              <p className="text-xs text-gray-400 mt-1">
                                {new Date(t.date).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="animate-in fade-in slide-in-from-top-2">
                               <label className="text-[10px] text-gray-500 font-bold uppercase block mb-1">Update Category</label>
                               <div className="flex gap-2">
                                  <input 
                                    value={reviewEditCategory}
                                    onChange={(e) => setReviewEditCategory(e.target.value)}
                                    className="flex-1 bg-black/40 border border-white/20 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:border-neonBlue"
                                    autoFocus
                                  />
                                  <button 
                                    onClick={() => handleSaveReviewEdit(t)}
                                    className="p-1.5 bg-neonBlue/20 text-neonBlue rounded-lg hover:bg-neonBlue/30"
                                  >
                                    <Check size={16} />
                                  </button>
                                  <button 
                                    onClick={() => setReviewEditingId(null)}
                                    className="p-1.5 bg-white/5 text-gray-400 rounded-lg hover:bg-white/10"
                                  >
                                    <X size={16} />
                                  </button>
                               </div>
                            </div>
                          ) : (
                            <div>
                               <p className="text-xs text-gray-400 mb-3">
                                 Categorized as <span className="text-white font-bold bg-white/10 px-1.5 py-0.5 rounded ml-1">{t.category}</span>. Correct?
                               </p>
                               <div className="flex gap-2">
                                 <button 
                                   onClick={() => handleConfirmReview(t)}
                                   className="flex-1 bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                                 >
                                   <Check size={12} /> Yes, Confirm
                                 </button>
                                 <button 
                                   onClick={() => handleStartReviewEdit(t)}
                                   className="flex-1 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                                 >
                                   <Edit2 size={12} /> No, Edit
                                 </button>
                               </div>
                            </div>
                          )}
                        </div>
                     );
                   })}
                 </div>
               ) : (
                 <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <CheckCircle2 className="w-12 h-12 mb-3 text-gray-700" />
                    <p className="text-sm font-medium">All transactions verified.</p>
                    <p className="text-xs mt-1 text-gray-600">No low-confidence flags detected.</p>
                 </div>
               )}
             </GlassCard>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 pb-24">
       <div className="flex flex-col gap-4">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <button 
                  onClick={onBack}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                >
                  <ChevronRight className="rotate-180" size={20} />
                </button>
                <h2 className="text-2xl font-display font-medium tracking-wide text-white">
                  <GradientText>Settings</GradientText>
                </h2>
            </div>
            
            <div className="flex p-1 bg-white/5 rounded-xl md:w-auto w-full overflow-x-auto">
              {['General', 'Financial', 'Data', 'AI'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveSection(tab as any)}
                  className={`flex-1 md:flex-none md:px-6 py-2 text-sm font-bold rounded-lg transition-all whitespace-nowrap ${activeSection === tab ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
         </div>
       </div>

       {renderSection()}
    </div>
  );
};
