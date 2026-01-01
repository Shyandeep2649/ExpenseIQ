
import React, { useState, useEffect, useRef } from 'react';
import { SplashScreen } from './components/SplashScreen';
import { LayoutDashboard, PieChart, FileText, Settings, User, Plus, Crown, ShieldCheck, AlertCircle, RefreshCw, X } from './components/Icons';
import { DashboardTab } from './components/DashboardTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { ProfileTab } from './components/ProfileTab';
import { SettingsTab } from './components/SettingsTab';
import { ReportsTab } from './components/ReportsTab';
import { PlansTab } from './components/PlansTab';
import { GoalsTab } from './components/GoalsTab';
import { CardsTab } from './components/CardsTab';
import { AddTransactionModal } from './components/AddTransactionModal';
import { NotificationCenter } from './components/NotificationCenter';
import { GlassCard, NeonButton } from './components/UIComponents';
import { Tab, Transaction, TransactionType, Budget, Subscription, AppSettings, IncomeSource, Investment, PaymentCard, AppNotification, UserProfile } from './types';
import { generateInsights, generateForecast, simulateMessageScan } from './services/geminiService';
import { detectAnomalies } from './services/notificationService';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { supabase } from './services/supabaseClient';
import { Session } from '@supabase/supabase-js';

// Added Missing Component: NavButton
const NavButton: React.FC<{ 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode; 
  label: string 
}> = ({ active, onClick, icon, label }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-12 md:w-16 h-full transition-all duration-300 ${active ? 'text-neonBlue' : 'text-gray-500 hover:text-white'}`}
  >
    <div className={`transition-transform duration-300 ${active ? '-translate-y-1' : ''}`}>
      {icon}
    </div>
    <span className={`text-[10px] font-bold transition-opacity duration-300 ${active ? 'opacity-100' : 'opacity-0 md:opacity-50'} hidden md:block`}>
      {label}
    </span>
    {active && <div className="w-1 h-1 bg-neonBlue rounded-full shadow-[0_0_5px_#00f3ff] mt-1" />}
  </button>
);

// Initial Data - Empty for New User
const INITIAL_TRANSACTIONS: Transaction[] = [];

const INITIAL_BUDGETS: Budget[] = [];

const INITIAL_SUBSCRIPTIONS: Subscription[] = [];

const INITIAL_INCOME: IncomeSource[] = [];

const INITIAL_INVESTMENTS: Investment[] = [];

const INITIAL_CARDS: PaymentCard[] = [];

const INITIAL_SETTINGS: AppSettings = {
  currencySymbol: '$',
  currencyCode: 'USD',
  currencyPosition: 'first',
  dailyExpenseLimit: 0,
  enableBiometric: false,
  notifications: {
    budgetAlerts: true,
    billReminders: true,
    unusualActivity: true
  },
  permissions: {
    readSms: false,
    readEmail: false
  },
  activeScans: {
    readSms: false,
    readEmail: false
  },
  detectionStatus: 'Disabled',
  lastScanTime: null
};

// Default profile name changed to empty to track initial state
const INITIAL_USER_PROFILE: UserProfile = {
  name: '',
  email: '',
  accountStatus: 'Signed In',
  bio: 'Secure financial data terminal initialized.',
  primaryUsage: 'Personal',
  enableCloudBackup: true,
  lastBackup: new Date().toISOString(),
  syncDevices: true,
  storeLocalOnly: false,
  allowAnalytics: true
};

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  
  // Onboarding State
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem('expenseiq_onboarding_completed');
  });

  const [activeTab, setActiveTab] = useState<Tab>(Tab.Dashboard);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialInput, setModalInitialInput] = useState('');
  
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(INITIAL_SUBSCRIPTIONS);
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>(INITIAL_INCOME);
  const [investments, setInvestments] = useState<Investment[]>(INITIAL_INVESTMENTS);
  const [cards, setCards] = useState<PaymentCard[]>(INITIAL_CARDS);
  
  // Initialize Settings from LocalStorage with DEEP MERGE to prevent missing objects
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('expenseiq_settings');
      if (!saved) return INITIAL_SETTINGS;
      const parsed = JSON.parse(saved);
      
      // Perform deep merge for critical nested objects like permissions
      return {
        ...INITIAL_SETTINGS,
        ...parsed,
        permissions: {
          ...INITIAL_SETTINGS.permissions,
          ...(parsed.permissions || {})
        },
        activeScans: {
          ...INITIAL_SETTINGS.activeScans,
          ...(parsed.activeScans || {
            // Migration for existing users: if permission was on, assume scan is on
            readSms: parsed.permissions?.readSms || false,
            readEmail: parsed.permissions?.readEmail || false
          })
        },
        notifications: {
          ...INITIAL_SETTINGS.notifications,
          ...(parsed.notifications || {})
        }
      };
    } catch (e) {
      return INITIAL_SETTINGS;
    }
  });

  // Initialize Profile with persistence check
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('expenseiq_user_profile');
      if (saved) return JSON.parse(saved);
      return INITIAL_USER_PROFILE;
    } catch (e) {
      return INITIAL_USER_PROFILE;
    }
  });

  const [activePlan, setActivePlan] = useState<string>('Basic');

  const [insight, setInsight] = useState<string>("Initializing...");
  const [forecast, setForecast] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [welcomeMsg, setWelcomeMsg] = useState<string>('');

  // Permission Flow States
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showFailureBanner, setShowFailureBanner] = useState(false);
  
  // Welcome Message Ref
  const hasGreetedRef = useRef(false);

  // Helper: Name Generation Logic from Email
  const generateDisplayNameFromEmail = (email: string): string => {
    if (!email) return '';
    // 1. Extract part before @
    const namePart = email.split('@')[0];
    // 2. Remove numeric characters
    const cleaned = namePart.replace(/[0-9]/g, '');
    // 3. Split by non-alphabetic characters
    const tokens = cleaned.split(/[^a-zA-Z]/).filter(Boolean);
    // 4. Capitalize first letter of each word and join with space
    const formatted = tokens
      .map(t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase())
      .join(' ');
    
    return formatted || 'ExpenseIQ User';
  };

  // Authentication Effect
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      
      // Detect Password Recovery Event
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveringPassword(true);
      }

      if (session) {
        // Handle User Profile Initialization
        setUserProfile(prev => {
          const newEmail = session.user.email || prev.email;
          const hasGeneratedBefore = localStorage.getItem(`expenseiq_name_gen_${session.user.id}`);
          
          let newName = prev.name;
          
          // Only generate if name is currently empty AND we haven't auto-generated for this UID yet
          if (!newName && !hasGeneratedBefore) {
            newName = generateDisplayNameFromEmail(newEmail);
            localStorage.setItem(`expenseiq_name_gen_${session.user.id}`, 'true');
          }

          return { 
            ...prev, 
            email: newEmail, 
            name: newName,
            accountStatus: 'Signed In' 
          };
        });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Persist settings whenever they change
  useEffect(() => {
    localStorage.setItem('expenseiq_settings', JSON.stringify(settings));
  }, [settings]);

  // Persist profile whenever it changes
  useEffect(() => {
    localStorage.setItem('expenseiq_user_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  // Sync Detection Status with Permissions & User Preference
  useEffect(() => {
    if (!loading && session) {
       // Check if permissions are actually granted AND user wants scanning on
       const isSmsActive = settings.permissions.readSms && settings.activeScans.readSms;
       const isEmailActive = settings.permissions.readEmail && settings.activeScans.readEmail;
       const shouldBeActive = isSmsActive || isEmailActive;

       // Sanity Check: If permission revoked (external), disable active scan
       if (!settings.permissions.readSms && settings.activeScans.readSms) {
          setSettings(prev => ({ ...prev, activeScans: { ...prev.activeScans, readSms: false } }));
       }
       if (!settings.permissions.readEmail && settings.activeScans.readEmail) {
          setSettings(prev => ({ ...prev, activeScans: { ...prev.activeScans, readEmail: false } }));
       }

       // Update Runtime Status
       if (shouldBeActive && settings.detectionStatus === 'Disabled') {
           setSettings(prev => ({ ...prev, detectionStatus: 'Active' }));
       } else if (!shouldBeActive && settings.detectionStatus !== 'Disabled') {
           // If scans are off, status MUST be Disabled (handles 'Active' and 'Failed' cases)
           setSettings(prev => ({ ...prev, detectionStatus: 'Disabled' }));
       }
    }
  }, [loading, settings.permissions, settings.activeScans, settings.detectionStatus, session]); 

  // Initial Permission Prompt Timer
  useEffect(() => {
     if (!loading && session) {
        const timer = setTimeout(() => {
           // Check if permissions have not been enabled yet
           const hasPermissions = settings.permissions.readSms || settings.permissions.readEmail;
           if (!hasPermissions) {
              setShowPermissionModal(true);
           }
        }, 1500);
        return () => clearTimeout(timer);
     }
  }, [loading, session]);

  // Runtime Monitoring for Detection Health
  useEffect(() => {
    const isSmsActive = settings.permissions.readSms && settings.activeScans.readSms;
    const isEmailActive = settings.permissions.readEmail && settings.activeScans.readEmail;

    if (!loading && session && (isSmsActive || isEmailActive)) {
      const checkHealth = () => {
        if (settings.detectionStatus === 'Failed') {
          setShowFailureBanner(true);
        }
      };
      const interval = setInterval(checkHealth, 10000);
      return () => clearInterval(interval);
    } else {
      setShowFailureBanner(false);
    }
  }, [loading, settings.permissions, settings.activeScans, settings.detectionStatus, session]);

  // Automatic Currency Detection based on IP
  useEffect(() => {
    if (!session) return;
    const detectCurrency = async () => {
      const supportedCurrencies: Record<string, string> = {
        'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'INR': '₹'
      };

      const updateSettings = (code: string) => {
        if (code && supportedCurrencies[code]) {
          setSettings(prev => {
             if (prev.currencyCode === code) return prev;
             return { ...prev, currencyCode: code, currencySymbol: supportedCurrencies[code] };
          });
          return true;
        }
        return false;
      };

      try {
        const response = await fetch('https://ipwho.is/');
        if (response.ok) {
           const data = await response.json();
           if (data.success && data.currency && data.currency.code) {
             if (updateSettings(data.currency.code)) return;
           }
        }
        const response2 = await fetch('https://ipapi.co/json/');
        if (response2.ok) {
           const data = await response2.json();
           if (updateSettings(data.currency)) return;
        }
      } catch (e) {}
    };
    detectCurrency();
  }, [session]);

  // Welcome Message Logic (Header) - Festival Aware & Royal Theme
  useEffect(() => {
    if (!loading && session && userProfile.name && !hasGreetedRef.current) {
        const now = new Date();
        const hrs = now.getHours();
        const timeGreeting = hrs < 5 ? "Good Night" : hrs < 12 ? "Good Morning" : hrs < 17 ? "Good Afternoon" : "Good Evening";
        
        const cleanName = userProfile.name.trim();
        const firstName = cleanName.split(' ')[0] || 'User';
        const displayName = firstName.charAt(0).toUpperCase() + firstName.slice(1);

        const visits = parseInt(localStorage.getItem('expenseiq_visits') || '0');
        let msg = '';
        
        // Festival Checker
        const m = now.getMonth() + 1; // 1-12
        const d = now.getDate();
        const y = now.getFullYear();
        let festival = null;

        // Fixed Festivals
        if (m === 1 && d === 1) festival = `Happy New Year, ${displayName} 🎉`;
        else if (m === 2 && d === 14) festival = `Happy Valentine's, ${displayName} 💖`;
        else if (m === 10 && d === 31) festival = `Happy Halloween, ${displayName} 🎃`;
        else if (m === 12 && d === 25) festival = `Merry Christmas, ${displayName} 🎄`;
        
        // Dynamic Festivals (Approx for 2024/2025 support)
        // Holi: Mar 25 (2024), Mar 14 (2025)
        else if ((y === 2024 && m === 3 && d === 25) || (y === 2025 && m === 3 && d === 14)) festival = `Happy Holi, ${displayName} 🎨`;
        // Diwali: Nov 1 (2024), Oct 20 (2025)
        else if ((y === 2024 && m === 11 && d === 1) || (y === 2025 && m === 10 && d === 20)) festival = `Happy Diwali, ${displayName} 🪔`;

        // Selection Logic
        if (festival) {
            msg = festival;
        } else if (visits === 0) {
            msg = `Welcome to your empire, ${displayName} 👑`;
        } else {
             const variants = [
                `${timeGreeting}, ${displayName}. Your throne awaits 👑`,
                `Command your wealth, ${displayName} 💎`,
                `Ready to rule, ${displayName}? 🚀`,
                `The treasury is open, ${displayName} ✨`,
                `Welcome back, Your Highness ${displayName} 🏰`,
                `Sovereign of Savings, ${displayName} ⚔️`,
                `${timeGreeting}, ${displayName} ⚡`
             ];
             msg = variants[Math.floor(Math.random() * variants.length)];
        }
        
        setWelcomeMsg(msg);
        localStorage.setItem('expenseiq_visits', (visits + 1).toString());
        hasGreetedRef.current = true;
    }
  }, [loading, session, userProfile.name]);

  // AI Update Logic (Restored to only handle Insight)
  useEffect(() => {
    if (!loading && session) {
       if (transactions.length > 0) {
         generateInsights(transactions).then(aiText => {
            setInsight(aiText);
         });
       } else {
         setInsight("Add your first transaction to unlock AI insights.");
       }
       if (transactions.length >= 5) {
          generateForecast(transactions, budgets, incomeSources).then(setForecast);
       } else {
          setForecast(null);
       }
    }
  }, [loading, transactions, budgets, incomeSources, session]);

  // Real-time Notification Detection
  useEffect(() => {
    if (!loading && session) {
      const detectedAlerts = detectAnomalies(transactions, settings);
      setNotifications(prev => {
        const prevMap = new Map(prev.map(n => [n.id, n]));
        const merged = [...prev];
        detectedAlerts.forEach(alert => {
          if (!prevMap.has(alert.id)) merged.unshift(alert); 
        });
        const currentAlertIds = new Set(detectedAlerts.map(n => n.id));
        return merged.filter(n => {
           if (n.type === 'balance' || n.type === 'spending') return currentAlertIds.has(n.id);
           return true; 
        });
      });
    }
  }, [transactions, settings, loading, session]);

  const handleAddTransaction = (t: Transaction | Transaction[]) => {
    setTransactions(prev => {
      const newItems = Array.isArray(t) ? t : [t];
      return [...newItems, ...prev];
    });
  };

  const handleUpdateTransaction = (updatedT: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updatedT.id ? updatedT : t));
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const handleScanMessages = async () => {
    try {
      // Must have at least one active preference
      const activeSms = settings.permissions.readSms && settings.activeScans.readSms;
      const activeEmail = settings.permissions.readEmail && settings.activeScans.readEmail;

      if (!activeSms && !activeEmail) {
        setShowPermissionModal(true);
        return;
      }

      setSettings(prev => ({ ...prev, detectionStatus: 'Active' }));
      
      // Pass the effective permissions and current currency symbol
      const rawText = await simulateMessageScan({ 
          readSms: activeSms, 
          readEmail: activeEmail 
      }, settings.currencySymbol);
      
      setSettings(prev => ({ 
        ...prev, 
        lastScanTime: Date.now(), 
        detectionStatus: 'Active'
      }));

      setModalInitialInput(rawText);
      setIsModalOpen(true);
    } catch (error) {
       console.error("Scan failed", error);
       setSettings(prev => ({ ...prev, detectionStatus: 'Failed' }));
       setShowFailureBanner(true);
    }
  };

  const handleEnablePermissions = () => {
    // Force enable both for the splash modal flow
    setSettings(prev => ({
      ...prev,
      permissions: { readSms: true, readEmail: true },
      activeScans: { readSms: true, readEmail: true },
      detectionStatus: 'Active'
    }));
    setShowPermissionModal(false);
  };

  const handleManualAddOpen = () => {
    setModalInitialInput('');
    setIsModalOpen(true);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setIsRecoveringPassword(false);
    setUserProfile(INITIAL_USER_PROFILE);
    localStorage.removeItem('expenseiq_user_profile');
    hasGreetedRef.current = false;
  };

  const handleUpdateProfile = (newProfile: UserProfile) => {
    // If user clicks "Sign Out" in ProfileTab, we handle it
    if (newProfile.accountStatus === 'Guest' && userProfile.accountStatus === 'Signed In') {
      handleSignOut();
      return;
    }
    setUserProfile(newProfile);
  };

  const handleOnboardingComplete = () => {
    localStorage.setItem('expenseiq_onboarding_completed', 'true');
    setShowOnboarding(false);
  };

  if (authLoading) {
    return <SplashScreen onComplete={() => {}} />; // Keep splash while checking session
  }

  // Pre-Authentication Flow (Onboarding or Login)
  // Also show AuthScreen if we are in Password Recovery mode (even if session exists)
  if (!session || isRecoveringPassword) {
    if (showOnboarding && !isRecoveringPassword) {
      return <OnboardingScreen onComplete={handleOnboardingComplete} />;
    }
    return <AuthScreen initialMode={isRecoveringPassword ? 'updatePassword' : 'login'} onCompleteRecovery={() => setIsRecoveringPassword(false)} />;
  }

  // Authenticated App Flow
  if (loading) {
    return <SplashScreen onComplete={() => setLoading(false)} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case Tab.Dashboard: return <DashboardTab transactions={transactions} insight={insight} budgets={budgets} onUpdateBudgets={setBudgets} settings={settings} onNavigate={setActiveTab} incomeSources={incomeSources} />;
      case Tab.Analytics: return <AnalyticsTab transactions={transactions} settings={settings} forecast={forecast} investments={investments} onUpdateInvestments={setInvestments} />;
      case Tab.Reports: return <ReportsTab />;
      case Tab.Settings: return <SettingsTab settings={settings} onUpdateSettings={setSettings} incomeSources={incomeSources} onUpdateIncome={setIncomeSources} budgets={budgets} onUpdateBudgets={setBudgets} transactions={transactions} onScanMessages={handleScanMessages} onBack={() => setActiveTab(Tab.Profile)} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} />;
      case Tab.Profile: return <ProfileTab subscriptions={subscriptions} onUpdateSubscriptions={setSubscriptions} settings={settings} onNavigateToSettings={() => setActiveTab(Tab.Settings)} userProfile={userProfile} onUpdateProfile={handleUpdateProfile} activePlan={activePlan} onNavigateToPlans={() => setActiveTab(Tab.Plans)} transactions={transactions} onUpdateSettings={setSettings} />;
      case Tab.Plans: return <PlansTab settings={settings} activePlan={activePlan} onUpdatePlan={setActivePlan} />;
      case Tab.Goals: return <GoalsTab settings={settings} onBack={() => setActiveTab(Tab.Dashboard)} />;
      case Tab.Cards: return <CardsTab cards={cards} onUpdateCards={setCards} onBack={() => setActiveTab(Tab.Dashboard)} />;
      default: return <DashboardTab transactions={transactions} insight={insight} budgets={budgets} onUpdateBudgets={setBudgets} settings={settings} onNavigate={setActiveTab} incomeSources={incomeSources} />;
    }
  };

  return (
    <div className="min-h-screen bg-darkBg text-white selection:bg-neonBlue selection:text-black font-sans relative overflow-hidden">
      
      {/* Background Ambience */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] md:w-[800px] h-[500px] md:h-[800px] bg-purple-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] md:w-[800px] h-[500px] md:h-[800px] bg-neonBlue/10 rounded-full blur-[120px]"></div>
      </div>

      <main className="relative z-10 w-full sm:max-w-2xl md:max-w-4xl lg:max-w-6xl mx-auto min-h-screen flex flex-col transition-all duration-300">
        {showFailureBanner && (
          <div className="px-6 pt-4 animate-in slide-in-from-top-4">
             <GlassCard className="p-3 bg-red-500/10 border-red-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
               <div className="flex items-center gap-3">
                 <AlertCircle className="text-red-400" size={20} />
                 <div>
                   <h4 className="text-sm font-bold text-white">Automatic Detection Paused</h4>
                   <p className="text-xs text-gray-300">Background scan failed. Balances may be outdated.</p>
                 </div>
               </div>
               <div className="flex items-center gap-2 w-full sm:w-auto">
                 <button 
                   onClick={handleScanMessages} 
                   className="flex-1 sm:flex-none px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold rounded-lg transition-colors"
                 >
                   Retry
                 </button>
                 <button 
                   onClick={handleManualAddOpen} 
                   className="flex-1 sm:flex-none px-3 py-1.5 border border-white/10 hover:bg-white/5 text-white text-xs font-bold rounded-lg transition-colors"
                 >
                   Manual Entry
                 </button>
                 <button 
                   onClick={() => setShowFailureBanner(false)} 
                   className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
                 >
                   <X size={16} />
                 </button>
               </div>
             </GlassCard>
          </div>
        )}

        <header className="px-6 py-6 flex justify-between items-center bg-darkBg/50 backdrop-blur-md sticky top-0 z-20 rounded-b-2xl md:bg-transparent md:backdrop-filter-none">
          <div className="flex items-center gap-2">
            <div className="w-2 h-8 bg-neonBlue rounded-full shadow-[0_0_10px_#00f3ff]"></div>
            <div>
              <h1 className="text-xl md:text-2xl font-display font-semibold tracking-wide leading-none">
                Expense <span className="text-neonBlue">Tracker</span>
              </h1>
              {welcomeMsg && (
                <div className="text-base md:text-lg font-display font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white via-neonBlue to-purple-400 animate-in fade-in slide-in-from-left-2 mt-1.5 drop-shadow-md">
                   {welcomeMsg}
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <NotificationCenter 
                notifications={notifications} 
                onMarkRead={markNotificationRead} 
                onClearAll={clearAllNotifications}
            />
            
            <button 
               onClick={() => setActiveTab(Tab.Profile)}
               className="p-1 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
            >
              <img src="https://picsum.photos/40/40" alt="Profile" className="w-8 h-8 rounded-full border border-white/20" />
            </button>
          </div>
        </header>

        <div className="flex-1 px-4 md:px-6 pt-2 pb-28 md:pb-32">
          {renderContent()}
        </div>

        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 transition-all duration-500 ease-[cubic-bezier(0.25,0.8,0.25,1)] w-[95%] max-w-[400px] h-[70px] px-2 justify-between md:w-auto md:min-w-[600px] md:max-w-4xl md:h-[84px] md:px-8 md:gap-6 md:justify-center bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] flex items-center">
           <NavButton active={activeTab === Tab.Dashboard || activeTab === Tab.Goals || activeTab === Tab.Cards} onClick={() => setActiveTab(Tab.Dashboard)} icon={<LayoutDashboard size={20} />} label="Home" />
           <NavButton active={activeTab === Tab.Analytics} onClick={() => setActiveTab(Tab.Analytics)} icon={<PieChart size={20} />} label="Stats" />
           
           <div className="relative -top-6 md:-top-9 shrink-0 md:mx-4 transition-all duration-500 z-40">
             <button 
               onClick={handleManualAddOpen}
               className="w-14 h-14 md:w-16 md:h-16 bg-gradient-to-tr from-neonBlue to-purple-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(0,243,255,0.4)] hover:scale-110 hover:shadow-[0_0_30px_rgba(0,243,255,0.6)] transition-all duration-300 group"
             >
               <Plus className="text-white w-8 h-8 md:w-9 md:h-9 group-hover:rotate-90 transition-transform duration-300" />
             </button>
           </div>

           <NavButton active={activeTab === Tab.Plans} onClick={() => setActiveTab(Tab.Plans)} icon={<Crown size={20} />} label="Plans" />
           <NavButton active={activeTab === Tab.Profile} onClick={() => setActiveTab(Tab.Profile)} icon={<User size={20} />} label="Profile" />

        </div>
      </main>

      <AddTransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddTransaction}
        initialInput={modalInitialInput}
      />

      {showPermissionModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-500">
           <GlassCard className="max-w-md w-full p-8 border-neonBlue/30 shadow-[0_0_50px_rgba(0,0,0,0.7)]">
              <div className="flex flex-col items-center text-center mb-6">
                 <div className="w-16 h-16 rounded-full bg-neonBlue/10 flex items-center justify-center text-neonBlue mb-4 animate-pulse">
                    <ShieldCheck size={32} />
                 </div>
                 <h2 className="text-2xl font-display font-medium tracking-wide text-white mb-2">Enable Automatic Tracking?</h2>
                 <p className="text-sm text-gray-400">
                    Allow ExpenseIQ to securely scan for financial transactions.
                 </p>
              </div>

              <div className="space-y-4 mb-8">
                 <div className="flex gap-3 text-left p-3 bg-white/5 rounded-xl border border-white/5">
                    <RefreshCw className="text-neonGreen mt-1 shrink-0" size={18} />
                    <div className="text-sm">
                       <span className="block font-bold text-white">Automated Sync</span>
                       <span className="text-gray-400 text-xs">Instantly detects bank SMS & financial emails.</span>
                    </div>
                 </div>
                 <div className="flex gap-3 text-left p-3 bg-white/5 rounded-xl border border-white/5">
                    <ShieldCheck className="text-neonPurple mt-1 shrink-0" size={18} />
                    <div className="text-sm">
                       <span className="block font-bold text-white">Privacy First</span>
                       <span className="text-gray-400 text-xs">Read-only. We strictly ignore personal messages. Data stays local unless synced.</span>
                    </div>
                 </div>
                 <div className="flex gap-3 text-left p-3 bg-white/5 rounded-xl border border-white/5">
                    <Crown className="text-yellow-400 mt-1 shrink-0" size={18} />
                    <div className="text-sm">
                       <span className="block font-bold text-white">Full Control</span>
                       <span className="text-gray-400 text-xs">Review every transaction before saving. Revoke access anytime.</span>
                    </div>
                 </div>
              </div>

              <div className="space-y-3">
                 <NeonButton onClick={handleEnablePermissions} className="w-full py-3">
                    Enable Securely
                 </NeonButton>
                 <button 
                    onClick={() => setShowPermissionModal(false)}
                    className="w-full py-3 text-sm text-gray-500 hover:text-white transition-colors font-medium"
                 >
                    Skip for Now
                 </button>
              </div>
           </GlassCard>
        </div>
      )}
    </div>
  );
};

export default App;
