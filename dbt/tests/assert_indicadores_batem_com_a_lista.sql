-- The indicators of a place, recalculated from its list by another path, give the same numbers.
WITH lista AS (
    SELECT f.mes, f.local_id, f.posicao, f.emplacamentos, m.chinesa,
           lag(f.posicao) OVER (PARTITION BY f.local_id, f.modelo ORDER BY f.mes) - f.posicao AS subiu
    FROM {{ ref('fct_modelo_mes') }} f JOIN {{ ref('dim_modelo') }} m USING (modelo)
),
conta AS (
    SELECT mes, local_id, sum(emplacamentos) AS soma, max(emplacamentos) / sum(emplacamentos) AS lider,
           coalesce(sum(emplacamentos) FILTER (WHERE chinesa), 0) / sum(emplacamentos) AS chinesas,
           nullif(greatest(max(subiu), 0), 0) AS alta
    FROM lista GROUP BY ALL
)
SELECT c.*, i.soma_lista, i.fatia_lider, i.fatia_chinesas, i.maior_alta, i.variacao_ano
FROM conta c
JOIN {{ ref('fct_local_mes') }} i USING (mes, local_id)
LEFT JOIN conta a ON a.local_id = c.local_id AND a.mes = (c.mes - INTERVAL 1 YEAR)::DATE
WHERE c.soma IS DISTINCT FROM i.soma_lista
   OR abs(c.lider - i.fatia_lider) > 0.00001
   OR abs(c.chinesas - i.fatia_chinesas) > 0.00001
   OR c.alta IS DISTINCT FROM i.maior_alta
   OR (c.alta IS NULL) <> (i.modelo_maior_alta IS NULL)
   OR (a.soma / a.soma IS NULL) <> (i.variacao_ano IS NULL)
   OR abs(c.soma / a.soma - 1 - i.variacao_ano) > 0.00001
