-- In the months with official totals by state, the 27 states add up to the country.
-- Fenabrave revises the numbers between editions: in October 2026 the two sources differ by 2 cars, so 5 are accepted.
SELECT l.mes, sum(l.total_oficial) AS estados, any_value(b.total_oficial) AS brasil
FROM {{ ref('fct_local_mes') }} l
JOIN {{ ref('dim_local') }} d ON d.local_id = l.local_id AND d.nivel = 'estado'
JOIN {{ ref('fct_local_mes') }} b ON b.local_id = 'BR' AND b.mes = l.mes
GROUP BY l.mes
HAVING count(l.total_oficial) > 0
   AND (count(l.total_oficial) <> 27 OR abs(sum(l.total_oficial) - any_value(b.total_oficial)) > 5)
