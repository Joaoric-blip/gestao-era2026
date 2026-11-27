
import React, { useRef, useState, useEffect } from 'react';
import { Download, Upload, ShieldCheck, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFinancial } from '@/hooks/useFinancial';
import { useStudents } from '@/hooks/useStudents';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Em um sistema real, isso viria do banco ou variáveis de ambiente.
// Definido conforme solicitação de "senha mestra" para segurança extra.
const MASTER_PASSWORD = "Jo@o1990"; 

export function ExportImportButtons() {
  const { exportData: exportFinancial, importData: importFinancial } = useFinancial();
  const { exportData: exportStudents, importData: importStudents } = useStudents();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isAdmin, setIsAdmin] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [password, setPassword] = useState("");
  const [pendingAction, setPendingAction] = useState<'export' | 'import' | null>(null);

  useEffect(() => {
    const checkRole = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();
      
      if (data?.role === 'admin') {
        setIsAdmin(true);
      }
    };
    checkRole();
  }, [user]);

  const performExport = () => {
    try {
      const financialData = JSON.parse(exportFinancial());
      const studentData = JSON.parse(exportStudents());
      
      const fullBackup = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        financial: financialData,
        students: studentData.students,
        goals: studentData.goals,
        snapshots: studentData.snapshots
      };

      const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-era-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('Backup exportado com sucesso!');
    } catch (error) {
      console.error(error);
      toast.error('Erro ao exportar backup.');
    }
    setPendingAction(null);
  };

  const performImport = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const backup = JSON.parse(content);

        if (backup.financial) {
          importFinancial(JSON.stringify(backup.financial));
        }

        const studentBackup = {
          students: backup.students || [],
          goals: backup.goals || {},
          snapshots: backup.snapshots || []
        };
        
        const success = await importStudents(JSON.stringify(studentBackup));
        
        if (success) {
          toast.success('Dados importados com sucesso!');
        }
      } catch (error) {
        console.error(error);
        toast.error('Erro ao importar arquivo. Verifique se o formato está correto.');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
    setPendingAction(null);
  };

  const handleExportClick = () => {
    if (isAdmin) {
      performExport();
    } else {
      setPendingAction('export');
      setShowPasswordDialog(true);
    }
  };

  const handleImportClick = () => {
    if (isAdmin) {
      fileInputRef.current?.click();
    } else {
      setPendingAction('import');
      setShowPasswordDialog(true);
    }
  };

  const handlePasswordSubmit = () => {
    if (password === MASTER_PASSWORD) {
      setShowPasswordDialog(false);
      setPassword("");
      if (pendingAction === 'export') {
        performExport();
      } else if (pendingAction === 'import') {
        fileInputRef.current?.click();
      }
    } else {
      toast.error("Senha mestra incorreta.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={handleExportClick}
        className="h-8 gap-1.5 text-xs hover:bg-primary/5 border-primary/20"
      >
        <Download className="h-3.5 w-3.5" />
        Exportar JSON
      </Button>
      
      <div className="relative">
        <input
          type="file"
          accept=".json"
          onChange={(e) => e.target.files?.[0] && performImport(e.target.files[0])}
          className="hidden"
          ref={fileInputRef}
        />
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleImportClick}
          className="h-8 gap-1.5 text-xs hover:bg-primary/5 border-primary/20"
        >
          <Upload className="h-3.5 w-3.5" />
          Importar JSON
        </Button>
      </div>

      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-warning" />
              Acesso Restrito
            </DialogTitle>
            <DialogDescription>
              Apenas administradores podem exportar ou importar dados sem senha. 
              Por favor, insira a senha mestra para continuar.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2 py-4">
            <div className="grid flex-1 gap-2">
              <Label htmlFor="password" title="Senha Mestra" className="sr-only">
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Insira a senha mestra..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePasswordSubmit()}
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-start">
            <Button type="button" onClick={handlePasswordSubmit}>
              Confirmar
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowPasswordDialog(false)}>
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
