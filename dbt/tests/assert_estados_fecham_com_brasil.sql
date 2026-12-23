-- In the months with official totals by state, the 27 states add up to the country.
-- The country comes from the monthly bulletin, which is never reprinted, and the states from the site, where Fenabrave keeps
-- taking out cancelled registrations: 7 cars in 206 thousand after seven weeks. So 0.01% is accepted (about 20 cars).
SELECT l.mes, sum(l.total_oficial) AS estados, any_value(b.total_oficial) AS brasil
FROM {{ ref('fct_local_mes') }} l
JOIN {{ ref('dim_local') }} d ON d.local_id = l.local_id AND d.nivel = 'estado'
JOIN {{ ref('fct_local_mes') }} b ON b.local_id = 'BR' AND b.mes = l.mes
GROUP BY l.mes
HAVING count(l.total_oficial) > 0
   AND (count(l.total_oficial) <> 27 OR abs(sum(l.total_oficial) - any_value(b.total_oficial)) > greatest(5, any_value(b.total_oficial) / 10000))
