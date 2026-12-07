import { useFinancial } from '@/hooks/useFinancial';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import {
  MONTHS,
  calcResultado,
  calcReserva5,
  calcReserva7,
  calcSaldo,
  calcProLabore,
  formatCurrency,
  getHealthIndicator,
  MonthlyData,
} from '@/lib/financial-data';
import { exportToExcel } from '@/lib/export-excel';
import { Download, RotateCcw, Info } from 'lucide-react';
import { toast } from 'sonner';

export default function CashFlow() {
  const { data, year, updateData } = useFinancial();

  const proLaborePercent = data.proLaborePercent ?? 10;
  const reserva5Percent = data.reserva5Percent ?? 5;
  const reserva7Percent = data.reserva7Percent ?? 7;

  const updateMonth = (i: number, field: keyof MonthlyData, val: number) => {
    updateData(prev => {
      const cf = [...prev.cashFlow];
      cf[i] = { ...cf[i], [field]: val };
      return { ...prev, cashFlow: cf };
    });
  };

  const resetMonth = (i: number) => {
    updateData(prev => {
      const cf = [...prev.cashFlow];
      cf[i] = { faturamento: 0, despesasFixas: 0, despesasVariaveis: 0 };
      return { ...prev, cashFlow: cf };
    });
    toast.success(`Dados de ${MONTHS[i]} resetados`);
  };

  const updateProLaborePercent = (val: string) => {
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0 && num <= 100) {
      updateData(prev => ({ ...prev, proLaborePercent: num }));
    }
  };

  const totals = data.cashFlow.reduce(
    (acc: { faturamento: number; despesasFixas: number; despesasVariaveis: number; resultado: number; reserva5: number; reserva7: number; saldo: number }, m) => ({
      faturamento: acc.faturamento + m.faturamento,
      despesasFixas: acc.despesasFixas + m.despesasFixas,
      despesasVariaveis: acc.despesasVariaveis + m.despesasVariaveis,
      resultado: acc.resultado + calcResultado(m),
      reserva5: acc.reserva5 + calcReserva5(m, reserva5Percent),
      reserva7: acc.reserva7 + calcReserva7(m, reserva7Percent),
      saldo: acc.saldo + calcSaldo(m, reserva5Percent, reserva7Percent),
    }),
    { faturamento: 0, despesasFixas: 0, despesasVariaveis: 0, resultado: 0, reserva5: 0, reserva7: 0, saldo: 0 }
  );

  const totalProLabore = data.cashFlow.reduce((acc, m) => acc + calcProLabore(calcResultado(m), proLaborePercent), 0);

  const handleExport = () => {
    const rows = data.cashFlow.map((m, i) => ({
      Mês: MONTHS[i],
      Faturamento: m.faturamento,
      'Despesas Fixas': m.despesasFixas,
      'Despesas Variáveis': m.despesasVariaveis,
      Resultado: calcResultado(m),
      'Reserva 5%': calcReserva5(m, reserva5Percent),
      'Reserva 7%': calcReserva7(m, reserva7Percent),
      Saldo: calcSaldo(m, reserva5Percent, reserva7Percent),
      'Pró-Labore': calcProLabore(calcResultado(m), proLaborePercent),
    }));
    exportToExcel(rows, 'Fluxo de Caixa', `fluxo-caixa-${year}.xlsx`);
    toast.success('Exportado com sucesso!');
  };

  const ValueCell = ({ value, className = '' }: { value: number; className?: string }) => (
    <span className={`text-sm font-medium ${value >= 0 ? 'text-success' : 'text-destructive'} ${className}`}>
      {formatCurrency(value)}
    </span>
  );

  const HeaderCell = ({ children, tip }: { children: React.ReactNode; tip?: string }) => (
    <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary whitespace-nowrap">
      <div className="flex items-center gap-1 justify-center">
        {children}
        {tip && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-3 w-3 opacity-70" />
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">{tip}</p></TooltipContent>
          </Tooltip>
        )}
      </div>
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" /> Exportar Excel
            </Button>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Exportar fluxo de caixa para planilha Excel</p></TooltipContent>
        </Tooltip>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Fluxo de Caixa {year}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-center">
            <thead>
              <tr>
                <HeaderCell>MÊS</HeaderCell>
                <HeaderCell tip="Valor recebido via Asaas">FATURAMENTO</HeaderCell>
                <HeaderCell tip="Aluguel, salários, etc">DESP. FIXAS</HeaderCell>
                <HeaderCell tip="Materiais, manutenção, etc">DESP. VARIÁVEIS</HeaderCell>
                <HeaderCell tip="Faturamento - Despesas">RESULTADO</HeaderCell>
                <HeaderCell tip="Percentual do faturamento para reserva da escola">RESERVA {reserva5Percent}%</HeaderCell>
                <HeaderCell tip="Percentual do faturamento para 13º/dezembro">RESERVA {reserva7Percent}%</HeaderCell>
                <HeaderCell tip="Resultado - Reservas">SALDO</HeaderCell>
                <HeaderCell tip="Resetar dados do mês">AÇÃO</HeaderCell>
              </tr>
            </thead>
            <tbody>
              {data.cashFlow.map((m, i) => {
                const resultado = calcResultado(m);
                const margem = m.faturamento > 0 ? (resultado / m.faturamento) * 100 : 0;
                const health = getHealthIndicator(margem);
                return (
                  <tr key={i} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="px-2 py-2 font-semibold text-sm text-foreground">
                      {MONTHS[i]}
                      {m.faturamento > 0 && (
                        <Tooltip>
                          <TooltipTrigger><span className="ml-1 text-xs">{health.icon}</span></TooltipTrigger>
                          <TooltipContent><p className="text-xs">{health.label} — Margem: {margem.toFixed(1)}%</p></TooltipContent>
                        </Tooltip>
                      )}
                    </td>
                    <td className="px-1 py-1">
                      <CurrencyInput value={m.faturamento} onChange={v => updateMonth(i, 'faturamento', v)} tooltip="Faturamento Asaas" />
                    </td>
                    <td className="px-1 py-1">
                      <CurrencyInput value={m.despesasFixas} onChange={v => updateMonth(i, 'despesasFixas', v)} tooltip="Despesas Fixas" />
                    </td>
                    <td className="px-1 py-1">
                      <CurrencyInput value={m.despesasVariaveis} onChange={v => updateMonth(i, 'despesasVariaveis', v)} tooltip="Despesas Variáveis" />
                    </td>
                    <td className="px-2 py-2"><ValueCell value={resultado} /></td>
                    <td className="px-2 py-2 text-sm text-muted-foreground">{formatCurrency(calcReserva5(m, reserva5Percent))}</td>
                    <td className="px-2 py-2 text-sm text-muted-foreground">{formatCurrency(calcReserva7(m, reserva7Percent))}</td>
                    <td className="px-2 py-2"><ValueCell value={calcSaldo(m, reserva5Percent, reserva7Percent)} /></td>
                    <td className="px-1 py-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => resetMonth(i)}>
                            <RotateCcw className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent><p className="text-xs">Resetar dados de {MONTHS[i]}</p></TooltipContent>
                      </Tooltip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-primary/10 font-bold">
                <td className="px-2 py-3 text-sm">TOTAL</td>
                <td className="px-2 py-3 text-sm text-success">{formatCurrency(totals.faturamento)}</td>
                <td className="px-2 py-3 text-sm text-destructive">{formatCurrency(totals.despesasFixas)}</td>
                <td className="px-2 py-3 text-sm text-destructive">{formatCurrency(totals.despesasVariaveis)}</td>
                <td className="px-2 py-3"><ValueCell value={totals.resultado} /></td>
                <td className="px-2 py-3 text-sm text-muted-foreground">{formatCurrency(totals.reserva5)}</td>
                <td className="px-2 py-3 text-sm text-muted-foreground">{formatCurrency(totals.reserva7)}</td>
                <td className="px-2 py-3"><ValueCell value={totals.saldo} /></td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {/* PRÓ-LABORE Section */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">💼 Cálculo de Pró-Labore</CardTitle>
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
                    <span className="text-xs font-semibold text-muted-foreground">% Pró-Labore:</span>
                    <Input
                      type="number"
                      value={proLaborePercent}
                      onChange={e => updateProLaborePercent(e.target.value)}
                      className="h-7 w-16 text-sm text-center text-info font-bold"
                      min={0}
                      max={100}
                    />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">Percentual do resultado operacional para pró-labore</p></TooltipContent>
              </Tooltip>
              <Card className="px-3 py-1.5 border-2 border-primary/30">
                <div className="text-center">
                  <span className="text-[10px] text-muted-foreground block">TOTAL</span>
                  <span className="text-sm font-bold text-success">{formatCurrency(totalProLabore)}</span>
                </div>
              </Card>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-center">
            <thead>
              <tr>
                <HeaderCell>DESCRIÇÃO</HeaderCell>
                {MONTHS.map(m => <HeaderCell key={m}>{m}</HeaderCell>)}
              </tr>
            </thead>
            <tbody>
              {/* Faturamento Total */}
              <tr className="border-b">
                <td className="px-2 py-2 text-xs font-medium text-left whitespace-nowrap">Faturamento Total Escola</td>
                {data.cashFlow.map((m, i) => (
                  <td key={i} className="px-2 py-2 text-xs text-info">{formatCurrency(m.faturamento)}</td>
                ))}
              </tr>
              {/* Custos Totais */}
              <tr className="border-b">
                <td className="px-2 py-2 text-xs font-medium text-left whitespace-nowrap">Custos Totais</td>
                {data.cashFlow.map((m, i) => (
                  <td key={i} className="px-2 py-2 text-xs text-destructive">{formatCurrency(m.despesasFixas + m.despesasVariaveis)}</td>
                ))}
              </tr>
              {/* Resultado Operacional */}
              <tr className="border-b">
                <td className="px-2 py-2 text-xs font-medium text-left whitespace-nowrap">Resultado Operacional</td>
                {data.cashFlow.map((m, i) => {
                  const res = calcResultado(m);
                  return (
                    <td key={i} className={`px-2 py-2 text-xs font-medium ${res >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {formatCurrency(res)}
                    </td>
                  );
                })}
              </tr>
              {/* % Pró-Labore */}
              <tr className="border-b bg-muted/30">
                <td className="px-2 py-2 text-xs font-medium text-left whitespace-nowrap">% Pró-Labore</td>
                {MONTHS.map((_, i) => (
                  <td key={i} className="px-2 py-2 text-xs text-info font-semibold">{proLaborePercent}%</td>
                ))}
              </tr>
              {/* Pró-Labore do Mês */}
              <tr className="border-b bg-primary/5 font-bold">
                <td className="px-2 py-2 text-xs font-bold text-left whitespace-nowrap">PRÓ-LABORE DO MÊS</td>
                {data.cashFlow.map((m, i) => {
                  const res = calcResultado(m);
                  const pl = calcProLabore(res, proLaborePercent);
                  return (
                    <td key={i} className={`px-2 py-2 text-xs font-bold ${pl > 0 ? 'text-success' : 'text-muted-foreground'}`}>
                      {formatCurrency(pl)}
                    </td>
                  );
                })}
              </tr>
              {/* Status */}
              <tr className="bg-muted/50">
                <td className="px-2 py-2 text-xs font-bold text-left whitespace-nowrap">STATUS</td>
                {data.cashFlow.map((m, i) => {
                  const res = calcResultado(m);
                  const canWithdraw = res > 0;
                  return (
                    <td key={i} className="px-2 py-2">
                      <Tooltip>
                        <TooltipTrigger>
                          <span className={`text-[10px] font-bold ${canWithdraw ? 'text-success' : 'text-destructive'}`}>
                            {canWithdraw ? '✅ PODE RETIRAR' : '❌ NÃO RETIRAR'}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">{canWithdraw ? 'Resultado positivo, pró-labore disponível' : 'Resultado negativo ou zero, não retirar pró-labore'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>

          {/* Observações */}
          <div className="mt-4 p-3 bg-warning/10 border border-warning/30 rounded-lg">
            <p className="text-xs font-bold text-warning mb-1">OBSERVAÇÕES:</p>
            <ul className="text-xs text-muted-foreground space-y-0.5">
              <li>• Pró-labore só deve ser retirado se resultado for positivo</li>
              <li>• Percentual pode ser ajustado no campo acima</li>
              <li>• Priorize sempre a reserva financeira</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
