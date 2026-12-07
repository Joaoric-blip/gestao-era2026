import { useFinancial } from '@/hooks/useFinancial';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  MONTHS,
  calcCanteenLucro,
  calcCanteenMargem,
  calcCanteenReserva,
  formatCurrency,
  formatPercent,
  CanteenData,
} from '@/lib/financial-data';
import { exportToExcel } from '@/lib/export-excel';
import { Download, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

export default function Canteen() {
  const { data, updateData } = useFinancial();
  const reserva10Percent = data.reserva10Percent ?? 10;

  const updateMonth = (i: number, field: keyof CanteenData, val: number) => {
    updateData(prev => {
      const c = [...prev.canteen];
      c[i] = { ...c[i], [field]: val };
      return { ...prev, canteen: c };
    });
  };

  const resetMonth = (i: number) => {
    updateData(prev => {
      const c = [...prev.canteen];
      c[i] = { entradas: 0, saidas: 0 };
      return { ...prev, canteen: c };
    });
    toast.success(`Cantina ${MONTHS[i]} resetada`);
  };

  const totals = data.canteen.reduce(
    (acc: { entradas: number; saidas: number; lucro: number; reserva: number }, c) => ({
      entradas: acc.entradas + c.entradas,
      saidas: acc.saidas + c.saidas,
      lucro: acc.lucro + calcCanteenLucro(c),
      reserva: acc.reserva + calcCanteenReserva(c, reserva10Percent),
    }),
    { entradas: 0, saidas: 0, lucro: 0, reserva: 0 }
  );
  const totalMargem = totals.entradas > 0 ? (totals.lucro / totals.entradas) * 100 : 0;

  const handleExport = () => {
    const rows = data.canteen.map((c, i) => ({
      Mês: MONTHS[i],
      Entradas: c.entradas,
      Saídas: c.saidas,
      Lucro: calcCanteenLucro(c),
      'Margem %': calcCanteenMargem(c).toFixed(1) + '%',
      'Reserva 10%': calcCanteenReserva(c, reserva10Percent),
    }));
    exportToExcel(rows, 'Cantina', 'cantina-2026.xlsx');
    toast.success('Exportado com sucesso!');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4 mr-1" /> Exportar Excel
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-base">
              <span className="uppercase">CONTROLE DE CANTINA</span>
            </CardTitle>
            <span className="text-xs text-muted-foreground">2026</span>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-center">
            <thead>
              <tr>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">MÊS</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">ENTRADAS</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">SAÍDAS</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">LUCRO</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">MARGEM %</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">RESERVA 10%</th>
                <th className="px-2 py-3 text-xs font-semibold text-primary-foreground bg-primary">AÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {data.canteen.map((c, i) => {
                const lucro = calcCanteenLucro(c);
                const margem = calcCanteenMargem(c);
                return (
                  <tr key={i} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="px-2 py-2 font-semibold text-sm">{MONTHS[i]}</td>
                    <td className="px-1 py-1">
                      <CurrencyInput value={c.entradas} onChange={v => updateMonth(i, 'entradas', v)} tooltip="Vendas da cantina" />
                    </td>
                    <td className="px-1 py-1">
                      <CurrencyInput value={c.saidas} onChange={v => updateMonth(i, 'saidas', v)} tooltip="Custos da cantina" />
                    </td>
                    <td className={`px-2 py-2 text-sm font-medium ${lucro >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {formatCurrency(lucro)}
                    </td>
                    <td className={`px-2 py-2 text-sm ${margem >= 20 ? 'text-success' : margem >= 10 ? 'text-warning' : 'text-destructive'}`}>
                      {c.entradas > 0 ? formatPercent(margem) : '-'}
                    </td>
                    <td className="px-2 py-2 text-sm text-muted-foreground">{formatCurrency(calcCanteenReserva(c, reserva10Percent))}</td>
                    <td className="px-1 py-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => resetMonth(i)}>
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-primary/10 font-bold">
                <td className="px-2 py-3 text-sm">TOTAL</td>
                <td className="px-2 py-3 text-sm text-success">{formatCurrency(totals.entradas)}</td>
                <td className="px-2 py-3 text-sm text-destructive">{formatCurrency(totals.saidas)}</td>
                <td className={`px-2 py-3 text-sm ${totals.lucro >= 0 ? 'text-success' : 'text-destructive'}`}>{formatCurrency(totals.lucro)}</td>
                <td className={`px-2 py-3 text-sm ${totalMargem >= 20 ? 'text-success' : 'text-warning'}`}>{formatPercent(totalMargem)}</td>
                <td className="px-2 py-3 text-sm text-muted-foreground">{formatCurrency(totals.reserva)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
