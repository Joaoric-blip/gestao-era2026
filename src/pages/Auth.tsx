import { useState, useEffect } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight } from "lucide-react";
import { z } from "zod";
import { sanitizeErrorMessage } from "@/lib/sanitize";
import { Separator } from "@/components/ui/separator";
import logoEscola from "@/assets/logo-escola.png";

const loginSchema = z.object({
  email: z.string().email("Insira um e-mail válido"),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
});

export default function Auth() {
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    if (searchParams.get("type") === "recovery") {
      setIsRecovery(true);
    }
  }, [searchParams]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [submitting, setSubmitting] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (session && !isRecovery) return <Navigate to="/" replace />;

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setFieldErrors({ password: "A senha deve ter pelo menos 6 caracteres" });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      toast({
        title: "Senha atualizada",
        description: "Sua senha foi atualizada com sucesso. Você já pode acessar o sistema.",
      });
      setIsRecovery(false);
    } catch (error: any) {
      toast({
        title: "Erro",
        description: sanitizeErrorMessage(error.message),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setFieldErrors({ email: "Insira seu e-mail para recuperar a senha" });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth?type=recovery`,
      });

      if (error) throw error;

      toast({
        title: "E-mail enviado",
        description: "Enviamos um link de recuperação de senha para seu e-mail.",
      });
      setIsForgotPassword(false);
    } catch (error: any) {
      toast({
        title: "Erro",
        description: sanitizeErrorMessage(error.message),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRecovery) {
      return handleResetPassword(e);
    }

    if (isForgotPassword) {
      return handleForgotPassword(e);
    }

    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        errs[err.path[0] as string] = err.message;
      });
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      let result;
      if (isSignUp) {
        result = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: {
              full_name: parsed.data.email.split('@')[0],
            }
          }
        });
      } else {
        result = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
      }
      
      const { data, error } = result;
      
      if (error) {
        if (error.message.includes("Email not confirmed")) {
          throw new Error("Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.");
        } else if (error.message.includes("Invalid login credentials")) {
          throw new Error("E-mail ou senha incorretos.");
        } else if (error.message.includes("User already registered")) {
          throw new Error("Este e-mail já está cadastrado. Tente fazer login.");
        }
        throw error;
      }

      if (isSignUp) {
        toast({
          title: "Conta criada",
          description: "Sua conta foi criada com sucesso. Você já pode acessar o sistema.",
        });
        setIsSignUp(false);
      } else if (data?.session) {
        toast({
          title: "Sucesso",
          description: "Login realizado com sucesso. Redirecionando...",
        });
      }
    } catch (error: any) {
      toast({
        title: "Erro no login",
        description: sanitizeErrorMessage(error.message || "E-mail ou senha incorretos"),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-sm rounded-xl bg-card p-8 shadow-lg border">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img src={logoEscola} alt="Logo ERA Educação" className="h-24 w-auto object-contain" />
        </div>

        <h2 className="text-2xl font-bold text-center mb-1 text-primary">
          {isRecovery ? "Nova Senha" : isForgotPassword ? "Recuperar Senha" : isSignUp ? "Criar Conta" : "Acesso Restrito"}
        </h2>
        <p className="text-sm text-muted-foreground text-center mb-6">
          {isRecovery
            ? "Digite sua nova senha de acesso"
            : isForgotPassword 
              ? "Enviaremos um link de recuperação para seu e-mail"
              : isSignUp 
                ? "Preencha os dados para se cadastrar" 
                : "Entre com seu e-mail e senha autorizados"}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isRecovery && (
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu-email@dominio.com"
                required
                className="bg-card"
              />
              {fieldErrors.email && (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              )}
            </div>
          )}
          {!isForgotPassword && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-xs text-primary hover:underline"
                  >
                    Esqueceu a senha?
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                maxLength={128}
              />
              {fieldErrors.password && (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              )}
            </div>
          )}
          <Button type="submit" className="w-full py-6 text-lg font-semibold" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                {isRecovery ? "Salvar Nova Senha" : isForgotPassword ? "Enviar Link" : isSignUp ? "Cadastrar no Sistema" : "Entrar no Sistema"}
                <ArrowRight className="h-5 w-5 ml-2" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-4 text-center flex flex-col gap-2">
          {isRecovery ? (
            <button
              type="button"
              onClick={() => setIsRecovery(false)}
              className="text-sm text-primary hover:underline"
            >
              Voltar para o login
            </button>
          ) : isForgotPassword ? (
            <button
              type="button"
              onClick={() => setIsForgotPassword(false)}
              className="text-sm text-primary hover:underline"
            >
              Voltar para o login
            </button>
          ) : null}
        </div>

        <div className="mt-8 pt-6 border-t text-center text-xs text-muted-foreground">
          ERA Educação - Sistema Financeiro 2026
        </div>
      </div>
    </div>
  );
}
