
import { Transaction, TransactionType, AppNotification, AppSettings } from '../types';

export const detectAnomalies = (
  transactions: Transaction[],
  settings: AppSettings
): AppNotification[] => {
  const notifications: AppNotification[] = [];
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const todayDate = now.getDate();

  // Helper to create consistent IDs for persistent alerts
  const createId = (prefix: string) => `${prefix}-${currentYear}-${currentMonth}`;

  // Data Partitioning
  const currentMonthTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const previousMonthTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      // Handle January rollover
      const targetMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const targetYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
  });

  // Calculate Totals
  const totalIncome = transactions
    .filter(t => t.type === TransactionType.Income)
    .reduce((sum, t) => sum + t.amount, 0);
    
  const totalExpense = transactions
    .filter(t => t.type === TransactionType.Expense)
    .reduce((sum, t) => sum + t.amount, 0);

  const currentMonthExpense = currentMonthTransactions
    .filter(t => t.type === TransactionType.Expense)
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  // --- RULE 1: Negative Balance Alert (Existing) ---
  if (balance < 0) {
    const isCritical = balance < -500;
    notifications.push({
      id: 'alert-negative-balance',
      title: isCritical ? 'Critical Overdraft' : 'Negative Balance',
      message: isCritical 
        ? `Your balance is critically low (${settings.currencySymbol}${Math.abs(balance).toFixed(2)}). Immediate action recommended.`
        : `You have exceeded your total income by ${settings.currencySymbol}${Math.abs(balance).toFixed(2)}.`,
      severity: isCritical ? 'critical' : 'warning',
      timestamp: Date.now(),
      isRead: false,
      type: 'balance'
    });
  }

  // --- RULE 2: Burn Rate & Projection (New - Intelligent) ---
  // Only run if we are at least 5 days into the month to have a valid trend
  if (todayDate > 5) {
      const dailyAverage = currentMonthExpense / todayDate;
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const projectedSpend = dailyAverage * daysInMonth;
      
      // Compare against income (if monthly income is known/estimated via previous month or settings)
      // For now, using totalIncome if it's mostly monthly, or settings limit
      const limit = settings.dailyExpenseLimit > 0 
          ? settings.dailyExpenseLimit * daysInMonth 
          : (totalIncome / (transactions.length > 0 ? (new Date().getTime() - new Date(transactions[transactions.length-1].date).getTime())/(1000*3600*24*30) : 1)); // Rough estimate if no limit

      if (limit > 0 && projectedSpend > limit * 1.2) {
          notifications.push({
              id: createId('burn-rate-warning'),
              title: 'High Burn Rate Detected',
              message: `At this pace, you'll spend ${settings.currencySymbol}${projectedSpend.toFixed(0)} this month, exceeding your typical range.`,
              severity: 'warning',
              timestamp: Date.now(),
              isRead: false,
              type: 'spending'
          });
      }
  }

  // --- RULE 3: Unusual Spike Detection (New - Intelligent) ---
  const dailySpikeThreshold = previousMonthTransactions.length > 0 
      ? (previousMonthTransactions.filter(t=>t.type===TransactionType.Expense).reduce((a,b)=>a+b.amount,0) / 30) * 3 // 3x average
      : 200; // Default fallback

  const todayStr = now.toISOString().split('T')[0];
  const todaySpike = currentMonthTransactions
      .filter(t => t.type === TransactionType.Expense && t.date.startsWith(todayStr))
      .reduce((a, b) => a + b.amount, 0);

  if (todaySpike > dailySpikeThreshold && todaySpike > 50) {
       notifications.push({
          id: `spike-${todayStr}`,
          title: 'Unusual Spending Spike',
          message: `You've spent ${settings.currencySymbol}${todaySpike.toFixed(0)} today, which is significantly higher than your daily average.`,
          severity: 'info',
          timestamp: Date.now(),
          isRead: false,
          type: 'spending'
       });
  }

  // --- RULE 4: High Category Spend Distribution (Existing) ---
  if (totalExpense > 0) {
    const expensesByCategory: Record<string, number> = {};
    
    currentMonthTransactions
      .filter(t => t.type === TransactionType.Expense)
      .forEach(t => {
        expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
      });

    let maxCategory = '';
    let maxAmount = 0;

    Object.entries(expensesByCategory).forEach(([cat, amt]) => {
      if (amt > maxAmount) {
        maxAmount = amt;
        maxCategory = cat;
      }
    });

    const percentage = (maxAmount / currentMonthExpense) * 100;

    if (percentage > 40 && maxAmount > 100) {
      notifications.push({
        id: createId(`high-spend-${maxCategory}`),
        title: 'High Spending Alert',
        message: `${maxCategory} accounts for ${percentage.toFixed(0)}% of your monthly expenses. Consider reviewing this category.`,
        severity: percentage > 60 ? 'critical' : 'warning',
        timestamp: Date.now(),
        isRead: false,
        type: 'spending'
      });
    }
  }

  // --- RULE 5: Daily Limit Breach (Existing) ---
  if (settings.dailyExpenseLimit > 0) {
    const todaySpend = currentMonthTransactions
      .filter(t => t.type === TransactionType.Expense && t.date.startsWith(todayStr))
      .reduce((sum, t) => sum + t.amount, 0);

    if (todaySpend > settings.dailyExpenseLimit) {
      notifications.push({
        id: `daily-limit-${todayStr}`,
        title: 'Daily Limit Exceeded',
        message: `You've spent ${settings.currencySymbol}${todaySpend} today, exceeding your limit of ${settings.currencySymbol}${settings.dailyExpenseLimit}.`,
        severity: 'warning',
        timestamp: Date.now(),
        isRead: false,
        type: 'budget'
      });
    }
  }

  return notifications;
};
