CREATE TABLE public.alunos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT,
  nome_aluno TEXT,
  responsavel TEXT,
  whatsapp TEXT,
  guardian_name TEXT,
  guardian_cpf TEXT,
  guardian_whatsapp TEXT,
  guardian_address TEXT,
  modalidade TEXT,
  sub_group TEXT,
  birth_date TEXT,
  enrollment_date TEXT,
  observations TEXT,
  active BOOLEAN DEFAULT true,
  inactivation_date TEXT,
  inactivation_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read alunos" ON public.alunos FOR SELECT USING (true);
CREATE POLICY "Anyone can insert alunos" ON public.alunos FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update alunos" ON public.alunos FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete alunos" ON public.alunos FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.alunos;