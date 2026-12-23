SELECT
    c.mes,
    c.local_id,
    c.situacao AS situacao_lista,
    r.modelo AS lider,
    r.montadora AS montadora_lider,
    r.emplacamentos AS emplacamentos_lider,
    c.soma_lista,
    t.total AS total_oficial,
    (c.soma_lista / t.total)::DECIMAL(9, 6) AS cobertura_top20
FROM {{ ref('consultas') }} c
LEFT JOIN {{ ref('ranking') }} r ON r.mes = c.mes AND r.local_id = c.local_id AND r.posicao = 1
LEFT JOIN {{ ref('stg_totais') }} t ON t.mes = c.mes AND t.local_id = c.local_id
