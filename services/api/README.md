# API (FastAPI)

API de negocio y frontera con el motor de recomendación.

## Requisitos

- Python 3.12
- [uv](https://docs.astral.sh/uv/)

## Inicio

```bash
cp .env.example .env    # completar credenciales
uv sync --extra dev
uv run uvicorn app.main:app --reload
```

- `GET /health` → liveness
- `GET /v1/health` → readiness
- `GET /v1/categorias` lista las categorías disponibles para visitantes.
- `GET /v1/restaurantes` lista establecimientos activos. Admite `q` (nombre o plato) y `categoria` (slug).
- `presupuesto` limita el listado a restaurantes con al menos un plato disponible de precio menor o igual al tope en COP. Con este filtro, la búsqueda por plato considera los platos que caben en el presupuesto.
- `GET /v1/restaurantes/{id}` devuelve el detalle con platos disponibles y horarios.
- `POST /v1/recomendaciones` acepta `categoria` (slug), `presupuesto` (tope en COP por plato) y `plato` (texto). Requiere al menos un criterio y devuelve hasta diez restaurantes activos. Prioriza los platos disponibles que contienen las palabras buscadas, sin distinguir mayúsculas ni tildes, y respeta el tope. Ordena las coincidencias por el precio del plato coincidente y luego por nombre e identificador del restaurante. Si solo se indica un plato, devuelve exclusivamente coincidencias. La consulta funciona para visitantes y no guarda sus preferencias ni usa historial.
- `POST /v1/eventos` admite hasta 50 eventos autenticados cuando hay consentimiento vigente de interacciones.
- Documentación interactiva: `http://localhost:8000/docs` (solo en desarrollo)

El catálogo utiliza `SUPABASE_URL` y la clave pública `SUPABASE_ANON_KEY`. La consulta respeta las políticas RLS para visitantes de Supabase.

## Calidad

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest -q
```

## Estructura

```
app/
├── main.py          # aplicación FastAPI
├── core/config.py   # configuración por entorno
└── api/v1/          # routers (health, catálogo, eventos)
tests/               # pruebas
```

El contrato completo está en la documentación de planificación (`docs/README.md`).
