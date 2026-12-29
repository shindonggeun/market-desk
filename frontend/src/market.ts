import { useEffect, useState } from 'react';

export type Market = 'KOSPI' | 'KOSDAQ';
type Session = 'open' | 'closed' | 'holiday';
type Freshness = 'live' | 'delayed' | 'estimated' | 'unknown' | 'unavailable';

export const sessionText: Record<Session, string> = {
  open: '장중', closed: '장마감', holiday: '휴장',
};
export const freshnessText: Record<Freshness, string> = {
  live: '실시간', delayed: '지연', estimated: '추정', unknown: '지연 미확인', unavailable: '자료 없음',
};
export const updateText = {
  ready: '', retrying: '원천 재시도 중', source_error: '원천 오류', unavailable: '',
};

export interface Provenance {
  source: string | null;
  source_at: string | null;
  observed_at: string;
  freshness: Freshness;
  delay_seconds: number | null;
  update: keyof typeof updateText;
}

export interface Point { at: string; value: number }

export interface Quote {
  symbol: string;
  name: string;
  market: string;
  currency: string | null;
  unit: 'currency' | 'points';
  price: number | null;
  previous_close: number | null;
  previous_close_date: string | null;
  change_percent: number | null;
  session: Session;
  provenance: Provenance;
  trend: Point[];
}

export interface Overview {
  as_of: string;
  indices: Quote[];
  watchlist: Quote[];
}

export interface Weekend {
  symbol: string;
  session: Session;
  baseline: {
    symbol: string; market: string; trading_date: string; at: string;
    price: number; currency: string; source: string;
  } | null;
  proxy: {
    product: string; currency: string; reference_price: number; reference_at: string;
    starts_at: string; ends_at: string; method: string;
  } | null;
  provenance: Provenance;
  points: (Point & { kind: 'observed' | 'estimated' })[];
  change_percent: number | null;
}

export const groups = [
  { key: 'individual', name: '개인', color: '#1d706b' },
  { key: 'institution', name: '기관', color: '#b2692d' },
  { key: 'foreign', name: '외국인', color: '#5266ad' },
] as const;

export type Investors = Record<(typeof groups)[number]['key'], number | null>;

export interface Flows {
  market: Market;
  trading_date: string;
  coverage: string | null;
  unit: 'KRW' | 'shares' | null;
  finality: 'provisional' | 'final' | null;
  from_at: string | null;
  through_at: string | null;
  provenance: Provenance;
  cumulative: Investors | null;
  points: (Investors & { at: string })[];
}

export const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const timeOnly = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export const time = (date: string | null) => date ? dateTime.format(new Date(date)) : '미확인';
export const clockTime = (date: string) => timeOnly.format(new Date(date));
export const signed = (value: number) => (value > 0 ? '+' : '') + number.format(value);
export const percent = (value: number | null) => value === null ? '—' : signed(value) + '%';
export const direction = (value: number | null) =>
  value === null || value === 0 ? 'flat' : value > 0 ? 'positive' : 'negative';

type Resource<T> = { url: string; revision: number; data?: T; error?: boolean };

export function useResource<T>(url: string | null, revision: number) {
  const [result, setResult] = useState<Resource<T>>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    async function load(endpoint: string) {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const data: T = await response.json();
        if (!controller.signal.aborted) setResult({ url: endpoint, revision, data });
      } catch {
        if (controller.signal.aborted) return;
        setResult((previous) => ({
          url: endpoint, revision, error: true,
          data: previous?.url === endpoint ? previous.data : undefined,
        }));
      }
    }
    void load(url);
    return () => controller.abort();
  }, [url, revision]);

  const current = result?.url === url ? result : undefined;
  const pending = Boolean(url) && current?.revision !== revision;
  return { data: current?.data, error: !pending && current?.error, pending };
}
