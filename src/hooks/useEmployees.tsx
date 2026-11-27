import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { EMPLOYEES } from '@/lib/financial-data';
import { toast } from 'sonner';

export type Employee = {
  id: string;
  name: string;
  salaryMax: number;
};

type EmployeeRow = {
  id: string;
  nome: string | null;
  salario_max: number | string | null;
};

const FALLBACK_EMPLOYEES: Employee[] = EMPLOYEES.map(employee => ({
  id: employee.key,
  name: employee.name,
  salaryMax: employee.salarioMax,
}));

function mapRowToEmployee(row: EmployeeRow): Employee {
  return {
    id: row.id,
    name: row.nome || '',
    salaryMax: Number(row.salario_max ?? 0),
  };
}

export function useEmployees() {
  const [employees, setEmployees] = useState<Employee[]>(FALLBACK_EMPLOYEES);
  const { user } = useAuth();
  const warnedMissingSupabase = useRef(false);

  const ensureSupabase = useCallback(() => {
    if (isSupabaseConfigured && supabase) return true;
    if (!warnedMissingSupabase.current) {
      warnedMissingSupabase.current = true;
      toast.error('Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.');
    }
    return false;
  }, []);

  const getClient = useCallback(() => {
    if (!ensureSupabase()) return null;
    return supabase as NonNullable<typeof supabase>;
  }, [ensureSupabase]);

  const fetchEmployees = useCallback(async () => {
    const client = getClient();
    if (!client) return;
    const { data, error } = await client
      .from('funcionarios')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: true });

    if (error) {
      toast.error('Erro ao carregar funcionários.');
      return;
    }

    setEmployees((data || []).map(mapRowToEmployee));
  }, [getClient, user?.id]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const addEmployee = useCallback(async (name: string): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;
    const normalized = name.trim();
    if (!normalized) {
      toast.error('Informe o nome do funcionário.');
      return false;
    }

    const exists = employees.some(emp => emp.name.trim().toLowerCase() === normalized.toLowerCase());
    if (exists) {
      toast.error('Já existe um funcionário com esse nome.');
      return false;
    }

    const { error } = await client.from('funcionarios').insert({ nome: normalized, user_id: user?.id });
    if (error) {
      toast.error('Erro ao adicionar funcionário.');
      return false;
    }

    await fetchEmployees();
    toast.success('Funcionário adicionado.');
    return true;
  }, [employees, fetchEmployees, getClient, user?.id]);

  const updateEmployee = useCallback(async (id: string, name: string): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;
    const normalized = name.trim();
    if (!normalized) {
      toast.error('Informe o nome do funcionário.');
      return false;
    }

    const exists = employees.some(emp => emp.id !== id && emp.name.trim().toLowerCase() === normalized.toLowerCase());
    if (exists) {
      toast.error('Já existe um funcionário com esse nome.');
      return false;
    }

    const { error } = await client
      .from('funcionarios')
      .update({ nome: normalized, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      toast.error('Erro ao atualizar funcionário.');
      return false;
    }

    await fetchEmployees();
    toast.success('Funcionário atualizado.');
    return true;
  }, [employees, fetchEmployees, getClient]);

  const deleteEmployee = useCallback(async (id: string): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;

    const { error } = await client
      .from('funcionarios')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Erro ao excluir funcionário.');
      return false;
    }

    await fetchEmployees();
    toast.success('Funcionário excluído.');
    return true;
  }, [fetchEmployees, getClient]);

  const clearEmployees = useCallback(async (): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;
    const { error } = await client.from('funcionarios').delete().not('id', 'is', null);
    if (error) {
      toast.error('Erro ao apagar funcionários.');
      return false;
    }
    setEmployees([]);
    return true;
  }, [getClient]);

  return { employees, addEmployee, updateEmployee, deleteEmployee, clearEmployees, refreshEmployees: fetchEmployees };
}
