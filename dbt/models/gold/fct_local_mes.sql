-- One row per month and place: who leads, how much the list adds up to, and the indicators shown on the dashboard's cards.
-- Each indicator is calculated only here; the dashboard, the documentation and the CSV for agents read these columns.
WITH chinesas AS (
    SELECT mes, local_id, sum(emplacamentos) AS soma FROM {{ ref('ranking') }} WHERE chinesa GROUP BY ALL
),
-- Places gained since the month before, among the models that are in both lists. On a tie, the one better placed now.
altas AS (
    SELECT r.mes, r.local_id, r.modelo, (a.posicao - r.posicao)::INTEGER AS posicoes
    FROM {{ ref('ranking') }} r
    JOIN {{ ref('ranking') }} a ON a.local_id = r.local_id AND a.modelo = r.modelo AND a.mes = (r.mes - INTERVAL 1 MONTH)::DATE
    WHERE a.posicao > r.posicao
    QUALIFY row_number() OVER (PARTITION BY r.mes, r.local_id ORDER BY a.posicao - r.posicao DESC, r.posicao) = 1
)
SELECT
    c.mes,
    c.local_id,
    c.situacao AS situacao_lista,
    r.modelo AS lider,
    r.montadora AS montadora_lider,
    r.emplacamentos AS emplacamentos_lider,
    c.soma_lista,
    t.total AS total_oficial,
    (c.soma_lista / t.total)::DECIMAL(9, 6) AS cobertura_top20,
    (c.soma_lista / a.soma_lista - 1)::DECIMAL(9, 6) AS variacao_ano,
    (r.emplacamentos / c.soma_lista)::DECIMAL(9, 6) AS fatia_lider,
    (CASE WHEN c.soma_lista > 0 THEN coalesce(n.soma, 0) / c.soma_lista END)::DECIMAL(9, 6) AS fatia_chinesas,
    h.modelo AS modelo_maior_alta,
    h.posicoes AS maior_alta
FROM {{ ref('consultas') }} c
LEFT JOIN {{ ref('ranking') }} r ON r.mes = c.mes AND r.local_id = c.local_id AND r.posicao = 1
LEFT JOIN {{ ref('stg_totais') }} t ON t.mes = c.mes AND t.local_id = c.local_id
LEFT JOIN {{ ref('consultas') }} a ON a.mes = (c.mes - INTERVAL 1 YEAR)::DATE AND a.local_id = c.local_id
LEFT JOIN chinesas n ON n.mes = c.mes AND n.local_id = c.local_id
LEFT JOIN altas h ON h.mes = c.mes AND h.local_id = c.local_id
