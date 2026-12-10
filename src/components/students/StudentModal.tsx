import { useEffect, useState } from 'react';
import { Student, getClassGroupLabel, formatPhone, getClassTuitionKey } from '@/lib/student-data';
import { useStudents } from '@/hooks/useStudents';
import { formatCurrency } from '@/lib/financial-data';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MessageCircle, Printer, UserX, UserCheck, Pencil, Save, X } from 'lucide-react';

interface Props {
  student: Student | null;
  open: boolean;
  onClose: () => void;
}

export function StudentModal({ student, open, onClose }: Props) {
  const { updateStudent, inactivateStudent, reactivateStudent, tuitionConfig, monthsPaidByStudent, setMonthsPaid } = useStudents();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Student | null>(null);
  const [reason, setReason] = useState('');
  const [showInactivate, setShowInactivate] = useState(false);

  useEffect(() => {
    if (!open) {
      setEditing(false);
      setForm(null);
      setReason('');
      setShowInactivate(false);
    }
  }, [open]);

  useEffect(() => {
    setEditing(false);
    setForm(null);
    setReason('');
    setShowInactivate(false);
  }, [student?.id]);

  if (!student) return null;

  const current = editing && form ? form : student;
  const tuitionKey = getClassTuitionKey(current.classGroupId, current.subGroup);
  const tuitionConfigForStudent = tuitionConfig[tuitionKey] ?? { tuition: 0, courseMonths: 12 };
  const monthsPaid = monthsPaidByStudent[current.id] ?? current.monthsPaid ?? 0;
  const tuition = tuitionConfigForStudent.tuition;
  const receivedInYear = tuition * monthsPaid;

  const startEdit = () => { setForm({ ...student }); setEditing(true); };
  const cancelEdit = () => { setEditing(false); setForm(null); };
  const saveEdit = () => {
    if (form) {
      updateStudent(student.id, form);
      setEditing(false);
      setForm(null);
    }
  };

  const handleInactivate = () => {
    inactivateStudent(student.id, reason);
    setShowInactivate(false);
    setReason('');
    onClose();
  };

  const handleReactivate = () => {
    reactivateStudent(student.id);
    onClose();
  };

  const whatsappLink = current.guardian.whatsapp
    ? `https://wa.me/55${current.guardian.whatsapp.replace(/\D/g, '')}`
    : null;

  const handlePrint = () => window.print();

  const updateForm = (field: string, value: string) => {
    if (!form) return;
    if (field.startsWith('guardian.')) {
      const gField = field.replace('guardian.', '');
      setForm({ ...form, guardian: { ...form.guardian, [gField]: value } });
    } else {
      setForm({ ...form, [field]: value });
    }
  };

  const permanence = student.enrollmentDate
    ? (() => {
      const start = new Date(student.enrollmentDate);
      const end = student.inactivationDate ? new Date(student.inactivationDate) : new Date();
      const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
      return months < 1 ? 'Menos de 1 mês' : `${months} mês(es)`;
    })()
    : '-';

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {current.name}
            {!current.active && <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded">Inativo</span>}
          </DialogTitle>
          <DialogDescription>{getClassGroupLabel(current.classGroupId, current.subGroup)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Dados Cadastrais */}
          <section>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Dados Cadastrais</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nome</Label>
                {editing ? (
                  <Input value={form?.name || ''} onChange={e => updateForm('name', e.target.value)} className="h-8 text-sm" />
                ) : (
                  <p className="text-sm font-medium">{current.name}</p>
                )}
              </div>
              <div>
                <Label className="text-xs">Data de Nascimento</Label>
                {editing ? (
                  <Input type="date" value={form?.birthDate || ''} onChange={e => updateForm('birthDate', e.target.value)} className="h-8 text-sm" />
                ) : (
                  <p className="text-sm">{current.birthDate ? new Date(current.birthDate + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</p>
                )}
              </div>
              <div>
                <Label className="text-xs">Data de Matrícula</Label>
                {editing ? (
                  <Input type="date" value={form?.enrollmentDate || ''} onChange={e => updateForm('enrollmentDate', e.target.value)} className="h-8 text-sm" />
                ) : (
                  <p className="text-sm">{current.enrollmentDate ? new Date(current.enrollmentDate + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</p>
                )}
              </div>
              <div>
                <Label className="text-xs">Permanência</Label>
                <p className="text-sm">{permanence}</p>
              </div>
            </div>
          </section>

           <section className="rounded-md border border-primary/20 bg-primary/5 p-3">
             <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Mensalidade</h4>
             <div className="grid grid-cols-2 gap-3">
               <div>
                 <Label className="text-xs">Valor da Mensalidade</Label>
                 <p className="text-sm font-semibold text-primary">{formatCurrency(tuition)}</p>
               </div>
               <div>
                 <Label className="text-xs">Meses pagos no ano</Label>
                 {editing ? (
                   <Input
                     type="number"
                     min={0}
                      max={tuitionConfigForStudent.courseMonths}
                      value={monthsPaid}
                      onChange={e => setMonthsPaid(current.id, Number(e.target.value) || 0)}
                     className="h-8 text-sm"
                   />
                 ) : (
                    <p className="text-sm font-medium">{monthsPaid}</p>
                 )}
               </div>
               <div className="col-span-2">
                 <Label className="text-xs">Valor recebido no ano</Label>
                 <p className="text-sm font-semibold text-success">{formatCurrency(receivedInYear)}</p>
               </div>
             </div>
           </section>

           {/* Responsável */}
           <section>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Responsável</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nome</Label>
                {editing ? (
                  <Input value={form?.guardian.name || ''} onChange={e => updateForm('guardian.name', e.target.value)} className="h-8 text-sm" />
                ) : (
                  <p className="text-sm">{current.guardian.name || '-'}</p>
                )}
              </div>
              <div>
                <Label className="text-xs">WhatsApp</Label>
                {editing ? (
                  <Input value={form?.guardian.whatsapp || ''} onChange={e => updateForm('guardian.whatsapp', formatPhone(e.target.value))} className="h-8 text-sm" placeholder="(21) 99999-9999" />
                ) : (
                  <p className="text-sm">{current.guardian.whatsapp || '-'}</p>
                )}
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Endereço</Label>
                {editing ? (
                  <Input value={form?.guardian.address || ''} onChange={e => updateForm('guardian.address', e.target.value)} className="h-8 text-sm" />
                ) : (
                  <p className="text-sm">{current.guardian.address || '-'}</p>
                )}
              </div>
            </div>
          </section>

          {/* Observações */}
          <section>
            <Label className="text-xs">Observações</Label>
            {editing ? (
              <Textarea value={form?.observations || ''} onChange={e => updateForm('observations', e.target.value)} className="text-sm" rows={2} />
            ) : (
              <p className="text-sm text-muted-foreground">{current.observations || 'Nenhuma observação.'}</p>
            )}
          </section>

          {/* Inativação */}
          {!current.active && (
            <section className="bg-destructive/5 p-3 rounded-md">
              <p className="text-xs text-destructive font-medium">Inativo desde: {current.inactivationDate ? new Date(current.inactivationDate + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}</p>
              {current.inactivationReason && <p className="text-xs text-muted-foreground mt-1">Motivo: {current.inactivationReason}</p>}
            </section>
          )}

          {showInactivate && (
            <section className="border border-destructive/30 p-3 rounded-md space-y-2">
              <Label className="text-xs">Motivo da inativação</Label>
              <Textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="Motivo da saída..." className="text-sm" />
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" onClick={handleInactivate}>Confirmar Inativação</Button>
                <Button size="sm" variant="outline" onClick={() => setShowInactivate(false)}>Cancelar</Button>
              </div>
            </section>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            {editing ? (
              <>
                <Button size="sm" onClick={saveEdit}><Save className="h-3.5 w-3.5 mr-1" />Salvar</Button>
                <Button size="sm" variant="outline" onClick={cancelEdit}><X className="h-3.5 w-3.5 mr-1" />Cancelar</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={startEdit}><Pencil className="h-3.5 w-3.5 mr-1" />Editar</Button>
                {current.active ? (
                  <Button size="sm" variant="outline" className="text-destructive" onClick={() => setShowInactivate(true)}>
                    <UserX className="h-3.5 w-3.5 mr-1" />Inativar
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="text-success" onClick={handleReactivate}>
                    <UserCheck className="h-3.5 w-3.5 mr-1" />Reativar
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="h-3.5 w-3.5 mr-1" />Imprimir</Button>
                {whatsappLink && (
                  <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="text-success">
                      <MessageCircle className="h-3.5 w-3.5 mr-1" />WhatsApp
                    </Button>
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
