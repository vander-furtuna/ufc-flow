-- A EC nova de Psicologia tem código 2026.1 no SIGAA; 2025.1 é o período em
-- que ela entrou em vigor (D35). O endereço antigo redireciona no web (D112).
UPDATE "curricula"
SET "code" = '2026.1', "slug" = '2026-1'
FROM "courses"
WHERE "curricula"."course_id" = "courses"."id"
  AND "courses"."slug" = 'psicologia-ufc-sobral'
  AND "curricula"."code" = '2025.1'
  AND "curricula"."slug" = '2025-1'
  AND NOT EXISTS (
    SELECT 1 FROM "curricula" AS "other"
    WHERE "other"."course_id" = "courses"."id"
      AND ("other"."code" = '2026.1' OR "other"."slug" = '2026-1')
  );
