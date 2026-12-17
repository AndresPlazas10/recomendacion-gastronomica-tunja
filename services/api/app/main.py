from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware

from app.api.v1.catalogo import router as catalogo_router
from app.api.v1.events import router as events_router
from app.api.v1.health import router as health_router
from app.api.v1.recomendaciones import router as recomendaciones_router
from app.api.v1.rutas import router as rutas_router
from app.core.config import settings

app = FastAPI(
    title="API de recomendación gastronómica",
    version="0.1.0",
    description="Frontera de servicio entre la app móvil y los datos/recomendador.",
)

app.add_middleware(GZipMiddleware, minimum_size=2048, compresslevel=2)
app.include_router(health_router)
app.include_router(catalogo_router)
app.include_router(events_router)
app.include_router(recomendaciones_router)
app.include_router(rutas_router)


@app.get("/", include_in_schema=False)
def root() -> dict[str, str]:
    return {"servicio": "api", "docs": "/docs", "env": settings.env}
