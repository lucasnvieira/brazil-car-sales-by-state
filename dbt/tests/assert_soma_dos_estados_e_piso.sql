-- The sum over the states never passes the national number, and equals it when all 27 list the model.
SELECT * FROM {{ ref('fct_modelo_brasil') }}
WHERE piso_estados > total_nacional OR (soma_completa AND piso_estados <> total_nacional)
