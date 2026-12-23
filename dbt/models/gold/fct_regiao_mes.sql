-- Share of the country and leader of each region. The leader is certain only when no other model could have sold as much.
WITH populacao AS (
    SELECT regiao, sum(populacao_2022) AS habitantes, sum(sum(populacao_2022)) OVER () AS habitantes_no_pais
    FROM {{ ref('dim_local') }} WHERE nivel = 'estado' GROUP BY regiao
),
rival AS (
    SELECT m.mes, m.regiao, arg_max(m.modelo, m.maximo) AS modelo, max(m.maximo) AS maximo
    FROM {{ ref('regiao_modelo') }} m
    JOIN {{ ref('fct_modelo_regiao') }} l ON l.mes = m.mes AND l.regiao = m.regiao AND l.posicao = 1 AND l.modelo <> m.modelo
    GROUP BY ALL
)
SELECT
    r.mes,
    r.regiao,
    r.fatia_autos,
    (p.habitantes / p.habitantes_no_pais)::DECIMAL(9, 6) AS fatia_populacao,
    round(r.fatia_autos * b.total)::INTEGER AS autos,
    (r.fatia_autos * b.total / p.habitantes * 100000)::DECIMAL(9, 1) AS autos_por_100_mil,
    l.modelo AS lider,
    l.minimo AS lider_minimo,
    l.minimo > v.maximo AS lider_certo,
    CASE WHEN l.minimo <= v.maximo THEN v.modelo END AS rival,
    CASE WHEN l.minimo <= v.maximo THEN v.maximo END AS rival_maximo
FROM {{ ref('stg_regioes') }} r
JOIN populacao p USING (regiao)
LEFT JOIN {{ ref('stg_totais') }} b ON b.mes = r.mes AND b.local_id = 'BR'
JOIN {{ ref('fct_modelo_regiao') }} l ON l.mes = r.mes AND l.regiao = r.regiao AND l.posicao = 1
LEFT JOIN rival v ON v.mes = r.mes AND v.regiao = r.regiao
