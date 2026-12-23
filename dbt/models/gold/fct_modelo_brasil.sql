-- Sum of a model over the 27 states: a floor whenever some state left it out of the list.
SELECT
    f.mes,
    f.modelo,
    sum(f.emplacamentos)::INTEGER AS piso_estados,
    count(f.emplacamentos)::INTEGER AS estados_no_top20,
    count(f.emplacamentos) = 27 AS soma_completa,
    any_value(b.emplacamentos)::INTEGER AS total_nacional
FROM {{ ref('fct_modelo_mes') }} f
JOIN {{ ref('dim_local') }} l ON l.local_id = f.local_id AND l.nivel = 'estado'
LEFT JOIN {{ ref('ranking') }} b ON b.local_id = 'BR' AND b.mes = f.mes AND b.modelo = f.modelo
GROUP BY f.mes, f.modelo
HAVING count(f.emplacamentos) > 0
