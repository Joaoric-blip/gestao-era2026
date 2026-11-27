import React from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { useLocation } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/useTheme';
import { useFinancial } from '@/hooks/useFinancial';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { ExportImportButtons } from './ExportImportButtons';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/fluxo-caixa': 'Fluxo de Caixa Mensal',
  '/cantina': 'Controle da Cantina',
  '/analise-salarial': 'Análise Salarial',
  '/reservas': 'Resumo de Reservas',
  '/alunos': 'Lista de Alunos',
  '/historico': 'Histórico de Alunos',
  '/relatorios': 'Relatório Individual',
  '/configuracoes': 'Configurações do Sistema',
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'ERA Educação';
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const { isDark, toggle } = useTheme();
  const { year, setYear } = useFinancial();
  const availableYears = Array.from({ length: 11 }, (_, index) => new Date().getFullYear() - 5 + index);
  

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-h-screen">
          <header className="h-14 flex items-center justify-between border-b px-4 bg-card">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <div className="flex items-center gap-4">
                <h1 className="text-lg font-bold text-foreground">{title}</h1>
                {location.pathname === '/' && (
                  <Select value={String(year)} onValueChange={value => setYear(Number(value))}>
                    <SelectTrigger className="h-8 w-[96px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableYears.map(optionYear => (
                        <SelectItem key={optionYear} value={String(optionYear)}>{optionYear}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {location.pathname === '/' && <div className="hidden lg:block"><ExportImportButtons /></div>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground hidden sm:block capitalize">{today}</span>
              <Button variant="ghost" size="icon" onClick={toggle} className="h-8 w-8">
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto animate-fade-in">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}