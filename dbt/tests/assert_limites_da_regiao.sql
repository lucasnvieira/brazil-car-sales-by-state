-- The national number lies between the floors and the ceilings of the five regions.
SELECT m.mes, m.modelo, sum(m.minimo) AS minimo, sum(m.maximo) AS maximo, any_value(b.emplacamentos) AS no_pais
FROM {{ ref('regiao_modelo') }} m
LEFT JOIN {{ ref('ranking') }} b ON b.local_id = 'BR' AND b.mes = m.mes AND b.modelo = m.modelo
GROUP BY m.mes, m.modelo
HAVING bool_or(m.minimo > m.maximo) OR sum(m.minimo) > any_value(b.emplacamentos) OR sum(m.maximo) < any_value(b.emplacamentos)
