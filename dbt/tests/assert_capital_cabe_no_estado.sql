-- Every capital has a number in every year, and none has more cars than its state.
SELECT a.ano, l.local_id, c.autos_capital, c.autos_estado
FROM (SELECT DISTINCT year(ate_mes) AS ano FROM {{ ref('stg_acumulados') }}) a
JOIN {{ ref('dim_local') }} l ON l.capital AND l.uf <> 'DF'
LEFT JOIN {{ ref('fct_capital_ano') }} c USING (ano, local_id)
WHERE c.fatia_autos IS NULL OR c.fatia_autos > 1
