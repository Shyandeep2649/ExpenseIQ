
import React, { useState } from 'react';
import { GlassCard, NeonButton, GradientText } from './UIComponents';
import { CreditCard, Plus, ChevronRight, ShieldCheck, Trash2, Save, X, Edit2 } from './Icons';
import { PaymentCard } from '../types';

interface CardsTabProps {
  cards: PaymentCard[];
  onUpdateCards: (cards: PaymentCard[]) => void;
  onBack: () => void;
}

export const CardsTab: React.FC<CardsTabProps> = ({ cards, onUpdateCards, onBack }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cardForm, setCardForm] = useState<Partial<PaymentCard>>({ 
    number: '', 
    holder: '', 
    expiry: '', 
    cvv: '',
    provider: 'Visa'
  });

  const getProvider = (number: string): PaymentCard['provider'] => {
    if (number.startsWith('4')) return 'Visa';
    if (number.startsWith('5')) return 'Mastercard';
    if (number.startsWith('3')) return 'Amex';
    return 'Other';
  };

  const handleInputChange = (field: keyof PaymentCard, value: string) => {
    setCardForm(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'number') {
        updated.provider = getProvider(value);
      }
      return updated;
    });
  };

  const handleEditClick = (card: PaymentCard) => {
    setCardForm(card);
    setEditingId(card.id);
    setIsEditing(true);
  };

  const handleAddNewClick = () => {
    setCardForm({ number: '', holder: '', expiry: '', cvv: '', provider: 'Other' });
    setEditingId(null);
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!cardForm.number || !cardForm.holder) return; // Basic validation

    if (editingId) {
      // Update existing
      onUpdateCards(cards.map(c => c.id === editingId ? { ...c, ...cardForm } as PaymentCard : c));
    } else {
      // Add new
      const newCard: PaymentCard = {
        id: Date.now().toString(),
        number: cardForm.number || '',
        holder: cardForm.holder || '',
        expiry: cardForm.expiry || '',
        cvv: cardForm.cvv || '',
        provider: cardForm.provider || 'Other',
      };
      onUpdateCards([...cards, newCard]);
    }
    setIsEditing(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to remove this card?")) {
      onUpdateCards(cards.filter(c => c.id !== id));
      if (editingId === id) {
        setIsEditing(false);
        setEditingId(null);
      }
    }
  };

  const getGradient = (provider: string) => {
    switch (provider) {
      case 'Visa': return 'from-neonPurple to-blue-600';
      case 'Mastercard': return 'from-orange-500 to-red-600';
      case 'Amex': return 'from-blue-400 to-cyan-300';
      default: return 'from-gray-700 to-gray-900';
    }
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
          Manage <GradientText>Cards</GradientText>
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {cards.map(card => (
          <div key={card.id} className="relative group">
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${getGradient(card.provider)} rounded-2xl blur opacity-30 group-hover:opacity-75 transition duration-500`}></div>
              <div className="relative h-48 rounded-2xl bg-gradient-to-br from-gray-900 to-black border border-white/10 p-6 flex flex-col justify-between shadow-2xl">
                  <div className="flex justify-between items-start">
                      <CreditCard className="text-white/80" />
                      <span className="font-display font-bold text-white/50 italic">{card.provider}</span>
                  </div>
                  <div>
                      <div className="text-gray-400 text-xs mb-1">Card Number</div>
                      <div className="font-mono text-lg tracking-widest text-white">
                         {card.number.replace(/\d{4}(?=.)/g, '**** ')}
                      </div>
                  </div>
                  <div className="flex justify-between items-center">
                      <div>
                          <div className="text-gray-400 text-xs">Expires</div>
                          <div className="text-white text-sm">{card.expiry}</div>
                      </div>
                      <div className="flex gap-2">
                          <button 
                            onClick={() => handleEditClick(card)}
                            className="p-2 hover:bg-white/10 rounded-full text-blue-400 transition-colors"
                          >
                             <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(card.id)}
                            className="p-2 hover:bg-white/10 rounded-full text-red-400 transition-colors"
                          >
                             <Trash2 size={16} />
                          </button>
                      </div>
                  </div>
              </div>
          </div>
        ))}

        {/* Add/Edit Form Area */}
        {isEditing ? (
          <GlassCard className="col-span-1 sm:col-span-2 p-6 animate-in fade-in zoom-in duration-300 border-neonBlue/30">
             <div className="flex justify-between items-center mb-4">
               <h3 className="font-bold text-white flex items-center gap-2">
                 {editingId ? <Edit2 size={18} className="text-neonBlue" /> : <Plus size={18} className="text-neonBlue" />} 
                 {editingId ? 'Edit Card Details' : 'Link New Card'}
               </h3>
               <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-white">
                 <X size={18} />
               </button>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">Card Number</label>
                  <input 
                    placeholder="0000 0000 0000 0000"
                    value={cardForm.number}
                    onChange={e => handleInputChange('number', e.target.value)}
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white focus:outline-none focus:border-neonBlue transition-colors font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">Card Holder</label>
                  <input 
                    placeholder="Name on Card"
                    value={cardForm.holder}
                    onChange={e => handleInputChange('holder', e.target.value)}
                    className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white focus:outline-none focus:border-neonBlue transition-colors"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">Expires</label>
                      <input 
                        placeholder="MM/YY"
                        value={cardForm.expiry}
                        onChange={e => handleInputChange('expiry', e.target.value)}
                        className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white focus:outline-none focus:border-neonBlue transition-colors text-center"
                      />
                   </div>
                   <div>
                      <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">CVV</label>
                      <input 
                        type="password"
                        placeholder="123"
                        value={cardForm.cvv}
                        onChange={e => handleInputChange('cvv', e.target.value)}
                        className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white focus:outline-none focus:border-neonBlue transition-colors text-center"
                      />
                   </div>
                </div>
             </div>
             
             <div className="mt-6 flex justify-end gap-3">
               <button 
                 onClick={() => setIsEditing(false)}
                 className="px-6 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-sm font-bold"
               >
                 Cancel
               </button>
               <NeonButton onClick={handleSave} className="flex items-center gap-2">
                 <Save size={18} /> {editingId ? 'Update Card' : 'Save Card'}
               </NeonButton>
             </div>
          </GlassCard>
        ) : (
          <button 
            onClick={handleAddNewClick}
            className="h-48 rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-3 text-gray-500 hover:text-white hover:border-neonBlue/50 hover:bg-white/5 transition-all duration-300"
          >
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                  <Plus size={24} />
              </div>
              <span className="font-bold text-sm">Link New Card</span>
          </button>
        )}
      </div>

      <GlassCard className="p-4 flex items-center gap-3 bg-blue-900/10 border-blue-500/20">
         <ShieldCheck className="text-blue-400" />
         <div>
            <h4 className="font-bold text-sm text-blue-100">Bank-Grade Security</h4>
            <p className="text-xs text-blue-200/60">Your payment details are encrypted and never stored on our servers.</p>
         </div>
      </GlassCard>
    </div>
  );
};
