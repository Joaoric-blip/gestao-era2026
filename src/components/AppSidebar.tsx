import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import logoBranco from '@/assets/logo-branco.png';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  LayoutDashboard,
  DollarSign,
  UtensilsCrossed,
  Users,
  PiggyBank,
  GraduationCap,
  History,
  Settings,
  LogOut,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  useSidebar,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

const financialItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Fluxo de Caixa', url: '/fluxo-caixa', icon: DollarSign },
  { title: 'Cantina', url: '/cantina', icon: UtensilsCrossed },
  { title: 'Análise Salarial', url: '/analise-salarial', icon: Users },
  { title: 'Reservas', url: '/reservas', icon: PiggyBank },
];

const studentItems = [
  { title: 'Lista de Alunos', url: '/alunos', icon: GraduationCap },
  { title: 'Histórico', url: '/historico', icon: History },
];

const systemItems = [
  { title: 'Configurações', url: '/configuracoes', icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const location = useLocation();
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['profile-sidebar', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('school_logo_url, company')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('profile_changes_sidebar')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['profile-sidebar', user.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const schoolLogo = profile?.school_logo_url;
  const companyName = profile?.company;


  const renderItems = (items: typeof financialItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton
          asChild
          isActive={location.pathname === item.url}
        >
          <NavLink
            to={item.url}
            end
            className="hover:bg-sidebar-accent/50"
            activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
          >
            <item.icon className="mr-2 h-4 w-4" />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4 pb-2">
        <div className="flex justify-center">
          <img
            key={schoolLogo || 'default-logo'}
            src={schoolLogo || logoBranco}
            alt="Logo"
            className={collapsed ? "h-8 w-auto" : "h-12 w-auto"}
          />
        </div>
      </SidebarHeader>
      <SidebarContent>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">Financeiro</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(financialItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && <Separator className="mx-4 my-1 bg-sidebar-border" />}

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">Alunos</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(studentItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && <Separator className="mx-4 my-1 bg-sidebar-border" />}

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">Sistema</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItems(systemItems)}
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={signOut}
                  className="hover:bg-sidebar-accent/50 text-destructive hover:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {!collapsed && <span>Sair</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}