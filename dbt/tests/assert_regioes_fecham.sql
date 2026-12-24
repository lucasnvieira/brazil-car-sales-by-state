-- Every month has the five regions, and they add up to the country.
SELECT m.mes, count(r.regiao) AS regioes, sum(r.fatia_autos) AS soma
FROM (SELECT DISTINCT mes FROM {{ ref('consultas') }}) m
LEFT JOIN {{ ref('fct_regiao_mes') }} r USING (mes)
GROUP BY m.mes
HAVING count(r.regiao) <> 5 OR abs(sum(r.fatia_autos) - 1) > 0.0005 OR count(r.autos) <> 5
