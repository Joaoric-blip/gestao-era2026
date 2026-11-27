import { useState } from 'react';
import { useFinancial } from '@/hooks/useFinancial';
import { useEmployees } from '@/hooks/useEmployees';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Info } from 'lucide-react';
import {
  MONTHS,
  calcResultado,
  formatCurrency,
  formatPercent,
} from '@/lib/financial-data';

export default function SalaryAnalysis() {
  const { data, updateData } = useFinancial();
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useEmployees();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [isSavingEmployee, setIsSavingEmployee] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [editEmployeeName, setEditEmployeeName] = useState('');
  const [isUpdatingEmployee, setIsUpdatingEmployee] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deletingEmployeeId, setDeletingEmployeeId] = useState<string | null>(null);
  const [isDeletingEmployee, setIsDeletingEmployee] = useState(false);

  const last3 = data.cashFlow
    .map((m, i) => ({ ...m, index: i }))
    .filter(m => m.faturamento > 0)
    .slice(-3);

  const avgFaturamento = last3.length > 0 ? last3.reduce((s, m) => s + m.faturamento, 0) / last3.length : 0;
  const avgDespesas = last3.length > 0 ? last3.reduce((s, m) => s + m.despesasFixas + m.despesasVariaveis, 0) / last3.length : 0;
  const avgResultado = avgFaturamento - avgDespesas;
  const avgMargem = avgFaturamento > 0 ? (avgResultado / avgFaturamento) * 100 : 0;

  const salaryActual = data.salaryActual || { professora: 600, joao: 450, luany: 450 };
  const salaryProposal = data.salaryProposal || { professora: 600, joao: 450, luany: 450 };

  const legacyKeyByName: Record<string, string> = {
    'Professora Luize': 'professora',
    'João Anderson': 'joao',
    'Luany': 'luany',
  };

  const getSalaryValue = (map: Record<string, number>, id: string, name: string) => {
    if (typeof map[id] === 'number') return map[id];
    const legacyKey = legacyKeyByName[name];
    if (legacyKey && typeof map[legacyKey] === 'number') return map[legacyKey];
    return 0;
  };

  const totalSalarioAtual = employees.reduce((s, e) => s + getSalaryValue(salaryActual, e.id, e.name), 0);
  const totalProposto = employees.reduce((s, e) => s + getSalaryValue(salaryProposal, e.id, e.name), 0);
  const aumento = totalProposto - totalSalarioAtual;

  const despesasComNovos = avgDespesas + aumento;
  const resultadoProjetado = avgFaturamento - despesasComNovos;
  const margemProjetada = avgFaturamento > 0 ? (resultadoProjetado / avgFaturamento) * 100 : 0;

  const lucroMinimo = avgFaturamento * 0.2;
  const lucroOk = resultadoProjetado >= lucroMinimo;
  const margemOk = margemProjetada >= 20;
  const aprovado = lucroOk && margemOk;

  const faturamentoNecessario = despesasComNovos / 0.8;
  const falta = faturamentoNecessario - avgFaturamento;
  const percentFalta = avgFaturamento > 0 ? (falta / avgFaturamento) * 100 : 0;

  const updateProposal = (key: string, val: number) => {
    updateData(prev => ({ ...prev, salaryProposal: { ...(prev.salaryProposal || {}), [key]: val } }));
  };

  const updateActual = (key: string, val: number) => {
    updateData(prev => ({
      ...prev,
      salaryActual: { ...(prev.salaryActual || { professora: 600, joao: 450, luany: 450 }), [key]: val },
    }));
  };

  const handleAddEmployee = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (isSavingEmployee) return;
    setIsSavingEmployee(true);
    const ok = await addEmployee(newEmployeeName);
    setIsSavingEmployee(false);
    if (ok) {
      setNewEmployeeName('');
      setIsDialogOpen(false);
    }
  };

  const handleOpenEdit = (id: string, name: string) => {
    setEditingEmployeeId(id);
    setEditEmployeeName(name);
    setIsEditDialogOpen(true);
  };

  const handleUpdateEmployee = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (isUpdatingEmployee || !editingEmployeeId) return;
    setIsUpdatingEmployee(true);
    const ok = await updateEmployee(editingEmployeeId, editEmployeeName);
    setIsUpdatingEmployee(false);
    if (ok) {
      setIsEditDialogOpen(false);
      setEditingEmployeeId(null);
      setEditEmployeeName('');
    }
  };

  const handleOpenDelete = (id: string) => {
    setDeletingEmployeeId(id);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteEmployee = async () => {
    if (isDeletingEmployee || !deletingEmployeeId) return;
    setIsDeletingEmployee(true);
    const ok = await deleteEmployee(deletingEmployeeId);
    if (ok) {
      updateData(prev => {
        const { [deletingEmployeeId]: _actual, ...restActual } = prev.salaryActual || {};
        const { [deletingEmployeeId]: _proposal, ...restProposal } = prev.salaryProposal || {};
        return { ...prev, salaryActual: restActual, salaryProposal: restProposal };
      });
      setIsDeleteDialogOpen(false);
      setDeletingEmployeeId(null);
    }
    setIsDeletingEmployee(false);
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Real Data */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">📊 Dados Reais - Últimos 3 Meses</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-center">
            <thead>
              <tr>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">MÊS</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">FATURAMENTO</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">DESPESAS</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">RESULTADO</th>
              </tr>
            </thead>
            <tbody>
              {last3.map(m => (
                <tr key={m.index} className="border-b">
                  <td className="px-3 py-2 text-sm font-semibold">{MONTHS[m.index]}</td>
                  <td className="px-3 py-2 text-sm text-success">{formatCurrency(m.faturamento)}</td>
                  <td className="px-3 py-2 text-sm text-destructive">{formatCurrency(m.despesasFixas + m.despesasVariaveis)}</td>
                  <td className={`px-3 py-2 text-sm font-medium ${calcResultado(m) >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(calcResultado(m))}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-primary/10 font-bold">
                <td className="px-3 py-2 text-sm">MÉDIA</td>
                <td className="px-3 py-2 text-sm text-success">{formatCurrency(avgFaturamento)}</td>
                <td className="px-3 py-2 text-sm text-destructive">{formatCurrency(avgDespesas)}</td>
                <td className={`px-3 py-2 text-sm ${avgResultado >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {formatCurrency(avgResultado)} ({formatPercent(avgMargem)})
                </td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {/* Section 2: Team Salaries */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-base">👥 Salários da Equipe</CardTitle>
            <Button size="sm" onClick={() => setIsDialogOpen(true)}>Adicionar</Button>
          </div>
        </CardHeader>
        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setNewEmployeeName('');
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar funcionário</DialogTitle>
              <DialogDescription>Informe o nome do funcionário para incluir na lista.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employee-name">Nome do funcionário</Label>
                <Input
                  id="employee-name"
                  value={newEmployeeName}
                  onChange={(event) => setNewEmployeeName(event.target.value)}
                  placeholder="Ex.: Maria Silva"
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSavingEmployee}>
                  Adicionar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog
          open={isEditDialogOpen}
          onOpenChange={(open) => {
            setIsEditDialogOpen(open);
            if (!open) {
              setEditingEmployeeId(null);
              setEditEmployeeName('');
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar funcionário</DialogTitle>
              <DialogDescription>Atualize o nome do funcionário selecionado.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateEmployee} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employee-edit-name">Nome do funcionário</Label>
                <Input
                  id="employee-edit-name"
                  value={editEmployeeName}
                  onChange={(event) => setEditEmployeeName(event.target.value)}
                  placeholder="Ex.: Maria Silva"
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isUpdatingEmployee}>
                  Salvar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setDeletingEmployeeId(null);
        }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir funcionário</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação remove o funcionário da lista. Você pode adicionar novamente depois, se necessário.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteEmployee}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={isDeletingEmployee}
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-center">
            <thead>
              <tr>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary text-left">FUNCIONÁRIO</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">
                  <Tooltip>
                    <TooltipTrigger className="flex items-center gap-1 justify-center w-full">ATUAL <Info className="h-3 w-3 opacity-70" /></TooltipTrigger>
                    <TooltipContent><p className="text-xs">Salário atual do funcionário (editável)</p></TooltipContent>
                  </Tooltip>
                </th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">MÁXIMO</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">PROPOSTO</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">AUMENTO</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">STATUS</th>
                <th className="px-3 py-2 text-xs font-semibold text-primary-foreground bg-primary">AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => {
                const atual = getSalaryValue(salaryActual, emp.id, emp.name);
                const proposto = getSalaryValue(salaryProposal, emp.id, emp.name);
                const diff = proposto - atual;
                const ok = proposto <= emp.salaryMax;
                return (
                  <tr key={emp.id} className="border-b">
                    <td className="px-3 py-2 text-sm text-left font-medium">{emp.name}</td>
                    <td className="px-1 py-1 w-32">
                      <CurrencyInput value={atual} onChange={v => updateActual(emp.id, v)} />
                    </td>
                    <td className="px-3 py-2 text-sm text-muted-foreground">{formatCurrency(emp.salaryMax)}</td>
                    <td className="px-1 py-1 w-32">
                      <CurrencyInput value={proposto} onChange={v => updateProposal(emp.id, v)} />
                    </td>
                    <td className={`px-3 py-2 text-sm font-medium ${diff > 0 ? 'text-warning' : 'text-muted-foreground'}`}>
                      {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                    </td>
                    <td className="px-3 py-2 text-lg">
                      <Tooltip>
                        <TooltipTrigger>{ok ? '✅' : '❌'}</TooltipTrigger>
                        <TooltipContent><p className="text-xs">{ok ? 'Dentro do limite máximo' : 'Acima do limite máximo permitido'}</p></TooltipContent>
                      </Tooltip>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleOpenEdit(emp.id, emp.name)}>
                          Editar
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleOpenDelete(emp.id)}>
                          Excluir
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-primary/10 font-bold">
                <td className="px-3 py-2 text-sm text-left">TOTAL</td>
                <td className="px-3 py-2 text-sm">{formatCurrency(totalSalarioAtual)}</td>
                <td></td>
                <td className="px-3 py-2 text-sm">{formatCurrency(totalProposto)}</td>
                <td className={`px-3 py-2 text-sm ${aumento > 0 ? 'text-warning' : ''}`}>
                  {aumento > 0 ? '+' : ''}{formatCurrency(aumento)}
                </td>
                <td></td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {/* Section 3 & 4: Viability + Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">📈 Análise de Viabilidade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Faturamento Médio Real</span>
              <span className="text-sm font-semibold text-success">{formatCurrency(avgFaturamento)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Despesas Totais (c/ novos salários)</span>
              <span className="text-sm font-semibold text-destructive">{formatCurrency(despesasComNovos)}</span>
            </div>
            <div className="border-t pt-4">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">RESULTADO MENSAL PROJETADO</p>
                <p className={`text-3xl font-bold ${resultadoProjetado >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {formatCurrency(resultadoProjetado)}
                </p>
              </div>
              <div className="text-center mt-3">
                <p className="text-xs text-muted-foreground mb-1">MARGEM DE LUCRO</p>
                <p className={`text-2xl font-bold ${margemProjetada >= 20 ? 'text-success' : margemProjetada >= 10 ? 'text-warning' : 'text-destructive'}`}>
                  {formatPercent(margemProjetada)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">🔒 Regras de Segurança</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted">
              <div>
                <p className="text-sm font-medium">Lucro Mínimo Recomendado (20%)</p>
                <p className="text-xs text-muted-foreground">Mínimo: {formatCurrency(lucroMinimo)}</p>
              </div>
              <span className="text-lg">{lucroOk ? '✅ APROVADO' : '❌ REPROVADO'}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted">
              <div>
                <p className="text-sm font-medium">Margem Mínima (20%)</p>
                <p className="text-xs text-muted-foreground">Atual: {formatPercent(margemProjetada)}</p>
              </div>
              <span className="text-lg">{margemOk ? '✅ APROVADO' : '❌ REPROVADO'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 5: Final Verdict */}
      <Card className={`border-2 ${aprovado ? 'border-success bg-success/5' : 'border-destructive bg-destructive/5'}`}>
        <CardContent className="py-6 text-center">
          <p className={`text-xl font-bold ${aprovado ? 'text-success' : 'text-destructive'}`}>
            {aprovado
              ? '✅ AUMENTO APROVADO COM SEGURANÇA'
              : '❌ AUMENTO NÃO RECOMENDADO - Sem margem de segurança'}
          </p>
        </CardContent>
      </Card>

      {/* Section 6: How much is missing */}
      {!aprovado && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">📊 Quanto Falta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-xs text-muted-foreground">Faturamento Necessário</p>
                <p className="text-lg font-bold text-info">{formatCurrency(faturamentoNecessario)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Faturamento Atual</p>
                <p className="text-lg font-bold">{formatCurrency(avgFaturamento)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">FALTA</p>
                <p className="text-lg font-bold text-destructive">{formatCurrency(Math.max(0, falta))}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">% que falta</p>
                <p className="text-lg font-bold text-warning">{formatPercent(Math.max(0, percentFalta))}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
