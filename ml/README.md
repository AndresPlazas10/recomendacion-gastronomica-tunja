# ML — Recomendador

Motor de recomendación (Incremento 2) y experimentos.

## Estructura

```
recommender/    paquete Python del recomendador
experiments/    scripts y notebooks de experimentación
data/           datasets (no versionados; ver plan de datos IA)
```

## Principios

- `pgvector` es recuperación de candidatos; el ranking y la evaluación viven aquí (Python).
- La unidad principal de recomendación es el **restaurante**; los platos son atributos.
- Datos sintéticos para pipeline y pruebas técnicas; datos reales para validación experimental.

## Estado

La primera versión por reglas funciona en FastAPI. El [experimento offline v1](experiments/README.md) reutiliza su ordenamiento y lo compara con una referencia alfabética sobre el mismo catálogo sintético.
