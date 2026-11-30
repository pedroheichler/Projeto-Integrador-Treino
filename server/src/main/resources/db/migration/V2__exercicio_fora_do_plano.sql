-- Tirar um exercício do plano não apaga mais a linha: exercise_progress e
-- set_logs apontam para ela (ON DELETE CASCADE), e apagar levava junto a
-- sequência, os recordes e a evolução de carga de todos os membros do squad.
-- A interface passa a gravar a data em deleted_at e a listar só o que está NULL.
ALTER TABLE exercises ADD COLUMN deleted_at TIMESTAMPTZ;
