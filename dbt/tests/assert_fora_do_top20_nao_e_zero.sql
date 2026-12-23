-- Outside the list there is no number, and a complete list gives the ceiling.
SELECT * FROM {{ ref('fct_modelo_mes') }}
WHERE (situacao = 'no_top20') <> (emplacamentos IS NOT NULL)
   OR (situacao = 'fora_do_top20') <> (teto IS NOT NULL)
   OR emplacamentos <= 0
