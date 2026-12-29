import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Chart } from './Chart';
import {
  direction, freshnessText, groups, number, percent, sessionText, signed, time, updateText,
  useResource,
} from './market';
import type { Flows, Market, Overview, Provenance, Quote, Weekend } from './market';
import './style.css';

const tabs = [['prices', '가격'], ['weekend', '주말·휴장'], ['flows', '투자자 수급']] as const;
type Tab = (typeof tabs)[number][0];
const flowScale = (unit: Flows['unit']) => unit === 'KRW' ? 100_000_000 : 1;
const quoteUnit = (quote: Quote) => quote.unit === 'points' ? 'pt' : quote.currency;

function Origin({ origin }: { origin: Provenance }) {
  return <p className="meta">
    {origin.source ?? '원천 없음'} · 기준 {time(origin.source_at)} · 관측 {time(origin.observed_at)} KST
    {origin.delay_seconds ? ' · ' + number.format(origin.delay_seconds / 60) + '분 지연' : ''}
    {updateText[origin.update] ? ' · ' + updateText[origin.update] : ''}
  </p>;
}

function Status({ quote }: { quote: Quote }) {
  return <span className="status">{sessionText[quote.session]} · {freshnessText[quote.provenance.freshness]}</span>;
}

function Price({ quote }: { quote: Quote }) {
  return quote.price === null ? <>—</> : <>{number.format(quote.price)} <small>{quoteUnit(quote)}</small></>;
}

function Trend({ quote }: { quote: Quote }) {
  if (!quote.trend.length) return null;
  const values = quote.trend.map((point) => point.value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  const points = values.map((value, index) =>
    (index * 100 / Math.max(1, values.length - 1)) + ',' + (30 - 25 * (value - low) / range)).join(' ');
  return <svg className={'trend ' + direction(quote.change_percent)} viewBox="0 0 100 36" aria-hidden="true">
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>;
}

function Pulse({ indices, onSelect }: { indices: Quote[]; onSelect: (symbol: string) => void }) {
  return <section aria-label="주요 지표" className="pulse">
    {indices.map((quote) => <button key={quote.symbol} className="metric" onClick={() => onSelect(quote.symbol)}>
      <span className="metric-name">{quote.name}</span>
      <Status quote={quote} />
      <strong><Price quote={quote} /></strong>
      <span className={direction(quote.change_percent)}>{percent(quote.change_percent)}</span>
      <span className="meta">기준 {time(quote.provenance.source_at)} KST</span>
      <Trend quote={quote} />
    </button>)}
  </section>;
}

function Prices({ overview, selected, onSelect }: {
  overview: Overview; selected: Quote; onSelect: (symbol: string) => void;
}) {
  return <section className="panel prices" aria-labelledby="prices-heading">
    <div className="panel-heading"><h2 id="prices-heading">관심 종목 가격판</h2><span>전일 종가 대비</span></div>
    <table>
      <thead><tr><th scope="col">종목</th><th scope="col">가격</th><th scope="col">등락</th><th scope="col" className="wide">출처 · 상태</th></tr></thead>
      <tbody>{overview.watchlist.map((quote) => <tr key={quote.symbol} className={selected.symbol === quote.symbol ? 'selected' : ''}>
        <th scope="row"><button onClick={() => onSelect(quote.symbol)} aria-pressed={selected.symbol === quote.symbol}>
          {quote.name}<span className="meta">{quote.symbol} · {quote.market}</span>
        </button></th>
        <td><Price quote={quote} /></td>
        <td className={direction(quote.change_percent)}>{percent(quote.change_percent)}</td>
        <td className="wide"><Status quote={quote} /><span className="meta">{quote.provenance.source ?? '원천 없음'}</span></td>
      </tr>)}</tbody>
    </table>
    <section className="detail" aria-label="선택 종목 상세">
      <div className="panel-heading"><h3>{selected.name} 가격 흐름</h3><Status quote={selected} /></div>
      <Origin origin={selected.provenance} />
      <p className="meta">전일 종가 {selected.previous_close === null ? '자료 없음' :
        number.format(selected.previous_close) + ' ' + quoteUnit(selected) + ' · ' + selected.previous_close_date}
        {' · 가로축 KST · 세로축 ' + quoteUnit(selected)}</p>
      <Chart label={selected.name + ' 가격 차트'} lines={[{ color: '#1d706b', points: selected.trend }]} />
      {selected.trend.length > 0 && <details><summary>차트 관측값</summary>
        <ul className="points">{selected.trend.map((point) => <li key={point.at}>
          {time(point.at)} · {number.format(point.value)} {quoteUnit(selected)}
        </li>)}</ul>
      </details>}
    </section>
  </section>;
}

function WeekendPanel({ data }: { data?: Weekend }) {
  const baseline = data?.baseline;
  const proxy = data?.proxy;
  const latest = data?.points.at(-1);
  return <section className="panel standalone" aria-labelledby="weekend-heading">
    <div className="panel-heading"><h2 id="weekend-heading">주말·휴장 가격 흐름</h2>
      {data && <span>{data.symbol} · {sessionText[data.session]}</span>}
    </div>
    {data && (baseline ? <>
      <div className="comparison">
        <div><span>공식 종가 · {baseline.trading_date}</span>
          <strong>{number.format(baseline.price)} <small>{baseline.currency}</small></strong>
          <p className="meta">{baseline.source} · {time(baseline.at)} KST</p></div>
        <div><span>{latest?.kind === 'observed' ? '최근 관측값' : '최근 추정치'}</span>
          <strong>{latest ? number.format(latest.value) : '—'} <small>{baseline.currency}</small></strong>
          <p className={direction(data.change_percent)}>{percent(data.change_percent)} · 공식 종가 대비</p></div>
      </div>
      <Origin origin={data.provenance} />
      <p className="meta chart-key">실선 기준가·관측 · 점선 추정 · 가로축 KST · 세로축 {baseline.currency}</p>
      <Chart label={data.symbol + ' 공식 종가와 주말 추정 차트'} detailTime lines={[
        { color: '#526176', points: [{ at: baseline.at, value: baseline.price },
          ...(latest ? [{ at: latest.at, value: baseline.price }] : [])] },
        { color: '#1d706b', points: data.points.filter((point) => point.kind === 'observed') },
        { color: '#a3662d', estimated: true, points: data.points.filter((point) => point.kind === 'estimated') },
      ]} />
      {proxy && <details open><summary>추정 근거</summary><p>
        {proxy.product} · 기준 {number.format(proxy.reference_price)} {proxy.currency} ({time(proxy.reference_at)} KST)<br />
        {proxy.method} · 적용 {time(proxy.starts_at)} ~ {time(proxy.ends_at)} KST
      </p></details>}
    </> : <>
      <p className="empty">자료 없음 · 공식 종가 또는 승인된 장외 근거가 없습니다.</p>
      <Origin origin={data.provenance} />
    </>)}
  </section>;
}

function FlowPanel({ data, market, onMarket, expanded, onExpand }: {
  data?: Flows; market: Market; onMarket: (market: Market) => void;
  expanded?: boolean; onExpand?: () => void;
}) {
  const scale = flowScale(data?.unit ?? null);
  const unit = data?.unit === 'KRW' ? '억원' : data?.unit === 'shares' ? '주' : '—';
  const max = Math.max(1, ...groups.map(({ key }) => Math.abs(data?.cumulative?.[key] ?? 0)));
  return <section className={'panel flows' + (expanded ? ' standalone' : '')} aria-labelledby="flows-heading">
    <div className="panel-heading"><h2 id="flows-heading">투자자 수급</h2>
      <select value={market} onChange={(event) => onMarket(event.target.value as Market)} aria-label="수급 시장">
        <option>KOSPI</option><option>KOSDAQ</option>
      </select></div>
    {data && (data.cumulative ? <>
      <p className="meta">{data.trading_date} · {data.finality === 'final' ? '확정' : '잠정'} · {unit} · {data.coverage}</p>
      <ul className="flow-list">{groups.map(({ key, name, color }) => {
        const value = data.cumulative?.[key] ?? null;
        const size = value === null ? 0 : Math.abs(value) / max * 50;
        return <li key={key}>
          <div className="flow-label"><span>{name}</span><strong>
            {value === null ? '자료 없음' : signed(value / scale) + ' ' + unit}
            {value ? ' · ' + (value > 0 ? '순매수' : '순매도') : ''}
          </strong></div>
          <div className="flow-track" aria-hidden="true"><span style={{
            background: color, width: size + '%', left: (value !== null && value < 0 ? 50 - size : 50) + '%',
          }} /></div>
        </li>;
      })}</ul>
      <p className="meta">← 순매도 · 0 · 순매수 →</p>
      <Origin origin={data.provenance} />
      {expanded && <>
        <p className="meta chart-key">누적 {time(data.from_at)} ~ {time(data.through_at)} KST · 세로축 {unit}</p>
        <Chart label={market + ' 투자자별 누적 순매수 차트'} lines={groups.map(({ key, color }) => ({
          color, points: data.points.flatMap(({ at, [key]: value }) =>
            value === null ? [] : [{ at, value: value / scale }]),
        }))} />
        <p className="legend">{groups.map(({ key, color, name }) => <span key={key}><i style={{ background: color }} />{name}</span>)}</p>
        <details><summary>시간대별 수급 수치</summary>
          <ul className="points">{data.points.map((point) => <li key={point.at}>{time(point.at)} · {groups.map(({ key, name }) =>
            name + ' ' + (point[key] === null ? '자료 없음' : signed(point[key] / scale) + ' ' + unit)
          ).join(' · ')}</li>)}</ul>
        </details>
      </>}
      {onExpand && <button className="link-button" onClick={onExpand}>시간대별 수급 보기 →</button>}
    </> : <p className="empty">수급 자료 없음</p>)}
  </section>;
}

function App() {
  const [tab, setTab] = useState<Tab>('prices');
  const [revision, setRevision] = useState(0);
  const [symbol, setSymbol] = useState('005930');
  const [market, setMarket] = useState<Market>('KOSPI');
  const [flowDate, setFlowDate] = useState('');
  const [weekendSymbol, setWeekendSymbol] = useState('SOXX');
  const overview = useResource<Overview>('/api/market/overview', revision);
  const weekend = useResource<Weekend>(
    tab === 'weekend' ? '/api/market/weekend?' + new URLSearchParams({ symbol: weekendSymbol }) : null, revision,
  );
  const flowQuery = new URLSearchParams({ market });
  if (tab === 'flows' && flowDate) flowQuery.set('date', flowDate);
  const flows = useResource<Flows>(tab !== 'weekend' ? '/api/market/flows?' + flowQuery : null, revision);
  const resources = [overview, weekend, flows];
  const error = resources.some((resource) => resource.error);
  const pending = resources.some((resource) => resource.pending);
  const selected = [...(overview.data?.watchlist ?? []), ...(overview.data?.indices ?? [])]
    .find((quote) => quote.symbol === symbol) ?? overview.data?.watchlist[0];
  const previousFlowDate = overview.data?.indices
    .find((quote) => quote.symbol === market)?.previous_close_date;

  return <>
    <header className="masthead">
      <div className="shell head-row"><span className="brand"><span className="mark" aria-hidden="true">∿</span> Market Desk</span>
        <button className="refresh" onClick={() => setRevision((value) => value + 1)}>새로고침</button></div>
    </header>
    <main className="shell">
      <div className="intro"><div><p className="eyebrow">마켓 데스크</p><h1>시장 현황</h1></div>
        <p className="snapshot"><span>가짜 데이터</span>{overview.data && <> · 스냅숏 {time(overview.data.as_of)} KST</>}</p>
      </div>
      {overview.data && <Pulse indices={overview.data.indices} onSelect={(value) => { setSymbol(value); setTab('prices'); }} />}
      <nav className="navigation" aria-label="시장 데이터 화면">
        {tabs.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </nav>
      <div role="status" className="live-region">
        {pending ? '데이터 확인 중' : error ? '조회 실패 · 마지막 정상값이 있으면 기준 시각과 함께 표시합니다.' : ''}
      </div>
      {tab === 'prices' && <div className="dashboard">
        {overview.data && selected && <Prices overview={overview.data} selected={selected} onSelect={setSymbol} />}
        <aside className="sidebar">
          <FlowPanel data={flows.data} market={market} onMarket={setMarket} onExpand={() => setTab('flows')} />
          <button className="weekend-link" onClick={() => setTab('weekend')}>주말·휴장 가격 흐름 <span aria-hidden="true">→</span></button>
        </aside>
      </div>}
      {tab === 'weekend' && <>
        <div className="picker"><label htmlFor="weekend-symbol">기준 종목</label>
          <select id="weekend-symbol" value={weekendSymbol} onChange={(event) => setWeekendSymbol(event.target.value)}>
            <option>SOXX</option><option value="NDX">NASDAQ 100</option>
          </select></div>
        <WeekendPanel data={weekend.data} />
      </>}
      {tab === 'flows' && <>
        {previousFlowDate && <div className="picker"><label htmlFor="flow-date">거래일</label>
          <select id="flow-date" value={flowDate} onChange={(event) => setFlowDate(event.target.value)}>
            <option value="">기준 거래일</option><option value={previousFlowDate}>{previousFlowDate}</option>
          </select></div>}
        <FlowPanel data={flows.data} market={market} onMarket={setMarket} expanded />
      </>}
    </main>
    <footer className="shell credits">
      <a href="https://www.tradingview.com/">TradingView Lightweight Charts™</a>
      {' · Copyright (с) 2025 TradingView, Inc.'}
    </footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
