import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useFinancial } from "@/hooks/useFinancial";
import { useStudents } from "@/hooks/useStudents";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Globe, Coins, Monitor, Archive, TriangleAlert } from "lucide-react";

export function SystemSettings() {
  const { toast } = useToast();
  const { data, year, closeYear, yearlyData, clearAllFinancialData } = useFinancial();
  const { goals, snapshots, exportData: exportStudents } = useStudents();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [dangerDialogOpen, setDangerDialogOpen] = useState(false);
  const [dangerConfirmationText, setDangerConfirmationText] = useState('');
  const [currency, setCurrency] = useState("BRL");
  const [language, setLanguage] = useState("pt-BR");
  const [notifications, setNotifications] = useState(true);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast({
        title: "Configurações salvas",
        description: "As alterações do sistema foram aplicadas com sucesso.",
      });
    }, 1000);
  };

  const handleStartYearClose = () => {
    const studentData = JSON.parse(exportStudents());
    const backup = new Blob([JSON.stringify({
      version: '1.0',
      timestamp: new Date().toISOString(),
      year,
      financial: data,
      ...studentData,
    }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(backup);
    const link = document.createElement('a');
    link.href = url;
    link.download = `escola-${year}-fechado.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setConfirmationText('');
    setCloseDialogOpen(true);
  };

  const handleConfirmYearClose = () => {
    if (confirmationText !== 'ZERAR') return;
    const nextYear = closeYear();
    setCloseDialogOpen(false);
    setConfirmationText('');
    toast({
      title: `Ano ${nextYear} iniciado`,
      description: `O ano ${year} foi fechado e permanece disponível para consulta.`,
    });
  };

  const handleStartDangerReset = () => {
    const studentData = JSON.parse(exportStudents());
    const backup = new Blob([JSON.stringify({
      version: '1.0',
      timestamp: new Date().toISOString(),
      financial: yearlyData,
      students: studentData.students,
      goals: studentData.goals,
      snapshots: studentData.snapshots,
      reports: localStorage.getItem('era-individual-reports-v1')
        ? JSON.parse(localStorage.getItem('era-individual-reports-v1') as string)
        : {},
      localStorage: Object.fromEntries(
        Object.keys(localStorage)
          .filter(key => key.startsWith('era-'))
          .map(key => [key, localStorage.getItem(key)])
      ),
    }, null, 2)], { type: 'application/json' });
    try {
      const url = URL.createObjectURL(backup);
      if (!url) throw new Error('Não foi possível preparar o backup.');
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup-completo-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDangerConfirmationText('');
      setDangerDialogOpen(true);
    } catch (error) {
      toast({ title: 'Backup não realizado', description: 'O processo foi interrompido e nenhum dado foi apagado.', variant: 'destructive' });
    }
  };

  const handleConfirmDangerReset = async () => {
    if (dangerConfirmationText !== 'APAGAR TUDO' || !user) return;
    const { error: studentsError } = await supabase.from('alunos').delete().eq('user_id', user.id);
    if (studentsError) {
      toast({ title: 'Não foi possível apagar os dados', description: studentsError.message, variant: 'destructive' });
      return;
    }
    const { error: employeesError } = await supabase.from('funcionarios').delete().eq('user_id', user.id);
    if (employeesError) {
      toast({ title: 'Não foi possível apagar os dados', description: employeesError.message, variant: 'destructive' });
      return;
    }
    clearAllFinancialData();
    localStorage.removeItem('era-financeiro-por-ano');
    localStorage.removeItem('era-financeiro-2026');
    localStorage.setItem('era-alunos-2026-v2', JSON.stringify({ goals, snapshots: [] }));
    localStorage.removeItem('era-individual-reports-v1');
    setDangerDialogOpen(false);
    setDangerConfirmationText('');
    toast({
      title: 'Dados apagados',
      description: 'O sistema foi reiniciado mantendo seu acesso, tema, logo e percentuais.',
    });
    window.location.reload();
  };

  return (
    <div className="space-y-6 max-w-md">
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Coins className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-medium">Regional e Moeda</h3>
        </div>
        
        <div className="space-y-2">
          <Label>Moeda Principal</Label>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a moeda" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BRL">Real (BRL)</SelectItem>
              <SelectItem value="USD">Dólar (USD)</SelectItem>
              <SelectItem value="EUR">Euro (EUR)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Idioma do Sistema</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o idioma" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
              <SelectItem value="en-US">English (US)</SelectItem>
              <SelectItem value="es-ES">Español</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      <div className="space-y-4 pt-2">
        <div className="flex items-center gap-2 mb-2">
          <Monitor className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-medium">Preferências de Exibição</h3>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Notificações em Tempo Real</Label>
            <p className="text-sm text-muted-foreground">Receba alertas de novas transações.</p>
          </div>
          <Switch checked={notifications} onCheckedChange={setNotifications} />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Modo Compacto</Label>
            <p className="text-sm text-muted-foreground">Reduz o espaçamento nas tabelas.</p>
          </div>
          <Switch defaultChecked={false} />
        </div>
      </div>

      <Button className="w-full sm:w-auto" onClick={handleSave} disabled={saving}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar Configurações"}
      </Button>

      <Separator />

      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2 mb-2">
          <Archive className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-medium">Fechamento anual</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Faça o backup do ano {year} e inicie o ano seguinte sem movimentações financeiras.
        </p>
        <Button variant="destructive" onClick={handleStartYearClose} className="w-full sm:w-auto">
          Fechar ano e iniciar novo ano
        </Button>
      </div>

      <Separator />

      <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
        <div className="flex items-center gap-2">
          <TriangleAlert className="h-5 w-5 text-destructive" />
          <h3 className="text-lg font-medium text-destructive">Zona de perigo</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Esta ação apagará alunos, turmas, histórico, fluxo de caixa, cantina, análise salarial, reservas e pró-labore.
        </p>
        <Button variant="destructive" onClick={handleStartDangerReset} className="w-full">
          Apagar todos os dados e começar do zero
        </Button>
      </div>

      <AlertDialog open={dangerDialogOpen} onOpenChange={setDangerDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar todos os dados?</AlertDialogTitle>
            <AlertDialogDescription>
              Um backup completo foi baixado. Esta ação apagará alunos, turmas, histórico, fluxo de caixa, cantina, análise salarial, reservas e pró-labore. Login, tema, logo e percentuais configurados serão mantidos. Digite APAGAR TUDO para confirmar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={dangerConfirmationText}
            onChange={event => setDangerConfirmationText(event.target.value)}
            placeholder="Digite APAGAR TUDO"
            autoFocus
          />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDangerConfirmationText('')}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDangerReset}
              disabled={dangerConfirmationText !== 'APAGAR TUDO'}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Apagar tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar fechamento do ano {year}</AlertDialogTitle>
            <AlertDialogDescription>
              O backup foi baixado. O ano atual será mantido para consulta e o ano seguinte será criado com os dados financeiros zerados. Digite ZERAR para confirmar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={confirmationText}
            onChange={event => setConfirmationText(event.target.value)}
            placeholder="Digite ZERAR"
            autoFocus
          />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmationText('')}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmYearClose} disabled={confirmationText !== 'ZERAR'}>
              Confirmar e iniciar novo ano
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Separator() {
  return <div className="h-[1px] w-full bg-border my-4" />;
}
