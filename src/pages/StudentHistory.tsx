import { useState, useMemo } from 'react';
import { useStudents } from '@/hooks/useStudents';
import { CLASS_GROUPS, Student, getClassGroupLabel, GOAL_DISPLAY_ENTRIES } from '@/lib/student-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudentCard } from '@/components/students/StudentCard';
import { StudentModal } from '@/components/students/StudentModal';
import { StudentSearch } from '@/components/students/StudentSearch';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { UserCheck, UserX } from 'lucide-react';

export default function StudentHistory() {
  const { students, snapshots } = useStudents();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const activeStudents = useMemo(() => {
    let list = students.filter(s => s.active);
    if (classFilter !== 'all') list = list.filter(s => {
      if (classFilter.includes('-turma')) {
        const [cg, sg] = classFilter.split('-');
        return s.classGroupId === cg.replace('fundamental1', 'fundamental1') && s.subGroup === sg;
      }
      return s.classGroupId === classFilter;
    });
    if (search) list = list.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [students, classFilter, search]);

  const inactiveStudents = useMemo(() => {
    let list = students.filter(s => !s.active);
    if (search) list = list.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
    return list.sort((a, b) => (b.inactivationDate || '').localeCompare(a.inactivationDate || ''));
  }, [students, search]);

  const totalActive = students.filter(s => s.active).length;
  const totalInactive = students.filter(s => !s.active).length;
  const retentionRate = totalActive + totalInactive > 0 ? Math.round((totalActive / (totalActive + totalInactive)) * 100) : 100;

  // Evolution chart from snapshots
  const evolutionData = snapshots.slice(-12).map(s => ({
    mês: s.month.slice(5),
    Ativos: s.totalActive,
    Inativos: s.totalInactive,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <StudentSearch onSearch={setSearch} />
        </div>
        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="Todas as turmas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as turmas</SelectItem>
            {GOAL_DISPLAY_ENTRIES.map(e => (
              <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <UserCheck className="h-5 w-5 text-success mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Ativos</p>
            <p className="text-2xl font-bold text-success">{totalActive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <UserX className="h-5 w-5 text-destructive mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Inativos</p>
            <p className="text-2xl font-bold text-destructive">{totalInactive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Taxa de Retenção</p>
            <p className="text-2xl font-bold text-primary">{retentionRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Total Geral</p>
            <p className="text-2xl font-bold text-foreground">{totalActive + totalInactive}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Ativos ({activeStudents.length})</TabsTrigger>
          <TabsTrigger value="inactive">Inativos ({inactiveStudents.length})</TabsTrigger>
          <TabsTrigger value="stats">Estatísticas</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeStudents.map(s => (
              <StudentCard key={s.id} student={s} onView={setSelectedStudent} />
            ))}
          </div>
          {activeStudents.length === 0 && (
            <p className="text-center text-muted-foreground py-8 text-sm">Nenhum aluno encontrado.</p>
          )}
        </TabsContent>

        <TabsContent value="inactive" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {inactiveStudents.map(s => (
              <StudentCard key={s.id} student={s} onView={setSelectedStudent} />
            ))}
          </div>
          {inactiveStudents.length === 0 && (
            <p className="text-center text-muted-foreground py-8 text-sm">Nenhum aluno inativo.</p>
          )}
        </TabsContent>

        <TabsContent value="stats" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {evolutionData.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Evolução de Alunos</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={evolutionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="mês" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Ativos" stroke="hsl(145, 63%, 49%)" strokeWidth={2} />
                      <Line type="monotone" dataKey="Inativos" stroke="hsl(4, 74%, 57%)" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Distribuição por Turma</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={GOAL_DISPLAY_ENTRIES.map(e => ({
                    turma: e.label.replace('Fundamental 1 ', 'F1 '),
                    Alunos: (() => {
                      if (e.id.includes('fundamental1-turma')) {
                        const sg = e.id.split('-').pop();
                        return students.filter(s => s.active && s.classGroupId === 'fundamental1' && s.subGroup === sg).length;
                      }
                      return students.filter(s => s.active && s.classGroupId === e.id).length;
                    })(),
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="turma" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="Alunos" fill="hsl(213, 45%, 39%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <StudentModal
        student={selectedStudent}
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  );
}
