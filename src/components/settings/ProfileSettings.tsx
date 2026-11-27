import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Camera, Building2 } from "lucide-react";
import { sanitizeErrorMessage } from "@/lib/sanitize";
import { useQueryClient } from "@tanstack/react-query";
import { Separator } from "@/components/ui/separator";

export function ProfileSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [schoolLogoUrl, setSchoolLogoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    // Default to user email from auth
    setEmail(user.email || "");

    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setCompany(data.company || "");
          setAvatarUrl(data.avatar_url || "");
          setSchoolLogoUrl(data.school_logo_url || "");
          // If email is stored in profile, use it as it's our immediate source of truth
          if (data.email) {
            setEmail(data.email);
          }
        }
      } catch (error: any) {
        console.error("Error fetching profile:", error);
      }
    };

    fetchProfile();
  }, [user]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'logo') => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "Tipo de arquivo inválido", description: "Por favor, envie uma imagem JPEG, PNG, GIF ou WebP.", variant: "destructive" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Arquivo muito grande", description: "O arquivo deve ter menos de 2 MB.", variant: "destructive" });
      return;
    }

    try {
      if (type === 'avatar') setUploadingAvatar(true);
      else setUploadingLogo(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${type}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage.from("avatars").upload(fileName, file, { 
        upsert: true,
        cacheControl: '0'
      });
      
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(fileName);
      
      const urlWithTimestamp = `${publicUrl}?v=${Date.now()}`;
      
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({ 
          user_id: user.id,
          company,
          email, // Keep email in sync
          avatar_url: type === 'avatar' ? urlWithTimestamp : avatarUrl,
          school_logo_url: type === 'logo' ? urlWithTimestamp : schoolLogoUrl,
        }, { onConflict: 'user_id' });
      
      if (updateError) throw updateError;

      if (type === 'avatar') {
        setAvatarUrl(urlWithTimestamp);
      } else {
        setSchoolLogoUrl(urlWithTimestamp);
      }
      
      queryClient.setQueryData(["profile-sidebar", user.id], (oldData: any) => {
        return {
          ...oldData,
          school_logo_url: type === 'logo' ? urlWithTimestamp : (oldData?.school_logo_url || schoolLogoUrl),
          company: company || oldData?.company,
        };
      });
      
      queryClient.invalidateQueries({ queryKey: ["profile-sidebar", user.id] });
      toast({ title: type === 'avatar' ? "Avatar atualizado" : "Logo da escola atualizado" });
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({ 
        title: "Erro no upload", 
        description: sanitizeErrorMessage(error.message), 
        variant: "destructive" 
      });
    } finally {
      if (type === 'avatar') setUploadingAvatar(false);
      else setUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    try {
      // 1. Update Profile (Database table) - Includes immediate email update
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ 
          user_id: user.id,
          company,
          email, // Save email to profiles table for immediate persistence
          avatar_url: avatarUrl,
          school_logo_url: schoolLogoUrl
        }, { onConflict: 'user_id' });

      if (profileError) throw profileError;

      // 2. Update Auth Email (if changed)
      // We do this secondary to profile update so UI feels immediate
      if (email !== user.email) {
        const { error: authError } = await supabase.auth.updateUser({ email });
        if (authError) {
          // If auth update fails (e.g. invalid email format or already in use), 
          // we might want to warn the user, but the profile update already happened
          console.error("Auth update error:", authError);
          if (authError.message.includes("already registered")) {
            throw new Error("Este e-mail já está em uso por outra conta.");
          }
          throw authError;
        }
        toast({ 
          title: "Confirmação de e-mail enviada", 
          description: "Um link de confirmação foi enviado para o seu novo endereço de e-mail. Por favor, confirme para atualizar seu acesso." 
        });
      }

      toast({ title: "Perfil atualizado com sucesso" });
      
      queryClient.setQueryData(["profile-sidebar", user.id], (oldData: any) => {
        return {
          ...oldData,
          school_logo_url: schoolLogoUrl,
          company: company,
        };
      });
      
      queryClient.invalidateQueries({ queryKey: ["profile-sidebar", user.id] });
    } catch (error: any) {
      toast({ 
        title: "Erro ao salvar", 
        description: sanitizeErrorMessage(error.message), 
        variant: "destructive" 
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col items-center gap-4 p-4 border rounded-lg bg-muted/30">
          <Label className="text-sm font-medium">Logo da Escola / Empresa</Label>
          <label className="group cursor-pointer w-full flex flex-col items-center gap-4">
            <div className="relative border-2 border-dashed border-muted-foreground/20 rounded-lg h-24 w-full flex items-center justify-center overflow-hidden group-hover:border-primary/50 transition-colors">
              {schoolLogoUrl ? (
                <img key={schoolLogoUrl} src={schoolLogoUrl} alt="Logo" className="max-h-full object-contain" />
              ) : (
                <Building2 className="h-10 w-10 text-muted-foreground/30" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                {uploadingLogo ? <Loader2 className="h-6 w-6 animate-spin text-white" /> : <Camera className="h-6 w-6 text-white" />}
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center">Clique para trocar o logo da escola</p>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'logo')} disabled={uploadingLogo} />
          </label>
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Empresa / Instituição</Label>
          <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nome da sua escola ou empresa" maxLength={100} />
        </div>
        
        <div className="space-y-2">
          <Label>E-mail</Label>
          <Input 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            type="email"
            placeholder="seuemail@exemplo.com"
          />
          <p className="text-xs text-muted-foreground">
            Ao alterar o e-mail, você precisará confirmá-lo através de um link enviado para o novo endereço.
          </p>
        </div>

        <div className="pt-4">
          <Button className="w-full sm:w-auto" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Salvar Alterações
          </Button>
        </div>
      </div>
    </div>
  );
}