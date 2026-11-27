import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { FinancialStore, YearlyFinancialStore, createDefaultData, createEmptyData, createNextYearData, loadAllData, saveAllData, resetData } from '@/lib/financial-data';

interface FinancialContextType {
  data: FinancialStore;
  year: number;
  setYear: (year: number) => void;
  updateData: (updater: (prev: FinancialStore) => FinancialStore) => void;
  resetAllData: () => void;
  exportData: () => string;
  importData: (json: string) => void;
  closeYear: () => number;
  yearlyData: YearlyFinancialStore;
  clearAllFinancialData: () => void;
}

const FinancialContext = createContext<FinancialContextType | null>(null);
const currentYear = new Date().getFullYear();

export function FinancialProvider({ children }: { children: React.ReactNode }) {
  const [year, setYear] = useState(currentYear);
  const [yearlyData, setYearlyData] = useState<YearlyFinancialStore>(() => loadAllData());
  const data = yearlyData[String(year)] || createDefaultData(year);

  useEffect(() => {
    if (!yearlyData[String(year)]) {
      setYearlyData(prev => ({ ...prev, [String(year)]: createDefaultData(year) }));
    }
  }, [year, yearlyData]);

  useEffect(() => {
    saveAllData(yearlyData);
  }, [yearlyData]);

  const updateData = useCallback((updater: (prev: FinancialStore) => FinancialStore) => {
    setYearlyData(prev => {
      const current = prev[String(year)] || createDefaultData(year);
      return { ...prev, [String(year)]: updater(current) };
    });
  }, [year]);

  const resetAllData = useCallback(() => {
    setYearlyData(prev => ({ ...prev, [String(year)]: resetData(year) }));
  }, [year]);

  const exportData = useCallback(() => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importData = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json);
      if (parsed.cashFlow && parsed.canteen) {
        setYearlyData(prev => ({ ...prev, [String(year)]: parsed }));
      } else {
        throw new Error('Formato de dados financeiros inválido');
      }
    } catch (e) {
      console.error('Erro ao importar dados financeiros', e);
    }
  }, [year]);

  const closeYear = useCallback(() => {
    const nextYear = year + 1;
    setYearlyData(prev => ({
      ...prev,
      [String(nextYear)]: createNextYearData(prev[String(year)] || createDefaultData(year)),
    }));
    setYear(nextYear);
    return nextYear;
  }, [year]);

  const clearAllFinancialData = useCallback(() => {
    setYearlyData({ [String(year)]: createEmptyData(year) });
    setYear(year);
  }, [year]);

  return (
    <FinancialContext.Provider value={{ data, year, setYear, updateData, resetAllData, exportData, importData, closeYear, yearlyData, clearAllFinancialData }}>
      {children}
    </FinancialContext.Provider>
  );
}

export function useFinancial() {
  const ctx = useContext(FinancialContext);
  if (!ctx) throw new Error('useFinancial must be used within FinancialProvider');
  return ctx;
}
