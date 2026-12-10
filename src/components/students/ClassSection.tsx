import { useState } from 'react';
import { Student, CLASS_GROUPS, getClassTuitionKey } from '@/lib/student-data';
import { useStudents } from '@/hooks/useStudents';
import { formatCurrency } from '@/lib/financial-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentCard } from './StudentCard';
import { StudentForm } from './StudentForm';
import { ArrowDownAZ, ArrowUpAZ } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

interface Props {
  classGroupId: string;
  subGroup?: string;
  students: Student[];
  onViewStudent: (student: Student) => void;
}

export function ClassSection({ classGroupId, subGroup, students, onViewStudent }: Props) {
  const { inactivateStudent, removeStudent, tuitionConfig } = useStudents();
  const [sortAZ, setSortAZ] = useState<'none' | 'asc' | 'desc'>('none');
  const cg = CLASS_GROUPS.find(c => c.id === classGroupId);
  if (!cg) return null;

  const sg = subGroup ? cg.subGroups?.find(s => s.id === subGroup) : null;
  const label = sg ? `${cg.name} - ${sg.name}` : cg.name;
  const schedule = sg ? sg.schedule : cg.schedule;
  const activeStudents = students.filter(s => s.active);

  const sorted = sortAZ === 'none'
    ? activeStudents
    : [...activeStudents].sort((a, b) =>
        sortAZ === 'asc'
          ? a.name.localeCompare(b.name, 'pt-BR')
          : b.name.localeCompare(a.name, 'pt-BR')
      );

  const count = activeStudents.length;
  const tuitionConfigForClass = tuitionConfig[getClassTuitionKey(classGroupId, subGroup)] ?? { tuition: 0, courseMonths: 12 };
  const tuition = tuitionConfigForClass.tuition;

  const handleRemove = (id: string) => {
    inactivateStudent(id, 'Removido da lista');
  };

  const handleDelete = (id: string) => {
    removeStudent(id);
  };

  const toggleSort = () => {
    setSortAZ(prev => prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none');
  };

  return (
    <Card style={{ borderTopWidth: '0.1875rem', borderTopColor: `hsl(${cg.colorHsl})` }}>
      <CardHeader className="pb-2 max-[480px]:pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex min-w-0 items-center gap-2 text-sm">
            <span>{cg.icon}</span>
            <span className="break-words [overflow-wrap:anywhere]">{label}</span>
            <span className="text-xs font-normal text-muted-foreground">({schedule})</span>
            <span className="text-xs font-normal text-primary">{formatCurrency(tuition)}/mês</span>
          </CardTitle>
          <span
            className="self-start rounded-full px-2 py-0.5 text-xs font-semibold sm:self-auto"
            style={{ backgroundColor: `hsl(${cg.colorHsl} / 0.15)`, color: `hsl(${cg.colorHsl})` }}
          >
            {count} aluno{count !== 1 ? 's' : ''}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <StudentForm classGroupId={classGroupId} defaultSubGroup={subGroup} />

        <div className="hidden items-center rounded-md bg-primary/10 px-2 py-1.5 text-xs font-semibold text-primary md:flex">
          <div className="grid flex-1 grid-cols-4 gap-2">
            <span className="flex items-center gap-1">
              ALUNO
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={toggleSort}>
                    {sortAZ === 'desc' ? <ArrowUpAZ className="h-3.5 w-3.5" /> : <ArrowDownAZ className="h-3.5 w-3.5" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {sortAZ === 'none' ? 'Ordenar A-Z' : sortAZ === 'asc' ? 'Ordenar Z-A' : 'Ordem original'}
                </TooltipContent>
              </Tooltip>
              {sortAZ !== 'none' && (
                <span className="text-[0.625rem] font-normal text-muted-foreground">
                  ({sortAZ === 'asc' ? 'A-Z' : 'Z-A'})
                </span>
              )}
            </span>
            <span>RESPONSÁVEL</span>
              <span>WHATSAPP</span>
              <span>MENSALIDADE</span>
          </div>
          <span className="ml-2 w-20" />
        </div>

        <div className="flex items-center justify-between gap-4 rounded-md bg-primary/10 px-3 py-2 text-xs font-semibold text-primary md:hidden">
          <span>ALUNOS</span>
          <Button variant="ghost" className="h-auto px-2 py-1 text-xs" onClick={toggleSort}>
            {sortAZ === 'desc' ? <ArrowUpAZ className="h-4 w-4" /> : <ArrowDownAZ className="h-4 w-4" />}
            <span>{sortAZ === 'none' ? 'A-Z' : sortAZ === 'asc' ? 'Z-A' : 'Original'}</span>
          </Button>
        </div>

        <div className="space-y-4 md:space-y-0.5">
          {sorted.length === 0 ? (
            <p className="py-2 text-center text-xs text-muted-foreground">Nenhum aluno cadastrado</p>
          ) : (
            sorted.map(s => (
              <StudentCard key={s.id} student={s} onView={onViewStudent} onRemove={handleRemove} onDelete={handleDelete} compact />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
