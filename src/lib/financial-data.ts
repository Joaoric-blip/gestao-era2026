export const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const MONTH_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export interface MonthlyData {
  faturamento: number;
  despesasFixas: number;
  despesasVariaveis: number;
}

export interface CanteenData {
  entradas: number;
  saidas: number;
}

export type SalaryProposal = Record<string, number>;

export type SalaryActual = Record<string, number>;

export interface FinancialStore {
  cashFlow: MonthlyData[];
  canteen: CanteenData[];
  salaryProposal: SalaryProposal;
  salaryActual: SalaryActual;
  proLaborePercent: number;
  reserva5Percent: number;
  reserva7Percent: number;
  reserva10Percent: number;
  saldoInicialReservas: number;
}

export type YearlyFinancialStore = Record<string, FinancialStore>;

const STORAGE_KEY = 'era-financeiro-por-ano';
const LEGACY_STORAGE_KEY = 'era-financeiro-2026';

export function createDefaultData(year: number): FinancialStore {
  return {
    cashFlow: MONTHS.map((_, i) => {
      if (year === 2026 && i === 0) return { faturamento: 539.23, despesasFixas: 526.52, despesasVariaveis: 0 };
      if (year === 2026 && i === 1) return { faturamento: 2018.36, despesasFixas: 1548.86, despesasVariaveis: 0 };
      return { faturamento: 0, despesasFixas: 0, despesasVariaveis: 0 };
    }),
    canteen: MONTHS.map(() => ({ entradas: 0, saidas: 0 })),
    salaryProposal: { professora: 600, joao: 450, luany: 450 },
    salaryActual: { professora: 600, joao: 450, luany: 450 },
    proLaborePercent: 10,
    reserva5Percent: 5,
    reserva7Percent: 7,
    reserva10Percent: 10,
    saldoInicialReservas: 0,
  };
}

function isFinancialStore(value: unknown): value is FinancialStore {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<FinancialStore>;
  return Array.isArray(candidate.cashFlow) && Array.isArray(candidate.canteen)
    && typeof candidate.salaryProposal === 'object' && typeof candidate.salaryActual === 'object';
}

export function loadAllData(): YearlyFinancialStore {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as YearlyFinancialStore;
      if (parsed && typeof parsed === 'object') return parsed;
    }

    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (isFinancialStore(parsed)) return { '2026': parsed };
    }
  } catch {}
  return { '2026': createDefaultData(2026) };
}

export function saveAllData(data: YearlyFinancialStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(year: number): FinancialStore {
  const data = createDefaultData(year);
  return data;
}

export function createEmptyData(year: number): FinancialStore {
  return {
    cashFlow: MONTHS.map(() => ({ faturamento: 0, despesasFixas: 0, despesasVariaveis: 0 })),
    canteen: MONTHS.map(() => ({ entradas: 0, saidas: 0 })),
    salaryProposal: {},
    salaryActual: {},
    proLaborePercent: 10,
    reserva5Percent: 5,
    reserva7Percent: 7,
    reserva10Percent: 10,
    saldoInicialReservas: 0,
  };
}

export function createNextYearData(currentData: FinancialStore): FinancialStore {
  return {
    cashFlow: MONTHS.map(() => ({ faturamento: 0, despesasFixas: 0, despesasVariaveis: 0 })),
    canteen: MONTHS.map(() => ({ entradas: 0, saidas: 0 })),
    salaryProposal: { ...(currentData.salaryProposal || {}) },
    salaryActual: { ...(currentData.salaryActual || {}) },
    proLaborePercent: currentData.proLaborePercent ?? 10,
    reserva5Percent: currentData.reserva5Percent ?? 5,
    reserva7Percent: currentData.reserva7Percent ?? 7,
    reserva10Percent: currentData.reserva10Percent ?? 10,
    saldoInicialReservas: (currentData.saldoInicialReservas ?? 0)
      + currentData.cashFlow.reduce((sum, month) => sum + calcReserva5(month, currentData.reserva5Percent ?? 5) + calcReserva7(month, currentData.reserva7Percent ?? 7), 0)
      + currentData.canteen.reduce((sum, month) => sum + calcCanteenReserva(month, currentData.reserva10Percent ?? 10), 0),
  };
}

// Calculations
export function calcResultado(m: MonthlyData) {
  return m.faturamento - m.despesasFixas - m.despesasVariaveis;
}

export function calcReserva5(m: MonthlyData, percent = 5) {
  return m.faturamento * (percent / 100);
}

export function calcReserva7(m: MonthlyData, percent = 7) {
  return m.faturamento * (percent / 100);
}

export function calcSaldo(m: MonthlyData, reserva5Percent = 5, reserva7Percent = 7) {
  return calcResultado(m) - calcReserva5(m, reserva5Percent) - calcReserva7(m, reserva7Percent);
}

export function calcCanteenLucro(c: CanteenData) {
  return c.entradas - c.saidas;
}

export function calcCanteenMargem(c: CanteenData) {
  return c.entradas > 0 ? (calcCanteenLucro(c) / c.entradas) * 100 : 0;
}

export function calcCanteenReserva(c: CanteenData, percent = 10) {
  const lucro = calcCanteenLucro(c);
  return lucro > 0 ? lucro * (percent / 100) : 0;
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatPercent(value: number): string {
  return value.toFixed(1) + '%';
}

export const EMPLOYEES = [
  { key: 'professora' as const, name: 'Professora Luize', salarioMax: 800 },
  { key: 'joao' as const, name: 'João Anderson', salarioMax: 500 },
  { key: 'luany' as const, name: 'Luany', salarioMax: 600 },
];

export function calcProLabore(resultado: number, percent: number): number {
  return resultado > 0 ? resultado * (percent / 100) : 0;
}

export function getHealthIndicator(margem: number): { icon: string; label: string; color: 'success' | 'warning' | 'destructive' } {
  if (margem >= 20) return { icon: '🟢', label: 'Saudável', color: 'success' };
  if (margem >= 10) return { icon: '🟡', label: 'Atenção', color: 'warning' };
  return { icon: '🔴', label: 'Crítico', color: 'destructive' };
}
