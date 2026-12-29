from datetime import date, datetime
from typing import Literal, Protocol

from pydantic import BaseModel, FiniteFloat

Session = Literal["open", "closed", "holiday"]
Freshness = Literal["live", "delayed", "estimated", "unknown", "unavailable"]
Market = Literal["KOSPI", "KOSDAQ"]
Update = Literal["ready", "retrying", "source_error", "unavailable"]


class Provenance(BaseModel):
    source: str | None = None
    source_at: datetime | None = None
    observed_at: datetime
    freshness: Freshness
    delay_seconds: int | None = None
    update: Update = "ready"


class Point(BaseModel):
    at: datetime
    value: FiniteFloat


class Quote(BaseModel):
    symbol: str
    name: str
    market: str
    instrument: Literal["index", "equity", "etf"]
    currency: str | None
    unit: Literal["currency", "points"]
    price: FiniteFloat | None
    previous_close: FiniteFloat | None
    previous_close_date: date | None
    change_percent: FiniteFloat | None
    session: Session
    provenance: Provenance
    trend: list[Point]


class Overview(BaseModel):
    as_of: datetime
    indices: list[Quote]
    watchlist: list[Quote]


class OfficialClose(BaseModel):
    symbol: str
    market: str
    trading_date: date
    at: datetime
    price: FiniteFloat
    currency: str
    source: str


class Proxy(BaseModel):
    product: str
    currency: str
    reference_price: FiniteFloat
    reference_at: datetime
    method: str
    starts_at: datetime
    ends_at: datetime


class WeekendPoint(Point):
    kind: Literal["observed", "estimated"]


class Weekend(BaseModel):
    symbol: str
    session: Session
    baseline: OfficialClose | None = None
    proxy: Proxy | None = None
    provenance: Provenance
    points: list[WeekendPoint]
    change_percent: FiniteFloat | None = None


class Investors(BaseModel):
    individual: int | None
    institution: int | None
    foreign: int | None


class FlowPoint(Investors):
    at: datetime


class Flows(BaseModel):
    market: Market
    symbol: str | None
    trading_date: date
    scope: Literal["market", "symbol"]
    coverage: str | None = None
    unit: Literal["KRW", "shares"] | None = None
    finality: Literal["provisional", "final"] | None = None
    from_at: datetime | None = None
    through_at: datetime | None = None
    provenance: Provenance
    cumulative: Investors | None = None
    points: list[FlowPoint]


class MarketDataProvider(Protocol):
    """Read-only boundary. Caller and provider must agree on source permissions and scope."""

    def overview(self) -> Overview: ...
    def weekend(self, symbol: str) -> Weekend: ...
    def flows(self, market: Market, symbol: str | None, trading_date: date | None) -> Flows: ...
