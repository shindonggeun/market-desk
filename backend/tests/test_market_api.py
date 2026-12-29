from fastapi.testclient import TestClient

from demo_data import DemoProvider
from market_api import create_app

client = TestClient(create_app(DemoProvider()))


def test_health_and_disabled_default():
    disabled = TestClient(create_app())
    assert disabled.get("/api/health").json() == {"status": "ok"}
    response = disabled.get("/api/market/overview")
    assert response.status_code == 503
    assert response.json() == {"detail": "market_data_disabled"}


def test_overview_exposes_distinct_price_and_freshness_states():
    overview = client.get("/api/market/overview").json()
    assert overview["as_of"] == "2026-12-21T11:30:00+09:00"
    assert [quote["symbol"] for quote in overview["indices"]] == ["KOSPI", "KOSDAQ", "NDX", "SOXX"]
    quotes = {quote["symbol"]: quote for quote in overview["indices"] + overview["watchlist"]}
    assert quotes["005930"]["currency"] == "KRW"
    assert quotes["005930"]["change_percent"] == 1.5
    assert quotes["005930"]["provenance"]["delay_seconds"] == 0
    assert quotes["KOSDAQ"]["provenance"]["delay_seconds"] == 900
    assert quotes["NDX"]["session"] == "closed"
    assert quotes["NDX"]["provenance"]["delay_seconds"] is None
    assert quotes["TSLA"]["price"] is None and quotes["TSLA"]["trend"] == []


def test_weekend_estimate_has_an_official_baseline_and_proxy_period():
    estimate = client.get("/api/market/weekend", params={"symbol": "soxx"}).json()
    assert estimate["session"] == "holiday"
    assert estimate["baseline"]["trading_date"] == "2026-12-18"
    assert estimate["baseline"]["price"] == 241.18
    assert estimate["proxy"]["currency"] == "USD"
    assert estimate["points"][0]["at"] == estimate["proxy"]["starts_at"]
    assert estimate["points"][-1]["at"] == estimate["proxy"]["ends_at"]
    assert all(point["kind"] == "estimated" for point in estimate["points"])
    assert estimate["change_percent"] == 1.12
    missing = client.get("/api/market/weekend", params={"symbol": "NDX"}).json()
    assert missing["baseline"] is None and missing["points"] == []
    assert missing["provenance"]["freshness"] == "unavailable"


def test_flow_scope_finality_and_reported_zero():
    live = client.get("/api/market/flows", params={"market": "KOSDAQ"}).json()
    assert live["scope"] == "market"
    assert live["unit"] == "KRW"
    assert live["finality"] == "provisional"
    assert live["cumulative"] == {"individual": -7_200_000_000, "institution": 0,
                                  "foreign": 7_200_000_000}
    assert live["points"][-1]["at"] == live["through_at"]
    final = client.get("/api/market/flows", params={"market": "KOSPI", "date": "2026-12-18"}).json()
    assert final["finality"] == "final"
    missing = client.get("/api/market/flows", params={"market": "KOSPI", "symbol": "005930"}).json()
    assert missing["scope"] == "symbol" and missing["cumulative"] is None
    assert missing["provenance"]["freshness"] == "unavailable"


def test_invalid_query_is_rejected():
    assert client.get("/api/market/weekend").status_code == 422
    assert client.get("/api/market/flows", params={"market": "NYSE"}).status_code == 422
    response = client.get("/api/market/flows", params={"market": "KOSPI", "date": "today"})
    assert response.status_code == 422
