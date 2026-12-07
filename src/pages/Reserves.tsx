import { useFinancial } from '@/hooks/useFinancial';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/CurrencyInput';
import {
  calcReserva5,
  calcReserva7,
  calcCanteenReserva,
  formatCurrency,
} from '@/lib/financial-data';

export default function Reserves() {
  const { data, year, updateData } = useFinancial();

  const reserva5Percent = data.reserva5Percent ?? 5;
  const reserva7Percent = data.reserva7Percent ?? 7;
  const reserva10Percent = data.reserva10Percent ?? 10;
  const totalReserva5 = data.cashFlow.reduce((s, m) => s + calcReserva5(m, reserva5Percent), 0);
  const totalReserva7 = data.cashFlow.reduce((s, m) => s + calcReserva7(m, reserva7Percent), 0);
  const totalReserva10 = data.canteen.reduce((s, c) => s + calcCanteenReserva(c, reserva10Percent), 0);

  const updateReservePercent = (field: 'reserva5Percent' | 'reserva7Percent' | 'reserva10Percent', value: string) => {
    const percent = parseFloat(value);
    if (!Number.isNaN(percent) && percent >= 0 && percent <= 100) {
      updateData(prev => ({ ...prev, [field]: percent }));
    }
  };
  const saldoInicialReservas = data.saldoInicialReservas ?? 0;
  const totalGeral = saldoInicialReservas + totalReserva5 + totalReserva7 + totalReserva10;

  const cards = [
    { percent: reserva5Percent, field: 'reserva5Percent' as const, title: 'Reserva', value: totalReserva5, desc: 'do faturamento mensal', icon: '🏫' },
    { percent: reserva7Percent, field: 'reserva7Percent' as const, title: 'Reserva', value: totalReserva7, desc: 'do faturamento mensal', icon: '🎄' },
    { percent: reserva10Percent, field: 'reserva10Percent' as const, title: 'Reserva', value: totalReserva10, desc: 'do lucro da cantina', icon: '🍽️' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map(c => (
          <Card key={c.field}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                <span className="text-lg">{c.icon}</span>
                <span>{c.title}</span>
                <span className="inline-flex items-center gap-0.5">
                  <Input
                    type="number"
                    value={c.percent}
                    onChange={e => updateReservePercent(c.field, e.target.value)}
                    className="h-7 w-14 px-1 text-center text-sm font-bold text-info"
                    min={0}
                    max={100}
                    step="0.1"
                    aria-label={`${c.title} percentual`}
                  />
                  <span>%</span>
                </span>
                <span>{c.field === 'reserva7Percent' ? '(Dezembro/13º)' : c.field === 'reserva10Percent' ? '(Cantina)' : '(Escola)'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-info">{formatCurrency(c.value)}</p>
              <p className="text-xs text-muted-foreground mt-1">{c.percent}% {c.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Saldo inicial das reservas</CardTitle>
        </CardHeader>
        <CardContent>
          <CurrencyInput
            value={saldoInicialReservas}
            onChange={value => updateData(prev => ({ ...prev, saldoInicialReservas: value }))}
            tooltip="Saldo de reservas trazido do ano anterior"
          />
        </CardContent>
      </Card>

      <Card className="border-2 border-primary bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">💰 TOTAL GERAL DE RESERVAS</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-primary text-center py-4">
            {formatCurrency(totalGeral)}
          </p>
          <p className="text-sm text-muted-foreground text-center">Acumulado do ano {year}</p>
        </CardContent>
      </Card>
    </div>
  );
}
