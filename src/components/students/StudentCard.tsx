import { Student, CLASS_GROUPS, getClassGroupLabel, getClassTuitionKey } from '@/lib/student-data';
import { useStudents } from '@/hooks/useStudents';
import { formatCurrency } from '@/lib/financial-data';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { X, Eye, MessageCircle, Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface Props {
  student: Student;
  onView: (student: Student) => void;
  onRemove?: (id: string) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

export function StudentCard({ student, onView, onRemove, onDelete, compact }: Props) {
  const { tuitionConfig } = useStudents();
  const cg = CLASS_GROUPS.find(c => c.id === student.classGroupId);
  const tuition = tuitionConfig[getClassTuitionKey(student.classGroupId, student.subGroup)]?.tuition ?? 0;
  const borderColor = cg ? `hsl(${cg.colorHsl})` : undefined;

  const whatsappLink = student.guardian.whatsapp
    ? `https://wa.me/55${student.guardian.whatsapp.replace(/\D/g, '')}`
    : null;

  const deleteButton = onDelete ? (
    <AlertDialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <AlertDialogTrigger asChild>
            <button className="rounded p-1 hover:bg-destructive/10">
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </button>
          </AlertDialogTrigger>
        </TooltipTrigger>
        <TooltipContent><p className="text-xs">Excluir aluno permanentemente</p></TooltipContent>
      </Tooltip>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir aluno permanentemente?</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir <strong>{student.name}</strong>? Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => onDelete(student.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ) : null;

  if (compact) {
    return (
      <div className="group rounded-md border border-transparent p-4 transition-colors hover:bg-muted/50 max-[480px]:p-3">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 md:grid-cols-4 md:gap-2">
            <button
              onClick={() => onView(student)}
              className="text-left text-sm font-medium text-foreground transition-colors hover:text-primary max-[480px]:text-[0.9375rem] [overflow-wrap:anywhere] [word-break:break-word] md:truncate"
            >
              <span className="mb-0.5 block text-[0.625rem] uppercase tracking-wide text-muted-foreground/80 md:hidden">Aluno</span>
              {student.name}
            </button>

            <span className="text-xs text-muted-foreground [overflow-wrap:anywhere] [word-break:break-word] md:truncate">
              <span className="mb-0.5 block text-[0.625rem] uppercase tracking-wide text-muted-foreground/80 md:hidden">Responsável</span>
              {student.guardian.name || '—'}
            </span>

             <span className="text-xs text-muted-foreground break-all md:truncate">
               <span className="mb-0.5 block text-[0.625rem] uppercase tracking-wide text-muted-foreground/80 md:hidden">WhatsApp</span>
               {student.guardian.whatsapp || '—'}
             </span>

             <span className="text-xs font-medium text-primary md:truncate">
               <span className="mb-0.5 block text-[0.625rem] uppercase tracking-wide text-muted-foreground/80 md:hidden">Mensalidade</span>
               {formatCurrency(tuition)}
             </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 transition-opacity md:ml-2 md:gap-1 md:opacity-0 md:group-hover:opacity-100">
            {whatsappLink && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="rounded p-1 hover:bg-muted">
                    <MessageCircle className="h-3.5 w-3.5 text-success" />
                  </a>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">Enviar WhatsApp para {student.guardian.name}</p></TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button onClick={() => onView(student)} className="rounded p-1 hover:bg-muted">
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">Ver ficha completa do aluno</p></TooltipContent>
            </Tooltip>
            {onRemove && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={() => onRemove(student.id)} className="rounded p-1 hover:bg-destructive/10">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">Inativar aluno</p></TooltipContent>
              </Tooltip>
            )}
            {deleteButton}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="transition-shadow hover:shadow-md" style={{ borderLeftWidth: '0.25rem', borderLeftColor: borderColor }}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-semibold text-foreground [overflow-wrap:anywhere] [word-break:break-word]">{student.name}</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">{getClassGroupLabel(student.classGroupId, student.subGroup)}</p>
            <p className="text-xs text-muted-foreground [overflow-wrap:anywhere] [word-break:break-word]">Resp: {student.guardian.name}</p>
            {student.guardian.whatsapp && (
              <p className="text-xs text-muted-foreground break-all">{student.guardian.whatsapp}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {whatsappLink && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <MessageCircle className="h-3.5 w-3.5 text-success" />
                    </Button>
                  </a>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">Enviar WhatsApp</p></TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onView(student)}>
                  <Eye className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">Ver ficha completa</p></TooltipContent>
            </Tooltip>
            {deleteButton}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
