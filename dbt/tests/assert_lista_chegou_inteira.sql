-- Cities may have short lists, so their size alone proves nothing: it must be the size the collector read on the page.
SELECT mes, local_id, c.modelos AS lidos, count(t.modelo) AS na_base
FROM {{ ref('stg_coletas') }} c
FULL JOIN {{ ref('stg_top20') }} t USING (mes, local_id)
GROUP BY ALL
HAVING c.modelos IS DISTINCT FROM count(t.modelo)
