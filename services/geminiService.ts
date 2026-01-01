
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, Budget, IncomeSource, TransactionType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const parseTransactionString = async (input: string): Promise<any[]> => {
  const modelId = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the following financial text (SMS, email snippet, or natural language input) and extract ALL transaction details.
    The input might contain multiple transactions separated by commas, 'and', or newlines.
    
    CRITICAL INSTRUCTIONS FOR 'TYPE':
    - If the text implies money LEAVING the account (spent, paid, debit, purchase, sent), type is 'Expense'.
    - If the text implies money ENTERING the account (received, credit, deposit, salary, refund), type MUST be 'Income'.
    - If investing in stocks/crypto, type is 'Investment'.
    
    Input text: "${input}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER, description: "The numeric value of the transaction" },
              currency: { type: Type.STRING, description: "The currency code, default to USD if unknown" },
              merchant: { type: Type.STRING, description: "The name of the entity paid or paying" },
              category: { type: Type.STRING, description: "A short categorization of the expense/income" },
              date: { type: Type.STRING, description: "ISO 8601 date string" },
              type: { type: Type.STRING, description: "Strictly one of: Expense, Income, Investment" },
              confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 1" }
            },
            required: ["amount", "merchant", "category", "type"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    const result = JSON.parse(text);
    return Array.isArray(result) ? result : [result];
  } catch (error) {
    console.error("Gemini Parsing Error:", error);
    return [];
  }
};

export const simulateMessageScan = async (permissions: { readSms: boolean; readEmail: boolean }, currencySymbol: string = '$'): Promise<string> => {
    // Check permissions
    if (!permissions.readSms && !permissions.readEmail) {
        throw new Error("Permission denied: No access to SMS or Email.");
    }

    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    let messages: string[] = [];
    const s = currencySymbol;

    if (permissions.readSms) {
        messages.push(
            `[SMS] Bank Alert: You spent ${s}45.20 at Whole Foods Market on 2024-05-15.`,
            `[SMS] Credit Card: Payment received for ${s}200.00. Thank you.`,
            `[SMS] Transfer: You received ${s}150.00 from John Doe via Zelle.`
        );
    }

    if (permissions.readEmail) {
        messages.push(
            `[Email] Spotify: Your monthly subscription of ${s}11.99 has been processed.`,
            `[Email] Uber Receipts: Your ride on Tuesday was ${s}24.50.`
        );
    }

    return messages.join('\n');
};

export const generateInsights = async (transactions: Transaction[]): Promise<string> => {
    // strict data check
    if (!transactions || transactions.length === 0) {
        return "Welcome! Add your first transaction to unlock AI insights.";
    }

    // --- Intelligent Trend Analysis Logic (Deterministic) ---
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = lastMonthDate.getMonth();
    const lastMonthYear = lastMonthDate.getFullYear();

    const currentMonthTx = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const lastMonthTx = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear;
    });

    const calculateTotal = (txs: Transaction[], type: TransactionType) => 
        txs.filter(t => t.type === type).reduce((sum, t) => sum + t.amount, 0);

    const currSpend = calculateTotal(currentMonthTx, TransactionType.Expense);
    const prevSpend = calculateTotal(lastMonthTx, TransactionType.Expense);
    const currInvest = calculateTotal(currentMonthTx, TransactionType.Investment);
    const prevInvest = calculateTotal(lastMonthTx, TransactionType.Investment);

    // 1. Month-over-Month Comparison
    let insightBase = "";
    
    // Check if new month started (first 5 days) - Show Retrospective
    if (now.getDate() <= 5 && lastMonthTx.length > 0) {
        const saved = calculateTotal(lastMonthTx, TransactionType.Income) - prevSpend;
        const savedText = saved > 0 ? `saved` : `overspent by`;
        insightBase = `Last month recap: You spent ${Math.round(prevSpend)} and ${savedText} ${Math.round(Math.abs(saved))}. Starting fresh! `;
    } 
    // Mid-month Tracking
    else if (prevSpend > 0) {
        const diff = currSpend - prevSpend;
        const pct = Math.round((Math.abs(diff) / prevSpend) * 100);
        
        // Behavioral Shifts
        if (currSpend > prevSpend) {
            insightBase = `Spending increased by ${pct}% vs last month. `;
            // Find biggest category spike
            const catTotals: Record<string, number> = {};
            currentMonthTx.filter(t=>t.type===TransactionType.Expense).forEach(t => catTotals[t.category] = (catTotals[t.category]||0) + t.amount);
            const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
            if (topCat) insightBase += `High volume in ${topCat[0]}.`;
        } else {
            insightBase = `You're spending ${pct}% less than last month. Great control! `;
            if (currInvest > prevInvest) insightBase += "Investments are up.";
        }
    } else {
        insightBase = "Tracking current month trends. Spending velocity is normal.";
    }

    // 2. Day-wise pattern (Weekend Spikes)
    const weekendSpend = currentMonthTx
        .filter(t => {
            const day = new Date(t.date).getDay();
            return (day === 0 || day === 6) && t.type === TransactionType.Expense;
        })
        .reduce((acc, t) => acc + t.amount, 0);
    
    const totalSpend = calculateTotal(currentMonthTx, TransactionType.Expense);
    
    if (totalSpend > 0 && (weekendSpend / totalSpend) > 0.4) {
        insightBase += " Note: Weekends account for >40% of expenses.";
    }

    // Fallback to AI if deterministic logic is too generic or we want flavor
    // We pass the calculated insight as "context" to the AI to refine the tone
    const modelId = "gemini-3-flash-preview";
    const prompt = `
      Refine this financial insight to be futuristic, concise (max 15 words), and encouraging.
      Raw Insight: "${insightBase}"
      Data Context: Spent ${currSpend} this month.
    `;

    try {
        const response = await ai.models.generateContent({
            model: modelId,
            contents: prompt,
        });
        return response.text || insightBase;
    } catch (e) {
        return insightBase;
    }
}

export const generateForecast = async (
    transactions: Transaction[], 
    budgets: Budget[], 
    incomeSources: IncomeSource[]
): Promise<string | null> => {
    // STRICT: Do not forecast with insufficient data
    if (!transactions || transactions.length < 5) {
        return null;
    }

    const modelId = "gemini-3-flash-preview";
    
    // Prepare a comprehensive, anonymous data context
    const context = {
        currentDate: new Date().toISOString().split('T')[0],
        recentHistory: transactions.slice(0, 50).map(t => ({
            amt: t.amount,
            cat: t.category,
            type: t.type,
            date: t.date.split('T')[0]
        })),
        budgets: budgets.map(b => ({ cat: b.category, lim: b.limit })),
        income: incomeSources.map(i => ({ amt: i.amount, freq: i.frequency }))
    };

    const prompt = `
      You are the ExpenseIQ Predictive Engine.
      Generate a financial forecast based STRICTLY on the provided user data.
      
      Rules:
      1. Analyze spending velocity vs income.
      2. Identify specific categories causing budget strain if any.
      3. Predict month-end status (surplus or deficit) based on current daily average burn.
      4. If data is too erratic to forecast, state "Spending patterns are volatile; more data required for accurate prediction."
      5. Keep response under 40 words.
      6. Tone: Futuristic, objective, helpful.
      
      Data Context: ${JSON.stringify(context)}
    `;

    try {
        const response = await ai.models.generateContent({
            model: modelId,
            contents: prompt,
        });
        return response.text;
    } catch (e) {
        console.error("Forecast Error", e);
        return null; // Return null on error to fallback to neutral state
    }
};
