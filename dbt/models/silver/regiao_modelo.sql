-- What is known about each model in each region. Fenabrave has no list by region, only by state, and a state that leaves the
-- model out may have sold anything up to its 20th place. So the sum over the states is a floor, and that slack is added to
-- get a ceiling. The national list narrows both: whatever the country has beyond the listed states is all there is to share
-- among the states that left the model out.
WITH estados AS (
    SELECT c.mes, c.local_id, l.regiao, c.ultimo_valor
    FROM {{ ref('consultas') }} c
    JOIN {{ ref('stg_locais') }} l ON l.local_id = c.local_id AND l.nivel = 'estado'
),
modelos AS (
    SELECT DISTINCT r.mes, r.modelo FROM {{ ref('ranking') }} r JOIN estados e USING (mes, local_id)
),
soma AS (
    SELECT
        e.mes,
        e.regiao,
        m.modelo,
        coalesce(sum(r.emplacamentos), 0) AS listados,
        coalesce(sum(e.ultimo_valor) FILTER (r.modelo IS NULL), 0) AS folga,
        count(*) - count(r.modelo) AS estados_sem_dado
    FROM estados e
    JOIN modelos m USING (mes)
    LEFT JOIN {{ ref('ranking') }} r ON r.mes = e.mes AND r.local_id = e.local_id AND r.modelo = m.modelo
    GROUP BY ALL
),
com_o_pais AS (
    SELECT
        s.*,
        sum(s.listados) OVER (PARTITION BY s.mes, s.modelo) AS listados_no_pais,
        sum(s.folga) OVER (PARTITION BY s.mes, s.modelo) AS folga_no_pais,
        b.emplacamentos AS total_no_pais,
        c.ultimo_valor AS vigesimo_do_pais
    FROM soma s
    JOIN {{ ref('consultas') }} c ON c.local_id = 'BR' AND c.mes = s.mes
    LEFT JOIN {{ ref('ranking') }} b ON b.local_id = 'BR' AND b.mes = s.mes AND b.modelo = s.modelo
)
SELECT
    mes,
    regiao,
    modelo,
    estados_sem_dado::INTEGER AS estados_sem_dado,
    (listados + greatest(0, coalesce(total_no_pais, 0) - listados_no_pais - (folga_no_pais - folga)))::INTEGER AS minimo,
    (listados + least(folga, greatest(0, coalesce(total_no_pais, vigesimo_do_pais) - listados_no_pais)))::INTEGER AS maximo
FROM com_o_pais
