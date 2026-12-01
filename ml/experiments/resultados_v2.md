«Por reglas» usa el orden por precio de v1 sin el texto del plato. «Por plato» añade la coincidencia del plato escrito. Los casos reservados se reportan aparte y usan el mismo catálogo sintético.

# Casos de regresión

Catálogo `catalogo-sintetico-v1`, 12 restaurantes activos, 7 casos y K = 3.
Huella SHA-256 del catálogo y los casos `4924070ab886b6e0ca290d32c6ec6af3a87f5ea9322ddbba6d786e8510ae833e`.

Los tres métodos reciben los mismos restaurantes activos que cumplen la categoría y el tope. El método por reglas usa el orden de la API. La referencia ordena por nombre normalizado.

Las etiquetas son juicios definidos manualmente para estos casos sintéticos. El informe describe su comportamiento y sirve para detectar regresiones.

## Resultados agregados

Promedios sobre 5 casos con al menos un restaurante relevante. Las 2 consultas sin relevantes se revisan en la columna Vacíos correctos.

| Método | Precision@3 | Recall@3 | NDCG@3 | Cobertura@3 | Vacíos correctos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Por reglas | 0.533 | 0.733 | 0.545 | 7/12 (58.3%) | 2/2 |
| Alfabética | 0.533 | 0.733 | 0.606 | 8/12 (66.7%) | 2/2 |
| Por plato | 0.667 | 0.933 | 0.906 | 9/12 (75.0%) | 2/2 |

## Casos

| Caso | Plato buscado | Relevantes | Por reglas | Alfabética | Por plato |
| --- | --- | --- | --- | --- | --- |
| **bowl-vegetal**. Busca un bowl vegetal de categoría Saludable y dispone de $20.000 COP. | bowl vegetal | `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cerro-verde`, `cosecha-clara` | `cosecha-clara`, `yema-del-huerto`, `cafe-del-roble` |
| **pizza-en-el-tope**. Busca pizza al horno en la categoría Italiana y dispone de $20.000 COP. | pizza al horno | `nube-de-harina` | `zafiro`, `albahaca`, `nube-de-harina` | `albahaca`, `nube-de-harina`, `zafiro` | `nube-de-harina`, `zafiro`, `albahaca` |
| **sopa-sin-tope**. Busca sopa de verduras en la categoría Saludable, sin tope de precio. | sopa | `cerro-verde`, `mirador-verde` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cerro-verde`, `cosecha-clara` | `cerro-verde`, `mirador-verde`, `cafe-del-roble` |
| **plato-hasta-10000**. Busca comida sólida por hasta $10.000 COP, sin elegir categoría. | — | `bocado-de-maiz`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `bocado-de-maiz`, `cosecha-clara` | `bocado-de-maiz`, `cafe-del-roble`, `cosecha-clara` | `cafe-del-roble`, `bocado-de-maiz`, `cosecha-clara` |
| **empate-en-10000**. Acepta cualquier opción de la categoría Saludable con precio publicado de hasta $10.000 COP. | — | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` |
| **italiana-sin-opciones**. Busca comida Italiana por hasta $10.000 COP con establecimientos activos. | pizza | Vacío | Vacío | Vacío | Vacío |
| **tipica-sin-opciones**. Busca comida típica por hasta $5.000 COP con platos disponibles. | arepa | Vacío | Vacío | Vacío | Vacío |

## Métricas por caso

| Caso | Método | Precision@3 | Recall@3 | NDCG@3 |
| --- | --- | ---: | ---: | ---: |
| bowl-vegetal | Por reglas | 0.667 | 1.000 | 0.693 |
| bowl-vegetal | Alfabética | 0.333 | 0.500 | 0.307 |
| bowl-vegetal | Por plato | 0.667 | 1.000 | 1.000 |
| pizza-en-el-tope | Por reglas | 0.333 | 1.000 | 0.500 |
| pizza-en-el-tope | Alfabética | 0.333 | 1.000 | 0.631 |
| pizza-en-el-tope | Por plato | 0.333 | 1.000 | 1.000 |
| sopa-sin-tope | Por reglas | 0.000 | 0.000 | 0.000 |
| sopa-sin-tope | Alfabética | 0.333 | 0.500 | 0.387 |
| sopa-sin-tope | Por plato | 0.667 | 1.000 | 1.000 |
| plato-hasta-10000 | Por reglas | 0.667 | 0.667 | 0.531 |
| plato-hasta-10000 | Alfabética | 0.667 | 0.667 | 0.704 |
| plato-hasta-10000 | Por plato | 0.667 | 0.667 | 0.531 |
| empate-en-10000 | Por reglas | 1.000 | 1.000 | 1.000 |
| empate-en-10000 | Alfabética | 1.000 | 1.000 | 1.000 |
| empate-en-10000 | Por plato | 1.000 | 1.000 | 1.000 |
| italiana-sin-opciones | Por reglas | — | — | — |
| italiana-sin-opciones | Alfabética | — | — | — |
| italiana-sin-opciones | Por plato | — | — | — |
| tipica-sin-opciones | Por reglas | — | — | — |
| tipica-sin-opciones | Alfabética | — | — | — |
| tipica-sin-opciones | Por plato | — | — | — |

# Casos reservados

Catálogo `catalogo-sintetico-v1`, 12 restaurantes activos, 4 casos y K = 3.
Huella SHA-256 del catálogo y los casos `4924070ab886b6e0ca290d32c6ec6af3a87f5ea9322ddbba6d786e8510ae833e`.

Los tres métodos reciben los mismos restaurantes activos que cumplen la categoría y el tope. El método por reglas usa el orden de la API. La referencia ordena por nombre normalizado.

Las etiquetas son juicios definidos manualmente para estos casos sintéticos. El informe describe su comportamiento y sirve para detectar regresiones.

## Resultados agregados

Promedios sobre 3 casos con al menos un restaurante relevante. Las 1 consultas sin relevantes se revisan en la columna Vacíos correctos.

| Método | Precision@3 | Recall@3 | NDCG@3 | Cobertura@3 | Vacíos correctos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Por reglas | 0.333 | 0.667 | 0.473 | 6/12 (50.0%) | 1/1 |
| Alfabética | 0.444 | 1.000 | 0.608 | 7/12 (58.3%) | 1/1 |
| Por plato | 0.444 | 1.000 | 1.000 | 7/12 (58.3%) | 1/1 |

## Casos

| Caso | Plato buscado | Relevantes | Por reglas | Alfabética | Por plato |
| --- | --- | --- | --- | --- | --- |
| **sopa-con-tope**. Sopa con verduras en Saludable con un tope de $13.000 COP. | sopa verduras | `cerro-verde` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cerro-verde`, `cosecha-clara` | `cerro-verde`, `cafe-del-roble`, `cosecha-clara` |
| **dos-pizzas-en-presupuesto**. Pizza al horno en Italiana con un tope de $24.000 COP. | pizza | `nube-de-harina`, `zafiro` | `zafiro`, `albahaca`, `nube-de-harina` | `albahaca`, `nube-de-harina`, `zafiro` | `nube-de-harina`, `zafiro`, `albahaca` |
| **garbanzos-en-el-tope**. Bowl de garbanzos en Saludable con exactamente $10.000 COP. | bowl garbanzos | `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `cafe-del-roble`, `cosecha-clara`, `yema-del-huerto` | `yema-del-huerto`, `cafe-del-roble`, `cosecha-clara` |
| **caldo-agotado**. Caldo vegetal en Saludable con $4.000 COP. La opción de ese precio está agotada. | caldo vegetal | Vacío | Vacío | Vacío | Vacío |

## Métricas por caso

| Caso | Método | Precision@3 | Recall@3 | NDCG@3 |
| --- | --- | ---: | ---: | ---: |
| sopa-con-tope | Por reglas | 0.000 | 0.000 | 0.000 |
| sopa-con-tope | Alfabética | 0.333 | 1.000 | 0.631 |
| sopa-con-tope | Por plato | 0.333 | 1.000 | 1.000 |
| dos-pizzas-en-presupuesto | Por reglas | 0.667 | 1.000 | 0.920 |
| dos-pizzas-en-presupuesto | Alfabética | 0.667 | 1.000 | 0.693 |
| dos-pizzas-en-presupuesto | Por plato | 0.667 | 1.000 | 1.000 |
| garbanzos-en-el-tope | Por reglas | 0.333 | 1.000 | 0.500 |
| garbanzos-en-el-tope | Alfabética | 0.333 | 1.000 | 0.500 |
| garbanzos-en-el-tope | Por plato | 0.333 | 1.000 | 1.000 |
| caldo-agotado | Por reglas | — | — | — |
| caldo-agotado | Alfabética | — | — | — |
| caldo-agotado | Por plato | — | — | — |
