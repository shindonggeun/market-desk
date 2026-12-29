# 시장 데이터 계약과 원천 확인

시세·주말·수급의 읽기 경계는 [MarketDataProvider](../backend/market_data.py)다. 초기 PR에서는 고정 시나리오 한 개를 주입한다. 브라우저 개발과 CI에는 공급자 연결과 운영 키가 필요 없다.

## 읽기 API

| 경로 | 계약 |
| --- | --- |
| `GET /api/health` | `{"status":"ok"}`. 계정·구성·원천 상태를 반환하는 별도 필드는 없다. |
| `GET /api/market/overview` | 기준 시각과 지수·관심 종목의 배치. 종목, 시장, 상품 유형, 통화, 표시 단위, 가격, 전일 종가 및 날짜, 등락률, 장 상태, 최근 관측값을 반환한다. 공식 지수 단위는 포인트다. |
| `GET /api/market/weekend?symbol=SOXX` | 마지막 공식 종목, 원천·거래일·시각·가격과 대체 상품, 통화, 기준가, 산식, 적용 구간을 반환한다. 시계열 점에 관측 또는 추정을 표시한다. 합성 시나리오는 공식 종가 × 대체 가격 / 대체 기준가를 사용한다. |
| `GET /api/market/flows?market=KOSPI&date=2026-12-21` | 시장 또는 종목 범위, 거래일, 집계 범위, 단위, 잠정·확정, 누적 구간·세 집단의 시계열을 반환한다. 날짜 생략 시 가짜 원천의 기준 거래일을 사용한다. `symbol` 요청은 범위를 남기고 가짜 원천에서 자료 없음으로 응답한다. |

`source_at`은 거래·발표 등 원천 시각이고 `observed_at`은 이 서비스가 읽은 시각이다. 공급자가 시각을 주지 않으면 원천 시각과 지연을 비워 둔다. 지연은 초, 등락률은 퍼센트, 수급 금액은 원 단위 정수다. 순매수는 양수, 순매도는 음수, 발표된 0은 숫자다. 자료가 빠진 값에는 `null`을 사용한다. 시각은 오프셋이 있는 ISO 8601을 전송하고 화면은 KST로 표시한다. 공식 기준의 거래일은 해당 거래소 달력에 따른다.

장 상태와 신선도는 별도 필드다. 공급자 상태는 `ready`, `retrying`, `source_error`, `unavailable`로 표현할 수 있다. 마지막 정상값을 재사용할 때 원천·관측 시각을 유지하고 원천 상태를 추가한다. 잘못된 입력은 422, 원천이 비활성화된 기본 서버의 시장 API는 503 `market_data_disabled`, 지원 범위 밖 조회는 200과 자료 없음으로 응답한다. 가짜 원천은 고정 응답과 수동 새로고침을 사용한다. 실제 연결에서 장 상태별 갱신/재시도와 배치, 캐시 키 및 보존 시간을 승인 범위와 함께 정한다.

## Trading Desk에서 확인한 범위

| 데이터 | 현재 호출·표시·보존 | Market Desk에서 확인할 권한 |
| --- | --- | --- |
| 시세 | 한투 KIS 체결 WebSocket, 토스 조회, 브로커 제한 상품과 실패 경로의 Yahoo 조회를 사용한다. 시세 캐시 10초, 수집기 공유 값 30초, 분봉 45초, 캔들 기본 30초와 간격별 TTL이 있다. KIS 체결시각과 수신시각을 구분한다. 브로커 캔들 경로는 1분/1일과 최대 200개 기준이 있다. | KIS·토스의 국내·해외 주식, 지수, ETF별 읽기·화면 표시와 지연 권한. Yahoo는 사용 약관 및 재배포 권한을 확인할 후보로 둔다. 두 제품의 REST 한도·동시성·WebSocket 구독과 수집량을 계정 단위로 합산한다. |
| 장외 관측·추정 | Trading Desk는 Binance 무기한 계약과 Hyperliquid HIP-3를 사용한다. 예로 `SAMSUNGUSDT`, `xyz:SMSN`, `xyz:SKHX`가 있다. 종가 또는 NXT 마감 앵커에 계약 수익률을 곱하며 직접 계약이 없을 때 KODEX 200 계열 계약과 베타를 검토한다. 추정 캐시 8초, Binance 마크 배치 5초, 추정 캔들 60초, 계약 목록과 베타 입력 하루다. | Binance·Hyperliquid의 해당 계약 상장, 관측 종류(마크·체결), 시각·봉 한도, 서비스 지역, 표시 및 보존 권한을 확인한다. 공식 종가·대체 가격 간 통화가 다르면 수익률 산식 또는 환율과 기준 시각을 계약에 명시한다. 추정 오차와 적용 기간을 평가하고 근거가 없으면 자료 없음으로 표시한다. |
| 시장 현물 수급 | 코스피·코스닥의 토스 누적 자료를 사용한다. 장중 토스 값을 캐시 60초로 제공하고 1분 스냅숏은 새로 읽는다. 카드의 장중·프리장 조회는 30초다. 파생 세션 스냅숏 기준 최근 60일 장중 데이터를 보존하며 더 오래된 날은 마지막 행을 남긴다. KIS `FHPTJ04030000`은 KRX 정규 주식 범위와 토스 범위의 차이로 비활성화되어 있다. KRX 공개 API는 전 거래일 확정 후보로 본다. | 토스의 KRX·NXT·ETF/ETN 포함 범위와 계정의 공식 이용 권한을 확인한다. KIS KSP/0001·KSQ/1001은 승인 표본의 범위와 단위로 대조한다. KRX는 서비스별 확정 자료 범위와 보존·표시 권한을 확인한다. |
| 종목별 현물 수급 | KIS `FHPTJ04160001`은 KRX 종목 일별 세 집단의 수량·금액을 제공한다. `HHPTJ04160200`은 외국인·기관의 일중 추정 수량을 하루 다섯 구간에 공표한다. 종목 화면에서 필요할 때 읽으며 확정 6시간, 잠정 5분, 장중 60초, 실패 30초의 캐시를 사용한다. | KIS에서 승인된 조회만 사용한다. 해당 장중 API에서 개인 자료가 빠지는 상태와 종목·거래소·수량 또는 금액 단위를 계약에 그대로 반영한다. 날짜와 최종 확정 조건을 검증한다. |

참조 파일은 Trading Desk의 [시세 코드](https://github.com/shindonggeun/trading-desk/blob/develop/backend/desk/prices.py), [API](https://github.com/shindonggeun/trading-desk/blob/develop/backend/desk/api.py), [장외 추정](https://github.com/shindonggeun/trading-desk/blob/develop/docs/estimate-sources.md), [현물 수급과 신선도](https://github.com/shindonggeun/trading-desk/blob/develop/docs/lead-lag.md), [종목 수급](https://github.com/shindonggeun/trading-desk/blob/develop/backend/desk/kis_stock_investors.py), [배포](https://github.com/shindonggeun/trading-desk/blob/develop/docs/deploy.md), [환경 이름](https://github.com/shindonggeun/trading-desk/blob/develop/.env.example)이다. 위 TTL과 보존 기간은 참조 저장소의 구현 기준이다.

## 운영과 후속 이슈

- [#2](https://github.com/shindonggeun/market-desk/issues/2), [#4](https://github.com/shindonggeun/market-desk/issues/4), [#6](https://github.com/shindonggeun/market-desk/issues/6)에서 공급자가 허용하는 데이터와 보존, 화면 표시, 한도 및 오류 정책을 검증한다. 제품 간 공유에 앞서 승인된 읽기 계약, 허용 호출자, 자료 범위와 회수 절차를 정한다.
- [#8](https://github.com/shindonggeun/market-desk/issues/8)에서 앱별 Compose, Jenkins, `market.8llow8llowme.com` DNS·인그레스·인증서, Vault 경로와 앱별 최소 접근 역할을 운영 담당 저장소에 연결한다. 세션 또는 승인된 접근 제어를 검증한 뒤 헬스 외 API를 개방한다.
- 승인 시 설정 이름 후보는 KIS `MARKET_KIS_APP_KEY`·`MARKET_KIS_APP_SECRET`, 토스 `MARKET_TOSS_CLIENT_ID`·`MARKET_TOSS_CLIENT_SECRET`, KRX `MARKET_KRX_API_KEY`다. 배포 이슈에서 공급자별 키 발급·읽기 범위·주체를 확정하고 승인된 이름을 운영 Vault에 등록한다. 가짜 원천은 이 변수들을 참조하지 않는다.
- Trading Desk로 이동할 때는 종목 식별자와 확인된 화면 주소를 사용한다. 세 화면의 상태·출처·기준 시각과 기존 링크를 [Trading Desk #1474](https://github.com/shindonggeun/trading-desk/issues/1474)의 1440px·390px 기준으로 대조한다.
- 주간 예상 범위, 옵션 수급, 관련 종목, 펀드 보유, 공개 대형 포지션은 원천 계약·오차 기준과 계산 근거를 정한 뒤 각각 별도 이슈로 다룬다.
