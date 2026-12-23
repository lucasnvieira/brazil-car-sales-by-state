-- A city never has more cars of a model than its state; if the state does not list it, not more than the ceiling.
SELECT c.mes, c.local_id, c.modelo, c.emplacamentos, e.emplacamentos AS no_estado, k.ultimo_valor AS teto_estado
FROM {{ ref('ranking') }} c
JOIN {{ ref('dim_local') }} d ON d.local_id = c.local_id AND d.nivel = 'cidade'
JOIN {{ ref('consultas') }} k ON k.local_id = d.uf AND k.mes = c.mes
LEFT JOIN {{ ref('ranking') }} e ON e.local_id = d.uf AND e.mes = c.mes AND e.modelo = c.modelo
WHERE c.emplacamentos > coalesce(e.emplacamentos, k.ultimo_valor)
