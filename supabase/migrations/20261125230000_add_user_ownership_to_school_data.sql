ALTER TABLE public.alunos ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.funcionarios ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

UPDATE public.alunos
SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1)
WHERE user_id IS NULL;

UPDATE public.funcionarios
SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1)
WHERE user_id IS NULL;

DROP POLICY IF EXISTS "Anyone can read alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can insert alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can update alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can delete alunos" ON public.alunos;
DROP POLICY IF EXISTS "Authenticated users can insert alunos" ON public.alunos;
DROP POLICY IF EXISTS "Authenticated users can update alunos" ON public.alunos;
DROP POLICY IF EXISTS "Authenticated users can delete alunos" ON public.alunos;

CREATE POLICY "Users can read own alunos" ON public.alunos FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own alunos" ON public.alunos FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own alunos" ON public.alunos FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own alunos" ON public.alunos FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Anyone can read funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can insert funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can update funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can delete funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Authenticated users can insert funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Authenticated users can update funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Authenticated users can delete funcionarios" ON public.funcionarios;

CREATE POLICY "Users can read own funcionarios" ON public.funcionarios FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own funcionarios" ON public.funcionarios FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own funcionarios" ON public.funcionarios FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own funcionarios" ON public.funcionarios FOR DELETE TO authenticated USING (user_id = auth.uid());
