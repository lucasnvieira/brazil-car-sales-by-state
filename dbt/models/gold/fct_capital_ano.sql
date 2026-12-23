-- Weight of each capital in its state: cars against people. One row per year, up to the latest month known for that year.
-- Brasília is left out: the Federal District has no other city.
WITH capitais AS (
    SELECT a.ate_mes, l.local_id, l.uf, a.total, l.populacao_2022
    FROM {{ ref('stg_acumulados') }} a
    JOIN {{ ref('dim_local') }} l ON l.local_id = a.local_id AND l.capital AND l.uf <> 'DF'
    QUALIFY a.ate_mes = max(a.ate_mes) OVER (PARTITION BY year(a.ate_mes))
)
SELECT
    year(c.ate_mes)::INTEGER AS ano,
    c.ate_mes,
    c.local_id,
    c.total AS autos_capital,
    e.total AS autos_estado,
    (c.total / e.total)::DECIMAL(9, 6) AS fatia_autos,
    (c.populacao_2022 / u.populacao_2022)::DECIMAL(9, 6) AS fatia_populacao
FROM capitais c
JOIN {{ ref('dim_local') }} u ON u.local_id = c.uf
LEFT JOIN {{ ref('stg_acumulados') }} e ON e.local_id = c.uf AND e.ate_mes = c.ate_mes
