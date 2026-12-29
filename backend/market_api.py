import os
from datetime import date
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query

from demo_data import DemoProvider
from market_data import Flows, Market, MarketDataProvider, Overview, Weekend

SYMBOL_QUERY = Query(min_length=1, max_length=24, pattern=r"^[A-Za-z0-9.^-]+$")


def create_app(provider: MarketDataProvider | None = None) -> FastAPI:
    app = FastAPI(
        title="Market Desk", docs_url="/docs" if provider else None,
        redoc_url=None, openapi_url="/openapi.json" if provider else None,
    )

    def data() -> MarketDataProvider:
        if provider is None:
            raise HTTPException(status_code=503, detail="market_data_disabled")
        return provider

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/market/overview")
    def overview() -> Overview:
        return data().overview()

    @app.get("/api/market/weekend")
    def weekend(symbol: Annotated[str, SYMBOL_QUERY]) -> Weekend:
        return data().weekend(symbol.upper())

    @app.get("/api/market/flows")
    def flows(
        market: Market,
        symbol: Annotated[str | None, SYMBOL_QUERY] = None,
        trading_date: Annotated[date | None, Query(alias="date")] = None,
    ) -> Flows:
        return data().flows(market, symbol.upper() if symbol else None, trading_date)

    return app


app = create_app(DemoProvider() if os.environ.get("MARKET_DESK_MODE") == "demo" else None)
