import { useEffect, useMemo, useRef, useState } from 'react';
import { useStudents } from '@/hooks/useStudents';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Bold, Eraser, Italic, Printer, Underline } from 'lucide-react';
import DOMPurify from 'dompurify';

const STORAGE_KEY = 'era-individual-reports-v1';

type ReportsByStudent = Record<string, string>;

export default function Reports() {
  const { students } = useStudents();
  const editorRef = useRef<HTMLDivElement>(null);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [reportsByStudent, setReportsByStudent] = useState<ReportsByStudent>({});

  const activeStudents = useMemo(
    () =>
      students
        .filter((student) => student.active)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [students],
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setReportsByStudent(JSON.parse(saved) as ReportsByStudent);
      }
    } catch {
      setReportsByStudent({});
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reportsByStudent));
  }, [reportsByStudent]);

  useEffect(() => {
    if (!selectedStudentId && activeStudents.length > 0) {
      setSelectedStudentId(activeStudents[0].id);
      return;
    }

    if (selectedStudentId && !activeStudents.some((student) => student.id === selectedStudentId)) {
      setSelectedStudentId(activeStudents[0]?.id || '');
    }
  }, [activeStudents, selectedStudentId]);

  const selectedStudent = activeStudents.find((student) => student.id === selectedStudentId);
  const currentReport = selectedStudentId ? reportsByStudent[selectedStudentId] || '' : '';

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = DOMPurify.sanitize(currentReport);
  }, [currentReport, selectedStudentId]);

  const handleEditorInput = () => {
    if (!selectedStudentId || !editorRef.current) return;

    const content = DOMPurify.sanitize(editorRef.current.innerHTML);
    setReportsByStudent((prev) => ({
      ...prev,
      [selectedStudentId]: content,
    }));
  };

  const formatText = (command: 'bold' | 'italic' | 'underline') => {
    if (!selectedStudentId) return;

    editorRef.current?.focus();
    document.execCommand(command);
    handleEditorInput();
  };

  const clearReport = () => {
    if (!selectedStudentId || !editorRef.current) return;

    editorRef.current.innerHTML = '';
    setReportsByStudent((prev) => ({
      ...prev,
      [selectedStudentId]: '',
    }));
    editorRef.current.focus();
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-sm font-medium">Aluno:</span>
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger className="w-full sm:w-[320px]">
              <SelectValue placeholder="Selecione um aluno para escrever o relatório" />
            </SelectTrigger>
            <SelectContent>
              {activeStudents.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => formatText('bold')} disabled={!selectedStudentId}>
            <Bold className="h-4 w-4 mr-1" />
            Negrito
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => formatText('italic')} disabled={!selectedStudentId}>
            <Italic className="h-4 w-4 mr-1" />
            Itálico
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => formatText('underline')} disabled={!selectedStudentId}>
            <Underline className="h-4 w-4 mr-1" />
            Sublinhado
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Button type="button" variant="outline" size="sm" onClick={printReport}>
            <Printer className="h-4 w-4 mr-1" />
            Imprimir
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={clearReport} disabled={!selectedStudentId}>
            <Eraser className="h-4 w-4 mr-1" />
            Limpar
          </Button>
        </div>
      </div>

      {activeStudents.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
          Cadastre alunos na aba de Alunos para começar os relatórios individuais.
        </div>
      ) : (
        <div className="rounded-xl border bg-muted/40 p-3 md:p-6 overflow-auto">
          <div className="mx-auto w-full max-w-[850px] min-h-[1120px] bg-white text-black shadow-xl">
            <div className="border-b px-8 py-5 text-center">
              <h2 className="text-xl font-semibold">Relatório Individual</h2>
              <p className="text-sm text-slate-600">
                {selectedStudent ? `Aluno: ${selectedStudent.name}` : 'Selecione um aluno'}
              </p>
            </div>

            <div
              ref={editorRef}
              contentEditable={Boolean(selectedStudentId)}
              suppressContentEditableWarning
              onInput={handleEditorInput}
              data-placeholder="Página em branco. Comece a digitar o relatório para os pais..."
              className="min-h-[930px] px-10 py-8 text-[15px] leading-7 outline-none whitespace-pre-wrap [&:empty:before]:content-[attr(data-placeholder)] [&:empty:before]:text-slate-400"
            />
          </div>
        </div>
      )}
    </div>
  );
}
