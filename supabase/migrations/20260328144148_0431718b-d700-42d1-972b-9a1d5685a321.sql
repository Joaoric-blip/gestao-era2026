-- Drop existing PUBLIC policies on alunos
DROP POLICY IF EXISTS "Anyone can read alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can insert alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can update alunos" ON public.alunos;
DROP POLICY IF EXISTS "Anyone can delete alunos" ON public.alunos;

-- Create authenticated-only policies on alunos
CREATE POLICY "Authenticated users can read alunos" ON public.alunos
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert alunos" ON public.alunos
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update alunos" ON public.alunos
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete alunos" ON public.alunos
FOR DELETE TO authenticated USING (true);

-- Drop existing PUBLIC policies on funcionarios
DROP POLICY IF EXISTS "Anyone can read funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can insert funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can update funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anyone can delete funcionarios" ON public.funcionarios;

-- Create authenticated-only policies on funcionarios
CREATE POLICY "Authenticated users can read funcionarios" ON public.funcionarios
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert funcionarios" ON public.funcionarios
FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update funcionarios" ON public.funcionarios
FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete funcionarios" ON public.funcionarios
FOR DELETE TO authenticated USING (true);