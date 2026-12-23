-- A missing place stops the update instead of becoming a silent hole.
SELECT * FROM {{ ref('consultas') }} WHERE situacao = 'nao_coletada'
