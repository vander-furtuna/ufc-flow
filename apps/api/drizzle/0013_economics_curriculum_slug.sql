-- A EC 2025.1 de Ciências Econômicas morava em /2005-1, com o ano errado
-- (D59). O endereço antigo continua valendo: o web redireciona (D109).
UPDATE "curricula"
SET "slug" = '2025-1'
FROM "courses"
WHERE "curricula"."course_id" = "courses"."id"
  AND "courses"."slug" = 'ciencias-economicas'
  AND "curricula"."code" = '2025.1'
  AND "curricula"."slug" = '2005-1'
  AND NOT EXISTS (
    SELECT 1 FROM "curricula" AS "other"
    WHERE "other"."course_id" = "courses"."id" AND "other"."slug" = '2025-1'
  );
