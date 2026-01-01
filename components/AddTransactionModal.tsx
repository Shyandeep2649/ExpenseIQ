
import React, { useState, useEffect } from 'react';
import { X, Zap, CalendarDays, Trash2, Plus } from './Icons';
import { GlassCard, NeonButton } from './UIComponents';
import { parseTransactionString } from '../services/geminiService';
import { Transaction, TransactionType } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (t: Transaction | Transaction[]) => void;
  initialInput?: string;
}

export const AddTransactionModal: React.FC<Props> = ({ isOpen, onClose, onAdd, initialInput = '' }) => {
  const [input, setInput] = useState(initialInput);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // Store array of detected transactions
  const [parsedTransactions, setParsedTransactions] = useState<Partial<Transaction>[]>([]);

  // Reset or initialize when opening
  useEffect(() => {
    if (isOpen) {
      if (initialInput) {
        setInput(initialInput);
        // Auto-analyze if initial input is provided
        const autoAnalyze = async () => {
             setIsAnalyzing(true);
             const results = await parseTransactionString(initialInput);
             if (results && results.length > 0) {
               const formatted = results.map(result => {
                 // Robust Type Checking
                 const typeLower = result.type ? String(result.type).toLowerCase() : 'expense';
                 let finalType = TransactionType.Expense;
                 if (typeLower.includes('income') || typeLower.includes('credit') || typeLower.includes('deposit')) {
                     finalType = TransactionType.Income;
                 } else if (typeLower.includes('investment')) {
                     finalType = TransactionType.Investment;
                 }

                 return {
                   amount: result.amount,
                   merchant: result.merchant,
                   category: result.category,
                   date: result.date || new Date().toISOString(),
                   type: finalType,
                   currency: result.currency || 'USD'
                 };
               });
               setParsedTransactions(formatted);
             }
             setIsAnalyzing(false);
        };
        autoAnalyze();
      } else {
        setInput('');
        setParsedTransactions([]);
      }
    }
  }, [isOpen, initialInput]);

  if (!isOpen) return null;

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setIsAnalyzing(true);
    const results = await parseTransactionString(input);
    
    if (results && results.length > 0) {
      const formatted = results.map(result => {
        // Robust Type Checking
        const typeLower = result.type ? String(result.type).toLowerCase() : 'expense';
        let finalType = TransactionType.Expense;
        if (typeLower.includes('income') || typeLower.includes('credit') || typeLower.includes('deposit')) {
            finalType = TransactionType.Income;
        } else if (typeLower.includes('investment')) {
            finalType = TransactionType.Investment;
        }

        return {
          amount: result.amount,
          merchant: result.merchant,
          category: result.category,
          date: result.date || new Date().toISOString(),
          type: finalType,
          currency: result.currency || 'USD'
        };
      });
      setParsedTransactions(formatted);
    }
    setIsAnalyzing(false);
  };

  const updateTransaction = (index: number, field: keyof Transaction, value: any) => {
    const updated = [...parsedTransactions];
    updated[index] = { ...updated[index], [field]: value };
    setParsedTransactions(updated);
  };

  const removeTransaction = (index: number) => {
    const updated = [...parsedTransactions];
    updated.splice(index, 1);
    setParsedTransactions(updated);
    if (updated.length === 0) {
        // If all removed, go back to input
    }
  };

  const handleConfirm = () => {
    const transactionsToAdd: Transaction[] = [];

    parsedTransactions.forEach(pt => {
        if (pt.amount && pt.merchant) {
            transactionsToAdd.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                amount: Number(pt.amount),
                merchant: pt.merchant || 'Unknown',
                category: pt.category || 'Uncategorized',
                date: pt.date || new Date().toISOString(),
                type: pt.type || TransactionType.Expense,
                currency: pt.currency || 'USD'
            });
        }
    });

    if (transactionsToAdd.length > 0) {
        onAdd(transactionsToAdd);
    }
    
    setInput('');
    setParsedTransactions([]);
    onClose();
  };

  const handleReset = () => {
    setParsedTransactions([]);
    // If we came from initialInput, clearing might mean we want to type manually
    if (initialInput) setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <GlassCard className="w-full max-w-lg p-6 relative border-neonBlue/30 shadow-[0_0_50px_rgba(0,0,0,0.8)] max-h-[90vh] flex flex-col">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white z-10">
          <X size={24} />
        </button>

        <h2 className="text-2xl font-display font-bold mb-1 flex items-center gap-2 shrink-0">
          <Zap className="text-neonBlue" />
          AI Transaction
        </h2>
        <p className="text-xs text-gray-400 mb-6 shrink-0">
            {parsedTransactions.length > 0 
                ? "Review and edit detected transactions before saving." 
                : "Paste SMS, email, or type: '10 on tea, 5 on chips'"}
        </p>

        {parsedTransactions.length === 0 ? (
          <div className="flex-1 flex flex-col">
            <textarea
              className="w-full h-32 bg-black/40 border border-white/20 rounded-xl p-4 text-white placeholder-gray-600 focus:outline-none focus:border-neonBlue transition-colors mb-4 resize-none"
              placeholder='e.g., "Paid 45 at Starbucks and 12 at Uber" or "Received 500 from John"'
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <NeonButton 
              onClick={handleAnalyze} 
              className="w-full flex items-center justify-center gap-2"
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-b-transparent border-black"></span>
                  Processing...
                </>
              ) : (
                'Analyze with AI'
              )}
            </NeonButton>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-300">
            {/* Scrollable list */}
            <div className="overflow-y-auto space-y-3 pr-1 mb-4 scrollbar-thin scrollbar-thumb-gray-700">
                {parsedTransactions.map((t, idx) => (
                    <div key={idx} className="bg-white/5 p-3 rounded-xl border border-white/10 relative group">
                        <button 
                            onClick={() => removeTransaction(idx)}
                            className="absolute top-2 right-2 p-1 text-gray-500 hover:text-red-400 opacity-50 group-hover:opacity-100 transition-opacity"
                        >
                            <Trash2 size={14} />
                        </button>

                        <div className="grid grid-cols-2 gap-3 pr-6">
                            {/* Merchant */}
                            <div className="col-span-2 sm:col-span-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase">Merchant</label>
                                <input 
                                    value={t.merchant} 
                                    onChange={(e) => updateTransaction(idx, 'merchant', e.target.value)}
                                    className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-white focus:border-neonBlue focus:outline-none"
                                />
                            </div>

                            {/* Amount */}
                            <div className="col-span-2 sm:col-span-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase">Amount</label>
                                <input 
                                    type="number"
                                    value={t.amount} 
                                    onChange={(e) => updateTransaction(idx, 'amount', e.target.value)}
                                    className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-neonBlue font-bold focus:border-neonBlue focus:outline-none"
                                />
                            </div>

                            {/* Category */}
                            <div className="col-span-2 sm:col-span-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase">Category</label>
                                <input 
                                    value={t.category} 
                                    onChange={(e) => updateTransaction(idx, 'category', e.target.value)}
                                    className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-gray-300 focus:border-neonBlue focus:outline-none"
                                />
                            </div>

                            {/* Date Editor */}
                            <div className="col-span-2 sm:col-span-1">
                                <label className="text-[10px] text-gray-500 font-bold uppercase flex items-center gap-1">
                                    <CalendarDays size={10} /> Date
                                </label>
                                <input 
                                    type="date"
                                    value={t.date ? t.date.split('T')[0] : ''} 
                                    onChange={(e) => updateTransaction(idx, 'date', new Date(e.target.value).toISOString())}
                                    className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-gray-300 focus:border-neonBlue focus:outline-none [color-scheme:dark]"
                                />
                            </div>

                            {/* Type Selector - Crucial for override */}
                            <div className="col-span-2">
                                <label className="text-[10px] text-gray-500 font-bold uppercase">Type</label>
                                <select 
                                   value={t.type}
                                   onChange={(e) => updateTransaction(idx, 'type', e.target.value as any)}
                                   className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-sm text-white focus:border-neonBlue focus:outline-none"
                                >
                                   <option value="Expense">Expense</option>
                                   <option value="Income">Income</option>
                                   <option value="Investment">Investment</option>
                                </select>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex gap-3 shrink-0 mt-auto">
              <button 
                onClick={handleReset}
                className="flex-1 py-3 rounded-xl border border-white/20 hover:bg-white/10 transition-colors text-sm"
              >
                Cancel
              </button>
              <NeonButton onClick={handleConfirm} className="flex-1 text-sm">
                Confirm {parsedTransactions.length} Item{parsedTransactions.length !== 1 ? 's' : ''}
              </NeonButton>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
};
