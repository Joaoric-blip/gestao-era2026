import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  Student, GoalConfig, MonthlySnapshot, CLASS_GROUPS, TuitionConfig,
  getDefaultGoals, getDefaultTuitionConfig, getClassTuitionKey,
} from '@/lib/student-data';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface StudentContextType {
  students: Student[];
  goals: GoalConfig;
  tuitionConfig: TuitionConfig;
  monthsPaidByStudent: Record<string, number>;
  snapshots: MonthlySnapshot[];
  addStudent: (student: Omit<Student, 'id'>) => Promise<boolean>;
  updateStudent: (id: string, updates: Partial<Student>) => Promise<void>;
  inactivateStudent: (id: string, reason: string) => Promise<void>;
  reactivateStudent: (id: string) => Promise<void>;
  removeStudent: (id: string) => Promise<void>;
  setGoal: (entryId: string, value: number) => void;
  setTuition: (entryId: string, tuition: number, courseMonths: number) => void;
  setMonthsPaid: (studentId: string, months: number) => void;
  exportData: () => string;
  importData: (json: string) => Promise<boolean>;
  clearStudentData: () => Promise<boolean>;
}

const STORAGE_KEY = 'era-alunos-2026-v2';

interface LocalStore {
  goals: GoalConfig;
  tuitionConfig: TuitionConfig;
  monthsPaidByStudent: Record<string, number>;
  snapshots: MonthlySnapshot[];
}

type AlunoRow = {
  id: string;
  nome?: string | null;
  nome_aluno?: string | null;
  responsavel?: string | null;
  whatsapp?: string | null;
  guardian_name?: string | null;
  
  guardian_whatsapp?: string | null;
  guardian_address?: string | null;
  modalidade?: string | null;
  sub_group?: string | null;
  birth_date?: string | null;
  enrollment_date?: string | null;
  observations?: string | null;
  active?: boolean | null;
  inactivation_date?: string | null;
  inactivation_reason?: string | null;
  user_id?: string | null;
};

function loadLocalStore(): LocalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalStore;
  } catch { /* ignore */ }
  return { goals: getDefaultGoals(), tuitionConfig: getDefaultTuitionConfig(), monthsPaidByStudent: {}, snapshots: [] };
}

function saveLocalStore(store: LocalStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function mapRowToStudent(row: AlunoRow): Student {
  return {
    id: row.id,
    name: row.nome_aluno || row.nome || '',
    classGroupId: normalizeClassGroupId(row.modalidade),
    subGroup: row.sub_group || undefined,
    monthsPaid: 0,
    birthDate: row.birth_date || '',
    enrollmentDate: row.enrollment_date || '',
    observations: row.observations || '',
    active: row.active ?? true,
    inactivationDate: row.inactivation_date || undefined,
    inactivationReason: row.inactivation_reason || undefined,
    guardian: {
      name: row.responsavel || row.guardian_name || '',
      
      whatsapp: row.whatsapp || row.guardian_whatsapp || '',
      address: row.guardian_address || '',
    },
  };
}

function normalizeClassGroupId(value?: string | null): string {
  if (!value) return '';
  const exact = CLASS_GROUPS.find(c => c.id === value);
  if (exact) return exact.id;
  const byName = CLASS_GROUPS.find(c => c.name.toLowerCase() === value.toLowerCase());
  if (byName) return byName.id;
  return value;
}

function mapStudentToRow(student: Omit<Student, 'id'> | Student, userId?: string): Partial<AlunoRow> {
  return {
    id: 'id' in student ? student.id : undefined,
    nome_aluno: student.name,
    nome: student.name,
    responsavel: student.guardian.name,
    guardian_name: student.guardian.name,
    whatsapp: student.guardian.whatsapp,
    guardian_whatsapp: student.guardian.whatsapp,
    
    guardian_address: student.guardian.address,
    modalidade: student.classGroupId,
    sub_group: student.subGroup || null,
    birth_date: student.birthDate || null,
    enrollment_date: student.enrollmentDate || null,
    observations: student.observations || null,
    active: student.active,
    inactivation_date: student.inactivationDate || null,
    inactivation_reason: student.inactivationReason || null,
    user_id: userId,
  };
}

function buildUpdatePayload(updates: Partial<Student>): Partial<AlunoRow> {
  const payload: Partial<AlunoRow> = {};
  if (updates.name !== undefined) {
    payload.nome_aluno = updates.name;
    payload.nome = updates.name;
  }
  if (updates.classGroupId !== undefined) payload.modalidade = updates.classGroupId;
  if (updates.subGroup !== undefined) payload.sub_group = updates.subGroup || null;

  if (updates.birthDate !== undefined) payload.birth_date = updates.birthDate || null;
  if (updates.enrollmentDate !== undefined) payload.enrollment_date = updates.enrollmentDate || null;
  if (updates.observations !== undefined) payload.observations = updates.observations || null;
  if (updates.active !== undefined) payload.active = updates.active;
  if (updates.inactivationDate !== undefined) payload.inactivation_date = updates.inactivationDate || null;
  if (updates.inactivationReason !== undefined) payload.inactivation_reason = updates.inactivationReason || null;
  if (updates.guardian) {
    if (updates.guardian.name !== undefined) {
      payload.responsavel = updates.guardian.name;
      payload.guardian_name = updates.guardian.name;
    }
    if (updates.guardian.whatsapp !== undefined) {
      payload.whatsapp = updates.guardian.whatsapp;
      payload.guardian_whatsapp = updates.guardian.whatsapp;
    }
    
    if (updates.guardian.address !== undefined) payload.guardian_address = updates.guardian.address;
  }
  return payload;
}

const StudentContext = createContext<StudentContextType | null>(null);

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [goals, setGoalsState] = useState<GoalConfig>(() => loadLocalStore().goals);
  const [tuitionConfig, setTuitionConfigState] = useState<TuitionConfig>(() => loadLocalStore().tuitionConfig || getDefaultTuitionConfig());
  const [monthsPaidByStudent, setMonthsPaidByStudent] = useState<Record<string, number>>(() => loadLocalStore().monthsPaidByStudent || {});
  const [snapshots, setSnapshotsState] = useState<MonthlySnapshot[]>(() => loadLocalStore().snapshots);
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

  useEffect(() => { saveLocalStore({ goals, tuitionConfig, monthsPaidByStudent, snapshots }); }, [goals, tuitionConfig, monthsPaidByStudent, snapshots]);

  const fetchStudents = useCallback(async () => {
    const client = getClient();
    if (!client) return;
    const { data, error } = await client
      .from('alunos')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: true });

    if (error) {
      toast.error('Erro ao carregar alunos.');
      return;
    }
    setStudents((data || []).map(mapRowToStudent));
  }, [getClient, user?.id]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  useEffect(() => {
    const client = getClient();
    if (!client) return;
    const channel = client
      .channel('alunos-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alunos' }, () => {
        fetchStudents();
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [fetchStudents, getClient]);

  useEffect(() => {
    if (students.length === 0) return;
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setSnapshotsState(prev => {
      if (prev.find(s => s.month === monthKey)) return prev;
      const active = students.filter(s => s.active);
      const inactive = students.filter(s => !s.active);
      const byClass: Record<string, number> = {};
      active.forEach(s => {
        const key = s.subGroup ? `${s.classGroupId}-${s.subGroup}` : s.classGroupId;
        byClass[key] = (byClass[key] || 0) + 1;
      });
      return [...prev, { month: monthKey, totalActive: active.length, totalInactive: inactive.length, byClass }];
    });
  }, [students]);

  const addStudent = useCallback(async (student: Omit<Student, 'id'>): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;
    const exists = students.some(
      s => s.active && s.classGroupId === student.classGroupId &&
        (!student.subGroup || s.subGroup === student.subGroup) &&
        s.name.toLowerCase().trim() === student.name.toLowerCase().trim()
    );
    if (exists) {
      toast.error('Já existe um aluno com esse nome nesta turma!');
      return false;
    }

    const { error } = await client.from('alunos').insert(mapStudentToRow(student, user?.id));
    if (error) {
      toast.error('Erro ao adicionar aluno.');
      return false;
    }

    await fetchStudents();
    toast.success(`${student.name} matriculado(a) com sucesso!`);
    return true;
  }, [students, fetchStudents, getClient, user?.id]);

  const updateStudent = useCallback(async (id: string, updates: Partial<Student>) => {
    const client = getClient();
    if (!client) return;
    const payload = buildUpdatePayload(updates);
    const { error } = await client.from('alunos').update(payload).eq('id', id);
    if (error) {
      toast.error('Erro ao atualizar aluno.');
      return;
    }
    await fetchStudents();
  }, [fetchStudents, getClient]);

  const inactivateStudent = useCallback(async (id: string, reason: string) => {
    const client = getClient();
    if (!client) return;
    const { error } = await client
      .from('alunos')
      .update({ active: false, inactivation_date: new Date().toISOString().split('T')[0], inactivation_reason: reason })
      .eq('id', id);
    if (error) {
      toast.error('Erro ao inativar aluno.');
      return;
    }
    await fetchStudents();
    toast.info('Aluno inativado.');
  }, [fetchStudents, getClient]);

  const reactivateStudent = useCallback(async (id: string) => {
    const client = getClient();
    if (!client) return;
    const { error } = await client
      .from('alunos')
      .update({ active: true, inactivation_date: null, inactivation_reason: null })
      .eq('id', id);
    if (error) {
      toast.error('Erro ao reativar aluno.');
      return;
    }
    await fetchStudents();
    toast.success('Aluno reativado!');
  }, [fetchStudents, getClient]);

  const removeStudent = useCallback(async (id: string) => {
    const client = getClient();
    if (!client) return;
    const { error } = await client.from('alunos').delete().eq('id', id);
    if (error) {
      toast.error('Erro ao excluir aluno.');
      return;
    }
    await fetchStudents();
  }, [fetchStudents, getClient]);

  const setGoal = useCallback((entryId: string, value: number) => {
    setGoalsState(prev => ({ ...prev, [entryId]: value }));
  }, []);

  const setTuition = useCallback((entryId: string, tuition: number, courseMonths: number) => {
    setTuitionConfigState(prev => ({
      ...prev,
      [entryId]: {
        tuition: Math.max(0, Math.round(tuition * 100) / 100),
        courseMonths: Math.max(1, Math.min(60, Math.round(courseMonths) || 12)),
      },
    }));
  }, []);

  const setMonthsPaid = useCallback((studentId: string, months: number) => {
    setMonthsPaidByStudent(prev => ({
      ...prev,
      [studentId]: Math.max(0, Math.min(12, Math.round(months) || 0)),
    }));
  }, []);

  const exportData = useCallback((): string => {
    return JSON.stringify({ students, goals, tuitionConfig, monthsPaidByStudent, snapshots }, null, 2);
  }, [students, goals, tuitionConfig, monthsPaidByStudent, snapshots]);

  const clearStudentData = useCallback(async (): Promise<boolean> => {
    const client = getClient();
    if (!client) return false;
    const { error } = await client.from('alunos').delete().eq('user_id', user?.id);
    if (error) {
      toast.error('Erro ao apagar alunos.');
      return false;
    }
    setStudents([]);
    setSnapshotsState([]);
    return true;
  }, [getClient]);

  const importData = useCallback(async (json: string): Promise<boolean> => {
    try {
      const client = getClient();
      if (!client) return false;
      const parsed = JSON.parse(json);
      const data = Array.isArray(parsed) ? { students: parsed } : parsed;
      const studentsToRestore = Array.isArray(data?.students) ? data.students : [];
      if (studentsToRestore.length === 0) throw new Error('O arquivo de backup não contém alunos válidos.');

      const normalizedStudents = studentsToRestore
        .filter((s): s is Student => Boolean(s && s.name && s.classGroupId && s.guardian))
        .filter((s, index, arr) => index === arr.findIndex(other => (
          (other.id && s.id && other.id === s.id) ||
          `${other.name.trim().toLowerCase()}-${other.classGroupId}-${other.subGroup || ''}` ===
          `${s.name.trim().toLowerCase()}-${s.classGroupId}-${s.subGroup || ''}`
        )));

      if (normalizedStudents.length === 0) throw new Error('Nenhum aluno válido foi encontrado no backup.');

      const { error: deleteError } = await client.from('alunos').delete().not('id', 'is', null);
      if (deleteError) throw deleteError;

      const rows = normalizedStudents.map(s => mapStudentToRow(s, user?.id));
      const { error: insertError } = await client.from('alunos').insert(rows);
      if (insertError) throw insertError;

       if (data.goals) setGoalsState(data.goals);
       if (data.tuitionConfig) setTuitionConfigState(data.tuitionConfig);
       if (data.monthsPaidByStudent) setMonthsPaidByStudent(data.monthsPaidByStudent);
       if (Array.isArray(data.snapshots)) setSnapshotsState(data.snapshots);
      await fetchStudents();
      toast.success(`Restauração concluída: ${normalizedStudents.length} alunos carregados.`);
      return true;
     } catch (error) {
       const message = error instanceof Error ? error.message : 'Erro ao importar dados. Verifique o formato do arquivo.';
       toast.error(message);
      return false;
    }
  }, [fetchStudents, getClient]);

  return (
    <StudentContext.Provider value={{
       students, goals, tuitionConfig, monthsPaidByStudent, snapshots,
       addStudent, updateStudent, inactivateStudent, reactivateStudent, removeStudent,
       setGoal, setTuition, setMonthsPaid, exportData, importData, clearStudentData,
    }}>
      {children}
    </StudentContext.Provider>
  );
}

export function useStudents() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudents must be inside StudentProvider');
  return ctx;
}
