CREATE TABLE public.funcionarios (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT,
  salario_max NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read funcionarios" ON public.funcionarios FOR SELECT USING (true);
CREATE POLICY "Anyone can insert funcionarios" ON public.funcionarios FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update funcionarios" ON public.funcionarios FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete funcionarios" ON public.funcionarios FOR DELETE USING (true);