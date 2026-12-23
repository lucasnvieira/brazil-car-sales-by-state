-- A new model must be added to modelos.csv before the month is accepted.
SELECT DISTINCT modelo FROM {{ ref('ranking') }} WHERE montadora IS NULL
