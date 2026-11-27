import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileSettings } from "@/components/settings/ProfileSettings";
import { SystemSettings } from "@/components/settings/SystemSettings";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { User, Settings as SettingsIcon, Bell, Shield } from "lucide-react";

export default function Settings() {
  return (
    <div className="space-y-6 animate-fade-in">

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-background border h-auto p-1 gap-1">
          <TabsTrigger value="profile" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <User className="h-4 w-4 mr-2" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="system" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <SettingsIcon className="h-4 w-4 mr-2" />
            Sistema
          </TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Bell className="h-4 w-4 mr-2" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Shield className="h-4 w-4 mr-2" />
            Segurança
          </TabsTrigger>
        </TabsList>

        <div className="bg-card border rounded-lg p-6 shadow-sm">
          <TabsContent value="profile" className="mt-0">
            <ProfileSettings />
          </TabsContent>
          <TabsContent value="system" className="mt-0">
            <SystemSettings />
          </TabsContent>
          <TabsContent value="notifications" className="mt-0">
            <div className="text-center py-12">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
              <p className="text-muted-foreground">Configurações de notificações em breve.</p>
            </div>
          </TabsContent>
          <TabsContent value="security" className="mt-0 focus-visible:outline-none">
            <SecuritySettings />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
