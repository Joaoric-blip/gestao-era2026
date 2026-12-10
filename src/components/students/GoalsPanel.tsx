import { useStudents } from '@/hooks/useStudents';
import { GOAL_DISPLAY_ENTRIES, countActiveByGoalEntry, getOccupancyStatus, CLASS_GROUPS, getClassTuitionKey } from '@/lib/student-data';
import { CurrencyInput } from '@/components/CurrencyInput';
import { formatCurrency } from '@/lib/financial-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

export function GoalsPanel() {
  const { students, goals, setGoal, tuitionConfig, setTuition } = useStudents();

  const totalActive = students.filter(s => s.active).length;
  const totalInactive = students.filter(s => !s.active).length;
  const totalMeta = Object.values(goals).reduce((s, v) => s + v, 0);
  const pctMeta = totalMeta > 0 ? Math.round((totalActive / totalMeta) * 100) : 0;

  const chartData = GOAL_DISPLAY_ENTRIES.map(entry => ({
    turma: entry.label.replace('Fundamental 1 ', 'Fund. '),
    Atual: countActiveByGoalEntry(students, entry.id),
    Meta: goals[entry.id] || entry.defaultMeta,
  }));

  return (
    <div className="space-y-4">
      {/* Quadro de Metas */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">🎯 Quadro de Metas</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Column headers */}
          <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase mb-2 px-1">
            <span className="text-xs w-4"></span>
            <span className="flex-1">Turmas</span>
            <span className="w-14 text-center">Qtd Atual</span>
            <span className="w-3"></span>
            <span className="w-14 text-center">Meta</span>
            <span className="w-16"></span>
          </div>
          <div className="space-y-2">
            {GOAL_DISPLAY_ENTRIES.map(entry => {
              const current = countActiveByGoalEntry(students, entry.id);
              const meta = goals[entry.id] ?? entry.defaultMeta;
              const status = getOccupancyStatus(current, meta);
              const full = current >= meta;
              return (
                <div key={entry.id} className="flex items-center gap-2 text-sm">
                  <span className="text-xs">{status.icon}</span>
                  <span className="flex-1 text-xs font-medium truncate" style={{ color: `hsl(${entry.colorHsl})` }}>
                    {entry.label}
                  </span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    min={0}
                    value={String(current)}
                    readOnly
                    className="w-14 h-7 text-xs text-center"
                  />
                  <span className="text-xs text-muted-foreground">/</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    min={0}
                    value={String(meta)}
                    onChange={e => {
                      const val = e.target.value.replace(/\D/g, '');
                      setGoal(entry.id, Math.max(0, parseInt(val) || 0));
                    }}
                    className="w-14 h-7 text-xs text-center text-editable"
                  />
                  <span className={`text-xs font-medium w-16 text-right ${full ? 'text-destructive' : 'text-success'}`}>
                    {full ? 'Cheia' : `${meta - current} vaga${meta - current !== 1 ? 's' : ''}`}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">💰 Mensalidades por Turma</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {GOAL_DISPLAY_ENTRIES.map(entry => {
            const [classGroupId, subGroup] = entry.id.includes('-') ? entry.id.split('-', 2) : [entry.id, undefined];
            const config = tuitionConfig[getClassTuitionKey(classGroupId, subGroup)] || { tuition: 0, courseMonths: 12 };
            const classGroup = CLASS_GROUPS.find(group => group.id === classGroupId);
            return (
              <div key={entry.id} className="space-y-1.5 rounded-md border p-2">
                <p className="truncate text-xs font-semibold" style={{ color: `hsl(${entry.colorHsl})` }}>{entry.label}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="mb-1 text-[10px] text-muted-foreground">Mensalidade (R$)</p>
                    <CurrencyInput value={config.tuition} onChange={value => setTuition(getClassTuitionKey(classGroupId, subGroup), value, config.courseMonths)} />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] text-muted-foreground">Meses do curso</p>
                    <Input type="number" min={1} max={60} value={config.courseMonths} onChange={event => setTuition(getClassTuitionKey(classGroupId, subGroup), config.tuition, Number(event.target.value) || 12)} className="h-8 text-sm" />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Total do ano</span>
                  <span className="font-semibold text-primary">{formatCurrency(config.tuition * config.courseMonths)}</span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Total de Alunos */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Total Ativos</p>
            <p className="text-3xl font-bold text-primary">{totalActive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Meta Total</p>
            <p className="text-3xl font-bold text-muted-foreground">{totalMeta}</p>
            <p className="text-[10px] text-muted-foreground mt-1">(edite as metas acima)</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Progresso da Meta</p>
            <p className="text-sm font-bold text-primary">{pctMeta}%</p>
          </div>
          <Progress value={pctMeta} className="h-3" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 text-center">
          <p className="text-xs text-muted-foreground">Total Inativos</p>
          <p className="text-xl font-semibold text-destructive">{totalInactive}</p>
        </CardContent>
      </Card>

      {/* Gráfico */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">📊 Alunos vs Meta</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ left: -10, right: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="turma" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Atual" fill="hsl(145, 63%, 49%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Meta" fill="hsl(var(--muted-foreground))" opacity={0.3} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
