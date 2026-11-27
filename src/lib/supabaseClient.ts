// Re-export the standard Supabase client for backward compatibility.
// Uses the auto-generated client from integrations but returns an untyped
// wrapper so hooks that reference tables not yet in the generated types
// (e.g. alunos, funcionarios) can call .from() without TS errors.
import { supabase as typedClient } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';

export const isSupabaseConfigured = true;

// Cast to a generic SupabaseClient so .from('any_table') compiles.
export const supabase: SupabaseClient = typedClient as unknown as SupabaseClient;
