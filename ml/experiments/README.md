# Experimentos

## Evaluación offline v1

El [catálogo sintético](catalogo_sintetico_v1.json) contiene 12 restaurantes activos y siete casos con juicios binarios de relevancia definidos manualmente. Las descripciones de los casos explican por qué un restaurante puede ser relevante aunque haya varios candidatos compatibles con el mismo filtro.

Desde la raíz del repositorio, ejecuta:

```bash
PYTHONPATH=services/api uv run --project services/api --locked --isolated --python 3.12 \
  python -m ml.experiments.evaluar_recomendador --k 3 --salida ml/experiments/resultados_v1.md
```

El [informe v1](resultados_v1.md) incluye la huella SHA-256 de las entradas, los resultados por caso y las métricas agregadas. El evaluador funciona sin acceso a Supabase y utiliza la función de ordenamiento que llama FastAPI. La selección de candidatos se reproduce sobre el catálogo sintético.

- Ambos métodos reciben los mismos candidatos activos con categoría compatible y platos disponibles dentro del tope, cuando se elige un presupuesto. La referencia alfabética desempata por identificador. El recomendador añade el menor precio disponible como primer criterio.
- Precision@K divide los aciertos entre K, de modo que las posiciones sin resultado cuentan como faltantes. Recall@K divide los aciertos entre todos los restaurantes etiquetados como relevantes. [Referencia de precisión y exhaustividad](https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-unranked-retrieval-sets-1.html)
- NDCG@K usa relevancia binaria y descuento logarítmico por posición. El promedio utiliza los casos con al menos un relevante. Los casos sin relevantes se cuentan aparte como vacíos correctos. [Järvelin y Kekäläinen, 2002](https://researchportal.tuni.fi/en/publications/cumulated-gain-based-evaluation-of-ir-techniques/)
- Cobertura@K divide los restaurantes distintos sugeridos entre los restaurantes activos del catálogo. [Ge, Delgado-Battenfeld y Jannach, 2010](https://web-ainf.aau.at/pub/jannach/files/Conference_RecSys2010.pdf)

Para comprobar las métricas, los casos límite y que el informe coincide con el archivo versionado:

```bash
PYTHONPATH=services/api uv run --project services/api --locked --isolated --python 3.12 \
  python -m unittest ml.experiments.test_evaluar_recomendador
```

## Evaluación offline v2

La [comparación v2](resultados_v2.md) añade la búsqueda por plato y conserva ambas referencias de v1. Repite los siete casos originales y reporta por separado cuatro [casos reservados](casos_plato_v2.json), que usan el mismo catálogo sintético. En los casos de regresión donde no se indica un plato, el orden por precio sigue siendo el mismo.

```bash
PYTHONPATH=services/api uv run --project services/api --locked --isolated --python 3.12 \
  python -m ml.experiments.evaluar_recomendador --k 3 \
  --casos-plato ml/experiments/casos_plato_v2.json --salida ml/experiments/resultados_v2.md
```

La huella v2 se calcula sobre los bytes del catálogo base, un salto de línea y el archivo de casos por plato.

## Experimentos posteriores

Scripts y notebooks para:

1. Generar el dataset sintético reproducible (semilla versionada).
2. Construir el split temporal (entrenamiento/validación/prueba).
3. Comparar baseline de popularidad vs contenido vs híbrido.
4. Registrar resultados (MLflow si aporta valor).

Reglas:

- No usar datos personales reales sin anonimizar.
- Reportar separadamente resultados sintéticos (técnicos) y reales (validación).
- Versionar semilla, dataset y configuración de cada corrida.

Referencia: documentación de planificación del proyecto (`docs/README.md`).
