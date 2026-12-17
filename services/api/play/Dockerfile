FROM eclipse-temurin:17-jre-jammy AS java
FROM python:3.12-slim AS red
WORKDIR /red
ADD --checksum=sha256:ead763749c395ea0cc45b3fd10092d6de84d62fb5cbaf7d416ba6cc142c5716c https://repo.maven.apache.org/maven2/com/graphhopper/graphhopper-web/10.2/graphhopper-web-10.2.jar /red/graphhopper.jar
COPY play/mapa/ /partes/
RUN cd /partes && sha256sum -c SHA256SUMS && cat colombia.tar.gz.* | tar -xzf - -C /red && test -s /red/grafo-carro/properties

FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.12.5 /uv /usr/local/bin/uv

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_PYTHON_DOWNLOADS=never \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project --no-cache

COPY --from=java /opt/java/openjdk /opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:$PATH"
COPY --from=red /red/ ./data/
COPY scripts/graphhopper.yml ./scripts/graphhopper.yml
COPY play/iniciar.sh ./play/iniciar.sh
COPY app ./app
EXPOSE 8000
CMD ["bash", "play/iniciar.sh"]
