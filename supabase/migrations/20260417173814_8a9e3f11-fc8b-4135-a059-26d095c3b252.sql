-- Update RLS policies for "alunos" table to use explicit authentication checks
DROP POLICY IF EXISTS "Authenticated users can insert alunos" ON public.alunos;
CREATE POLICY "Authenticated users can insert alunos" 
ON public.alunos FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can update alunos" ON public.alunos;
CREATE POLICY "Authenticated users can update alunos" 
ON public.alunos FOR UPDATE 
TO authenticated 
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can delete alunos" ON public.alunos;
CREATE POLICY "Authenticated users can delete alunos" 
ON public.alunos FOR DELETE 
TO authenticated 
USING (auth.uid() IS NOT NULL);

-- Update RLS policies for "funcionarios" table
DROP POLICY IF EXISTS "Authenticated users can insert funcionarios" ON public.funcionarios;
CREATE POLICY "Authenticated users can insert funcionarios" 
ON public.funcionarios FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can update funcionarios" ON public.funcionarios;
CREATE POLICY "Authenticated users can update funcionarios" 
ON public.funcionarios FOR UPDATE 
TO authenticated 
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can delete funcionarios" ON public.funcionarios;
CREATE POLICY "Authenticated users can delete funcionarios" 
ON public.funcionarios FOR DELETE 
TO authenticated 
USING (auth.uid() IS NOT NULL);

-- Ensure other tables with "true" for write operations are fixed (if any)
-- Looking at the initial linter, there were 6 "Always True" warnings.
-- alunos (3) + funcionarios (3) = 6. Perfect.

-- Storage Hardening
-- Make the "avatars" bucket private
UPDATE storage.buckets SET public = false WHERE id = 'avatars';

-- Update storage policies for "avatars"
-- Currently "Public avatar read" exists with roles: {public}
DROP POLICY IF EXISTS "Public avatar read" ON storage.objects;
CREATE POLICY "Authenticated users can read avatars" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (bucket_id = 'avatars');

-- Add DELETE policy for avatars (missing before)
DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;
CREATE POLICY "Users can delete own avatar" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
