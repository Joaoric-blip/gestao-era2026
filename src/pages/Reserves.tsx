import { useFinancial } from '@/hooks/useFinancial';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CurrencyInput } from '@/components/CurrencyInput';
import {
  calcReserva5,
  calcReserva7,
  calcCanteenReserva,
  formatCurrency,
} from '@/lib/financial-data';

export default function Reserves() {
  const { data, year, updateData } = useFinancial();

  const totalReserva5 = data.cashFlow.reduce((s, m) => s + calcReserva5(m), 0);
  const totalReserva7 = data.cashFlow.reduce((s, m) => s + calcReserva7(m), 0);
  const totalReserva10 = data.canteen.reduce((s, c) => s + calcCanteenReserva(c), 0);
  const saldoInicialReservas = data.saldoInicialReservas ?? 0;
  const totalGeral = saldoInicialReservas + totalReserva5 + totalReserva7 + totalReserva10;

  const cards = [
    { title: 'Reserva 5% (Escola)', value: totalReserva5, desc: '5% do faturamento mensal', icon: '🏫' },
    { title: 'Reserva 7% (Dezembro/13º)', value: totalReserva7, desc: '7% do faturamento mensal', icon: '🎄' },
    { title: 'Reserva 10% (Cantina)', value: totalReserva10, desc: '10% do lucro da cantina', icon: '🍽️' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map(c => (
          <Card key={c.title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                <span className="text-lg">{c.icon}</span> {c.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-info">{formatCurrency(c.value)}</p>
              <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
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
