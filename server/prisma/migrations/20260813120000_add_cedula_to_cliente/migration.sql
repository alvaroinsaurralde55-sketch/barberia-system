-- Migration: add_cedula_to_cliente
-- Agrega el campo "cedula" (Cédula de Identidad) al modelo Cliente.
--
-- Estrategia segura para datos existentes:
--   1. Se agrega la columna como NULLABLE temporalmente.
--   2. Se completa la cédula de los clientes existentes con un valor
--      provisional autogenerado por barbería (CI-NNNNNNNN), nunca colisiona
--      entre barberías porque incluye un contador por barbería.
--   3. Se hace la columna NOT NULL y se crea el índice único compuesto
--      (barberiaId, cedula).
--
-- Los valores provisionales son solo un placeholder: deben reemplazarse por
-- la cédula real de cada cliente desde la interfaz (Editar cliente). El
-- procedimiento queda documentado en README.md (sección "Campo cédula").

-- 1. Agregar columna nullable
ALTER TABLE "Cliente" ADD COLUMN "cedula" TEXT;

-- 2. Backfill: cédula provisional por barbería
-- (row_number() no puede usarse directo en un UPDATE; se calcula en un subquery)
DO $$
DECLARE
  b record;
BEGIN
  FOR b IN SELECT id FROM "Barberia" LOOP
    UPDATE "Cliente" c
    SET "cedula" = 'CI-' || lpad(t.rn::text, 8, '0')
    FROM (
      SELECT id, row_number() OVER (ORDER BY "createdAt", "id") AS rn
      FROM "Cliente"
      WHERE "barberiaId" = b.id AND "cedula" IS NULL
    ) t
    WHERE c.id = t.id;
  END LOOP;
END $$;

-- 3. Hacer NOT NULL
ALTER TABLE "Cliente" ALTER COLUMN "cedula" SET NOT NULL;

-- 4. Índice único compuesto (barberiaId, cedula)
CREATE UNIQUE INDEX "Cliente_barberiaId_cedula_key" ON "Cliente"("barberiaId", "cedula");
