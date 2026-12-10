import { useFinancial } from '@/hooks/useFinancial';
import { useStudents } from '@/hooks/useStudents';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  MONTHS,
  calcResultado,
  calcReserva5,
  calcReserva7,
  calcCanteenLucro,
  calcCanteenReserva,
  formatCurrency,
  formatPercent,
  getHealthIndicator,
} from '@/lib/financial-data';
import { GOAL_DISPLAY_ENTRIES, countActiveByGoalEntry, getOccupancyStatus, CLASS_GROUPS, getClassTuitionKey, getClassGroupLabel } from '@/lib/student-data';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { Users, Target, TrendingUp, UserX } from 'lucide-react';

export default function Dashboard() {
  const { data } = useFinancial();
  const { students, goals, tuitionConfig, snapshots } = useStudents();

  // Financial calculations
  const totalFaturamento = data.cashFlow.reduce((s, m) => s + m.faturamento, 0);
  const totalDespesas = data.cashFlow.reduce((s, m) => s + m.despesasFixas + m.despesasVariaveis, 0);
  const totalResultado = totalFaturamento - totalDespesas;
  const margem = totalFaturamento > 0 ? (totalResultado / totalFaturamento) * 100 : 0;
  const health = getHealthIndicator(margem);

  const totalReserva5 = data.cashFlow.reduce((s, m) => s + calcReserva5(m, data.reserva5Percent ?? 5), 0);
  const totalReserva7 = data.cashFlow.reduce((s, m) => s + calcReserva7(m, data.reserva7Percent ?? 7), 0);
  const totalReserva10 = data.canteen.reduce((s, c) => s + calcCanteenReserva(c, data.reserva10Percent ?? 10), 0);
  const totalReservas = (data.saldoInicialReservas ?? 0) + totalReserva5 + totalReserva7 + totalReserva10;

  const barData = MONTHS.map((m, i) => ({
    mes: m,
    Faturamento: data.cashFlow[i].faturamento,
    Despesas: data.cashFlow[i].despesasFixas + data.cashFlow[i].despesasVariaveis,
  }));

  const lineData = MONTHS.map((m, i) => ({
    mes: m,
    Resultado: calcResultado(data.cashFlow[i]),
  }));

  const pieData = [
    { name: `Escola ${data.reserva5Percent ?? 5}%`, value: totalReserva5 },
    { name: `Dezembro ${data.reserva7Percent ?? 7}%`, value: totalReserva7 },
    { name: `Cantina ${data.reserva10Percent ?? 10}%`, value: totalReserva10 },
  ].filter(d => d.value > 0);

  const PIE_COLORS = ['hsl(213, 45%, 39%)', 'hsl(145, 63%, 49%)', 'hsl(24, 75%, 52%)'];

  // Student calculations
  const totalActive = students.filter(s => s.active).length;
  const totalInactive = students.filter(s => !s.active).length;
  const totalMeta = Object.values(goals).reduce((s, v) => s + v, 0);
  const pctMeta = totalMeta > 0 ? Math.round((totalActive / totalMeta) * 100) : 0;

  // Growth: compare with last snapshot
  const lastSnapshot = snapshots.length > 1 ? snapshots[snapshots.length - 2] : null;
  const growth = lastSnapshot ? totalActive - lastSnapshot.totalActive : 0;

  const studentChartData = GOAL_DISPLAY_ENTRIES.map(e => ({
    turma: e.label.replace('Fundamental 1 ', 'F1 '),
    Atual: countActiveByGoalEntry(students, e.id),
    Meta: goals[e.id] || e.defaultMeta,
  }));

  const tuitionSummary = GOAL_DISPLAY_ENTRIES.map(entry => {
    const [classGroupId, subGroup] = entry.id.includes('-') ? entry.id.split('-', 2) : [entry.id, undefined];
    const config = tuitionConfig[getClassTuitionKey(classGroupId, subGroup)] || { tuition: 0, courseMonths: 12 };
    const activeStudents = students.filter(student => student.active && student.classGroupId === classGroupId && (!subGroup || student.subGroup === subGroup)).length;
    return { label: entry.label, tuition: config.tuition, activeStudents, monthlyRevenue: config.tuition * activeStudents };
  });

  // Recent enrollments
  const recentEnrollments = [...students]
    .filter(s => s.active && s.enrollmentDate)
    .sort((a, b) => b.enrollmentDate.localeCompare(a.enrollmentDate))
    .slice(0, 5);

  return (
    <div className="space-y-6">


      {/* Financial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Faturamento Acumulado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-success">{formatCurrency(totalFaturamento)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Despesas Acumuladas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{formatCurrency(totalDespesas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Resultado Acumulado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${totalResultado >= 0 ? 'text-success' : 'text-destructive'}`}>
              {formatCurrency(totalResultado)}
            </p>
            <p className="text-xs mt-1">
              {health.icon} {health.label} ({formatPercent(margem)})
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Reservas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-info">{formatCurrency(totalReservas)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Student Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4" />Total de Alunos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{totalActive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Target className="h-4 w-4" />Meta Atingida
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{pctMeta}%</p>
            <Progress value={pctMeta} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4" />Crescimento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${growth >= 0 ? 'text-success' : 'text-destructive'}`}>
              {growth >= 0 ? '+' : ''}{growth}
            </p>
            <p className="text-xs text-muted-foreground">vs mês anterior</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Faturamento × Despesas por Mês</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="Faturamento" fill="hsl(145, 63%, 49%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Despesas" fill="hsl(4, 74%, 57%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Alunos por Turma vs Meta</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={studentChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="turma" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Atual" fill="hsl(145, 63%, 49%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Meta" fill="hsl(var(--muted-foreground))" opacity={0.3} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Evolução do Resultado Mensal</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Line type="monotone" dataKey="Resultado" stroke="hsl(213, 45%, 39%)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {pieData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Distribuição das Reservas</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">💰 Resumo de Mensalidades por Turma</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-2 py-2 font-semibold">Turma</th>
                <th className="px-2 py-2 font-semibold">Mensalidade</th>
                <th className="px-2 py-2 font-semibold">Alunos ativos</th>
                <th className="px-2 py-2 text-right font-semibold">Receita potencial mensal</th>
              </tr>
            </thead>
            <tbody>
              {tuitionSummary.map(summary => (
                <tr key={summary.label} className="border-b last:border-0">
                  <td className="px-2 py-2 font-medium">{summary.label}</td>
                  <td className="px-2 py-2 text-primary">{formatCurrency(summary.tuition)}</td>
                  <td className="px-2 py-2">{summary.activeStudents}</td>
                  <td className="px-2 py-2 text-right font-semibold text-success">{formatCurrency(summary.monthlyRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Recent enrollments */}
      {recentEnrollments.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">📋 Últimas Matrículas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentEnrollments.map(s => (
                <div key={s.id} className="flex items-center justify-between text-sm p-2 rounded hover:bg-muted/50">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(s.enrollmentDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
