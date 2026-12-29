from datetime import date, datetime, timedelta, timezone

from market_data import (
    FlowPoint,
    Flows,
    Freshness,
    Investors,
    Market,
    OfficialClose,
    Overview,
    Point,
    Provenance,
    Proxy,
    Quote,
    Weekend,
    WeekendPoint,
)

KST = timezone(timedelta(hours=9))
NOW = datetime(2026, 12, 21, 11, 30, tzinfo=KST)
TODAY = NOW.date()
PREVIOUS = date(2026, 12, 18)
SOURCE = "고정 시나리오"


def provenance(freshness: Freshness, delay: int | None = None) -> Provenance:
    return Provenance(
        source=SOURCE if freshness != "unavailable" else None,
        source_at=NOW - timedelta(seconds=delay) if delay is not None else None,
        observed_at=NOW,
        freshness=freshness,
        delay_seconds=delay,
        update="unavailable" if freshness == "unavailable" else "ready",
    )


def quote(
    symbol: str,
    name: str,
    market: str,
    instrument: str,
    currency: str | None,
    values: list[float],
    previous: float | None,
    freshness: Freshness,
    session: str = "open",
    delay: int | None = None,
) -> Quote:
    price = values[-1] if values else None
    origin = provenance(freshness, delay)
    if session == "closed" and values:
        origin.source_at = datetime(2026, 12, 19, 6, tzinfo=KST)
    last = origin.source_at or NOW
    return Quote(
        symbol=symbol,
        name=name,
        market=market,
        instrument=instrument,
        currency=currency,
        unit="points" if instrument == "index" else "currency",
        price=price,
        previous_close=previous,
        previous_close_date=(
            (date(2026, 12, 17) if session == "closed" else PREVIOUS)
            if previous is not None else None
        ),
        change_percent=round((price / previous - 1) * 100, 2) if price and previous else None,
        session=session,
        provenance=origin,
        trend=[
            Point(at=last - timedelta(minutes=15 * (len(values) - 1 - index)), value=value)
            for index, value in enumerate(values)
        ],
    )


class DemoProvider:
    def overview(self) -> Overview:
        return Overview(
            as_of=NOW,
            indices=[
                quote("KOSPI", "KOSPI", "KRX", "index", None,
                      [3101, 3109, 3103, 3117, 3112, 3125.82], 3104.15, "live", delay=0),
                quote("KOSDAQ", "KOSDAQ", "KRX", "index", None,
                      [822, 817, 821, 814, 812, 815.43], 819.84, "delayed", delay=900),
                quote("NDX", "NASDAQ 100", "NASDAQ", "index", None,
                      [21546, 21583, 21564, 21603, 21621, 21645.28], 21455.92,
                      "unknown", "closed"),
                quote("SOXX", "SOXX", "NASDAQ", "etf", "USD",
                      [239.3, 239.8, 239.2, 240.1, 240.6, 241.18], 238.34, "unknown", "closed"),
            ],
            watchlist=[
                quote("005930", "삼성전자", "KRX", "equity", "KRW",
                      [73600, 73700, 73300, 74100, 73900, 74500], 73400, "live", delay=0),
                quote("000660", "SK하이닉스", "KRX", "equity", "KRW",
                      [199000, 199700, 198300, 200600, 201000, 201500], 198700, "live", delay=0),
                quote("035420", "NAVER", "KRX", "equity", "KRW",
                      [213000, 212500, 213100, 211900, 212000, 211500], 213000, "delayed",
                      delay=900),
                quote("AAPL", "Apple", "NASDAQ", "equity", "USD",
                      [241, 241.44, 241.3, 242.1, 242.25, 242.63], 241.02, "unknown", "closed"),
                quote("TSLA", "Tesla", "NASDAQ", "equity", "USD", [], None,
                      "unavailable", "closed"),
            ],
        )

    def weekend(self, symbol: str) -> Weekend:
        if symbol != "SOXX":
            return Weekend(symbol=symbol, session="holiday",
                           provenance=provenance("unavailable"), points=[])
        close = datetime(2026, 12, 19, 6, tzinfo=KST)
        start = close + timedelta(hours=6)
        end = datetime(2026, 12, 20, 22, tzinfo=KST)
        proxy_values = [100, 100.3, 99.9, 100.8, 100.6, 101.12]
        official_price = 241.18
        return Weekend(
            symbol=symbol,
            session="holiday",
            baseline=OfficialClose(symbol=symbol, market="NASDAQ", trading_date=PREVIOUS,
                                   at=close, price=official_price, currency="USD", source=SOURCE),
            proxy=Proxy(product="SOXX-DEMO-PROXY", currency="USD", reference_price=100,
                        reference_at=start, method="공식 종가 × 대체 상품 가격 ÷ 대체 상품 기준가",
                        starts_at=start, ends_at=end),
            provenance=provenance("estimated").model_copy(update={"source_at": end}),
            points=[
                WeekendPoint(at=start + (end - start) * index / (len(proxy_values) - 1),
                             value=round(official_price * value / 100, 2), kind="estimated")
                for index, value in enumerate(proxy_values)
            ],
            change_percent=round(proxy_values[-1] - 100, 2),
        )

    def flows(self, market: Market, symbol: str | None, trading_date: date | None) -> Flows:
        day = trading_date or TODAY
        if symbol is not None or day not in (TODAY, PREVIOUS):
            return Flows(market=market, symbol=symbol, trading_date=day,
                         scope="symbol" if symbol else "market",
                         provenance=provenance("unavailable"), points=[])
        start = datetime(day.year, day.month, day.day, 9, tzinfo=KST)
        end = NOW if day == TODAY else start + timedelta(hours=6, minutes=30)
        values = (
            [(0, 0, 0), (112, -36, -76), (316, -94, -222), (527, -183, -344),
             (846, -234, -612)]
            if market == "KOSPI"
            else [(0, 0, 0), (-24, 6, 18), (-36, 22, 14), (-68, 30, 38), (-72, 0, 72)]
        )
        points = [
            FlowPoint(at=start + (end - start) * index / (len(values) - 1),
                      individual=individual * 100_000_000, institution=institution * 100_000_000,
                      foreign=foreign * 100_000_000)
            for index, (individual, institution, foreign) in enumerate(values)
        ]
        return Flows(
            market=market, symbol=symbol, trading_date=day, scope="market",
            coverage="KRX 정규시장 주식 (모의 범위)", unit="KRW",
            finality="provisional" if day == TODAY else "final",
            from_at=start, through_at=end,
            provenance=provenance("unknown").model_copy(update={"source_at": end}),
            cumulative=Investors.model_validate(points[-1].model_dump()), points=points,
        )
