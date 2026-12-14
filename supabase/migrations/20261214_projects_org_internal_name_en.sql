-- Projetos profissionais (ex.: JCE), projetos internos e nome em inglês
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS name_en text,
  ADD COLUMN IF NOT EXISTS org text,
  ADD COLUMN IF NOT EXISTS internal boolean NOT NULL DEFAULT false;
