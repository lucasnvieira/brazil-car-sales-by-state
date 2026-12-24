SELECT t.mes, t.local_id, t.posicao, t.modelo, m.montadora, m.chinesa, t.emplacamentos
FROM {{ ref('stg_top20') }} t
LEFT JOIN {{ source('referencia', 'modelos') }} m USING (modelo)
