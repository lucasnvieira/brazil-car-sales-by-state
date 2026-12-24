-- The indicators of a place, recalculated from its list by another path, give the same numbers.
WITH lista AS (
    SELECT f.mes, f.local_id, f.emplacamentos, m.chinesa, f.emplacamentos = max(f.emplacamentos) OVER (PARTITION BY f.mes, f.local_id) AS no_topo
    FROM {{ ref('fct_modelo_mes') }} f JOIN {{ ref('dim_modelo') }} m USING (modelo)
),
conta AS (
    SELECT mes, local_id, sum(emplacamentos) AS soma, max(emplacamentos) / sum(emplacamentos) AS lider,
           coalesce(sum(emplacamentos) FILTER (WHERE chinesa), 0) / sum(emplacamentos) AS chinesas,
           count(*) FILTER (WHERE no_topo) > 1 AS empate
    FROM lista GROUP BY ALL
)
SELECT c.*, i.soma_lista, i.fatia_lider, i.fatia_chinesas, i.lider_empatado, i.variacao_ano
FROM conta c
JOIN {{ ref('fct_local_mes') }} i USING (mes, local_id)
LEFT JOIN conta a ON a.local_id = c.local_id AND a.mes = (c.mes - INTERVAL 1 YEAR)::DATE
WHERE c.soma IS DISTINCT FROM i.soma_lista
   OR abs(c.lider - i.fatia_lider) > 0.00001
   OR abs(c.chinesas - i.fatia_chinesas) > 0.00001
   OR c.empate IS DISTINCT FROM i.lider_empatado
   OR (a.soma / a.soma IS NULL) <> (i.variacao_ano IS NULL)
   OR abs(c.soma / a.soma - 1 - i.variacao_ano) > 0.00001
