
import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, AlertCircle, CheckCircle2, X, Trash2 } from './Icons';
import { GlassCard } from './UIComponents';
import { AppNotification } from '../types';

interface NotificationCenterProps {
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ 
  notifications, 
  onMarkRead,
  onClearAll
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showToast, setShowToast] = useState<AppNotification | null>(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Handle Toasts: Show new high-severity notifications automatically
  useEffect(() => {
    // Logic: Find the most recent unread warning/critical notification
    const recent = notifications.find(n => !n.isRead && (n.severity === 'warning' || n.severity === 'critical'));
    // Simple logic: if the recent one is different from current toast, show it
    if (recent && (!showToast || showToast.id !== recent.id)) {
        setShowToast(recent);
        const timer = setTimeout(() => setShowToast(null), 5000); // Hide after 5s
        return () => clearTimeout(timer);
    }
  }, [notifications]);

  const getIcon = (severity: string) => {
    switch(severity) {
      case 'critical': return <AlertCircle className="text-red-500" />;
      case 'warning': return <AlertTriangle className="text-orange-400" />;
      default: return <CheckCircle2 className="text-blue-400" />;
    }
  };

  const getBorderColor = (severity: string) => {
    switch(severity) {
        case 'critical': return 'border-l-red-500 bg-red-500/5';
        case 'warning': return 'border-l-orange-500 bg-orange-500/5';
        default: return 'border-l-blue-400 bg-blue-500/5';
      }
  };

  return (
    <>
        {/* Bell Icon Trigger */}
        <div className="relative z-50">
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`p-2 rounded-full transition-all duration-300 relative ${isOpen ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-300'}`}
            >
                <Bell size={20} className={unreadCount > 0 ? 'animate-pulse' : ''} />
                {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-black shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>
                )}
            </button>

            {/* Dropdown Panel */}
            {isOpen && (
                <>
                    <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute right-0 mt-4 w-80 md:w-96 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
                        <GlassCard className="overflow-hidden border-white/20 shadow-2xl backdrop-blur-3xl bg-[#05050a]/90">
                            <div className="p-4 border-b border-white/10 flex justify-between items-center">
                                <h3 className="font-display font-bold text-sm">Notifications</h3>
                                {notifications.length > 0 && (
                                    <button 
                                        onClick={onClearAll} 
                                        className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1"
                                    >
                                        <Trash2 size={12} /> Clear All
                                    </button>
                                )}
                            </div>
                            
                            <div className="max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">
                                {notifications.length === 0 ? (
                                    <div className="p-8 text-center text-gray-500 text-xs">
                                        <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                        System Nominal. No new alerts.
                                    </div>
                                ) : (
                                    notifications.map(n => (
                                        <div 
                                            key={n.id}
                                            onClick={() => onMarkRead(n.id)}
                                            className={`p-4 border-b border-white/5 cursor-pointer transition-colors hover:bg-white/5 ${getBorderColor(n.severity)} border-l-4 ${n.isRead ? 'opacity-60' : 'opacity-100'}`}
                                        >
                                            <div className="flex gap-3">
                                                <div className="mt-1 shrink-0">{getIcon(n.severity)}</div>
                                                <div>
                                                    <h4 className={`text-sm font-bold ${n.severity === 'critical' ? 'text-red-400' : 'text-gray-200'}`}>
                                                        {n.title}
                                                    </h4>
                                                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                                        {n.message}
                                                    </p>
                                                    <span className="text-[10px] text-gray-600 mt-2 block">
                                                        {new Date(n.timestamp).toLocaleTimeString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </GlassCard>
                    </div>
                </>
            )}
        </div>

        {/* Toast Notification (Floating) */}
        {showToast && !isOpen && (
            <div className="fixed bottom-24 right-4 md:right-8 md:bottom-8 z-50 animate-in slide-in-from-bottom-10 fade-in duration-500">
                <GlassCard className={`p-4 max-w-sm flex items-start gap-3 shadow-[0_0_30px_rgba(0,0,0,0.5)] border-l-4 ${getBorderColor(showToast.severity)}`}>
                    <div className="shrink-0 pt-0.5">{getIcon(showToast.severity)}</div>
                    <div className="flex-1">
                        <h4 className="font-bold text-sm text-white mb-1">{showToast.title}</h4>
                        <p className="text-xs text-gray-300">{showToast.message}</p>
                    </div>
                    <button 
                        onClick={() => setShowToast(null)}
                        className="text-gray-500 hover:text-white"
                    >
                        <X size={14} />
                    </button>
                </GlassCard>
            </div>
        )}
    </>
  );
};
