-- Two sources for the same number: the share printed in the bulletin and the state pages. The share has two decimals, so it
-- can be off by 0.005% of the country, plus the 5 cars accepted for revisions between editions.
SELECT r.mes, r.regiao, r.autos, sum(t.total_oficial) AS pelos_estados
FROM {{ ref('fct_regiao_mes') }} r
JOIN {{ ref('dim_local') }} l ON l.regiao = r.regiao AND l.nivel = 'estado'
JOIN {{ ref('fct_local_mes') }} t ON t.local_id = l.local_id AND t.mes = r.mes
JOIN {{ ref('fct_local_mes') }} b ON b.local_id = 'BR' AND b.mes = r.mes
GROUP BY r.mes, r.regiao, r.autos
HAVING count(t.total_oficial) > 0 AND abs(r.autos - sum(t.total_oficial)) > any_value(b.total_oficial) * 0.00005 + 5
