import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Shield, Key, LogOut, Trash2, AlertCircle } from "lucide-react";
import { sanitizeErrorMessage } from "@/lib/sanitize";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function SecuritySettings() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [masterPasswordInput, setMasterPasswordInput] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const MASTER_PASSWORD = "Jo@o1990";


  const handleUpdatePassword = async () => {
    if (!newPassword || newPassword !== confirmPassword) {
      toast({ title: "Erro", description: "As senhas não coincidem ou estão vazias.", variant: "destructive" });
      return;
    }
    
    if (newPassword.length < 6) {
      toast({ title: "Erro", description: "A senha deve ter pelo menos 6 caracteres.", variant: "destructive" });
      return;
    }

    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdatingPassword(false);
    
    if (error) {
      toast({ title: "Erro ao atualizar senha", description: sanitizeErrorMessage(error.message), variant: "destructive" });
    } else {
      toast({ title: "Senha atualizada com sucesso" });
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleSignOutAllDevices = async () => {
    setSigningOutAll(true);
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    setSigningOutAll(false);
    
    if (error) {
      toast({ title: "Erro ao sair de todos os dispositivos", description: sanitizeErrorMessage(error.message), variant: "destructive" });
    } else {
      toast({ title: "Você saiu de todos os dispositivos" });
      // The session will be cleared and the user will be redirected by AuthContext
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const { error } = await supabase.rpc('delete_own_user');
      if (error) throw error;
      
      toast({ title: "Conta excluída", description: "Sua conta foi permanentemente removida." });
      await signOut();
    } catch (error: any) {
      toast({ title: "Erro ao excluir conta", description: sanitizeErrorMessage(error.message), variant: "destructive" });
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Change Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-primary" />
            <CardTitle>Trocar Senha</CardTitle>
          </div>
          <CardDescription>Crie uma nova senha para sua conta.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nova Senha</Label>
              <Input 
                id="new-password" 
                type="password" 
                value={newPassword} 
                onChange={(e) => setNewPassword(e.target.value)} 
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
              <Input 
                id="confirm-password" 
                type="password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)} 
                placeholder="Confirme a senha"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleUpdatePassword} disabled={updatingPassword}>
            {updatingPassword ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Atualizar Senha
          </Button>
        </CardFooter>
      </Card>

      {/* Sessions Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-primary" />
            <CardTitle>Gerenciar Sessões</CardTitle>
          </div>
          <CardDescription>Saia da sua conta em todos os outros dispositivos conectados.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Isso encerrará todas as suas sessões atuais em outros navegadores ou aparelhos.</p>
        </CardContent>
        <CardFooter>
          <Button variant="outline" onClick={handleSignOutAllDevices} disabled={signingOutAll}>
            {signingOutAll ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Sair de Todos os Dispositivos
          </Button>
        </CardFooter>
      </Card>

      {/* Account Deletion */}
      {!isUnlocked ? (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-destructive" />
              <CardTitle className="text-destructive">Zona de Perigo (Bloqueada)</CardTitle>
            </div>
            <CardDescription>A senha mestra é necessária para desbloquear esta seção.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="space-y-2">
                <Label htmlFor="master-password">Senha Mestra</Label>
                <div className="flex gap-2">
                  <Input 
                    id="master-password" 
                    type="password" 
                    value={masterPasswordInput} 
                    onChange={(e) => setMasterPasswordInput(e.target.value)} 
                    placeholder="Digite a senha mestra"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (masterPasswordInput === MASTER_PASSWORD) {
                          setIsUnlocked(true);
                        } else {
                          toast({ title: "Senha incorreta", variant: "destructive" });
                        }
                      }
                    }}
                  />
                  <Button variant="destructive" onClick={() => {
                    if (masterPasswordInput === MASTER_PASSWORD) {
                      setIsUnlocked(true);
                    } else {
                      toast({ title: "Senha incorreta", variant: "destructive" });
                    }
                  }}>
                    Desbloquear
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-destructive/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              <CardTitle className="text-destructive">Zona de Perigo</CardTitle>
            </div>
            <CardDescription>Ações permanentes e irreversíveis para sua conta.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-3 p-3 bg-destructive/10 rounded-lg text-destructive border border-destructive/20">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <p className="text-sm">Ao excluir sua conta, todos os seus dados pessoais, configurações e acessos serão removidos permanentemente. Esta ação não pode ser desfeita.</p>
            </div>
          </CardContent>
          <CardFooter>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">Excluir Minha Conta</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tem certeza absoluta?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação é irreversível. Isso excluirá permanentemente sua conta de nossos servidores e removerá todos os seus dados associados.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction 
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={handleDeleteAccount}
                    disabled={deletingAccount}
                  >
                    {deletingAccount ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Sim, Excluir Minha Conta
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}