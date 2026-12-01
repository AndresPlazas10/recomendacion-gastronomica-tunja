# Evaluación offline del recomendador

Catálogo `catalogo-sintetico-v1`, 12 restaurantes activos, 7 casos y K = 3.
Huella SHA-256 del catálogo y los casos `88824a2df856b2dd8f6d8c5cef3786747390881b3f4bf5e268003b6d9f5dbcb7`.

Ambos métodos reciben los mismos restaurantes activos que cumplen la categoría y el tope. El método por reglas usa el orden de la API. La referencia ordena por nombre normalizado.

Las etiquetas son juicios definidos manualmente para estos casos sintéticos. El informe describe su comportamiento y sirve para detectar regresiones.

## Resultados agregados

Promedios sobre 5 casos con al menos un restaurante relevante. Las 2 consultas sin relevantes se revisan en la columna Vacíos correctos.

| Método | Precision@3 | Recall@3 | NDCG@3 | Cobertura@3 | Vacíos correctos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Por reglas | 0.533 | 0.733 | 0.545 | 7/12 (58.3%) | 2/2 |
| Alfabética | 0.533 | 0.733 | 0.606 | 8/12 (66.7%) | 2/2 |

## Casos

| Caso | Relevantes | Por reglas | Alfabética |
| --- | --- | --- | --- |
| **bowl-vegetal**. Busca un bowl vegetal de categoría Saludable y dispone de $20.000 COP. | `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cerro-verde`, `cosecha-clara` |
| **pizza-en-el-tope**. Busca pizza al horno en la categoría Italiana y dispone de $20.000 COP. | `nube-de-harina` | `zafiro`, `albahaca`, `nube-de-harina` | `albahaca`, `nube-de-harina`, `zafiro` |
| **sopa-sin-tope**. Busca sopa de verduras en la categoría Saludable, sin tope de precio. | `cerro-verde`, `mirador-verde` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cerro-verde`, `cosecha-clara` |
| **plato-hasta-10000**. Busca comida sólida por hasta $10.000 COP, sin elegir categoría. | `bocado-de-maiz`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `bocado-de-maiz`, `cosecha-clara` | `bocado-de-maiz`, `cafe-del-roble`, `cosecha-clara` |
| **empate-en-10000**. Acepta cualquier opción de la categoría Saludable con precio publicado de hasta $10.000 COP. | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` |
| **italiana-sin-opciones**. Busca comida Italiana por hasta $10.000 COP con establecimientos activos. | Vacío | Vacío | Vacío |
| **tipica-sin-opciones**. Busca comida típica por hasta $5.000 COP con platos disponibles. | Vacío | Vacío | Vacío |

## Métricas por caso

| Caso | Método | Precision@3 | Recall@3 | NDCG@3 |
| --- | --- | ---: | ---: | ---: |
| bowl-vegetal | Por reglas | 0.667 | 1.000 | 0.693 |
| bowl-vegetal | Alfabética | 0.333 | 0.500 | 0.307 |
| pizza-en-el-tope | Por reglas | 0.333 | 1.000 | 0.500 |
| pizza-en-el-tope | Alfabética | 0.333 | 1.000 | 0.631 |
| sopa-sin-tope | Por reglas | 0.000 | 0.000 | 0.000 |
| sopa-sin-tope | Alfabética | 0.333 | 0.500 | 0.387 |
| plato-hasta-10000 | Por reglas | 0.667 | 0.667 | 0.531 |
| plato-hasta-10000 | Alfabética | 0.667 | 0.667 | 0.704 |
| empate-en-10000 | Por reglas | 1.000 | 1.000 | 1.000 |
| empate-en-10000 | Alfabética | 1.000 | 1.000 | 1.000 |
| italiana-sin-opciones | Por reglas | — | — | — |
| italiana-sin-opciones | Alfabética | — | — | — |
| tipica-sin-opciones | Por reglas | — | — | — |
| tipica-sin-opciones | Alfabética | — | — | — |
