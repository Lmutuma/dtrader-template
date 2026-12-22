export type TCondition = {
    id: string;
    lookback: number;
    pattern: string;
    trade: string;
    operator: string;
    percent: number;
};

export type TSignalForgeCard = {
    id: string;
    kind: string;
    title: string;
    accent: string;
    icon: string;
    pinned: boolean;
    visible: boolean;
    symbol: string;
    ticks: number;
    stake: number;
    barrier: number;
    reanalyze: string;
    running: boolean;
    conditions: TCondition[];
};

const STORAGE_KEY = 'signalforge_cards_v1';

export const DEFAULT_CARDS: TSignalForgeCard[] = [
    {
        id: 'eo-digits',
        kind: 'even_odd_digits',
        title: 'Even/Odd (Digits)',
        accent: '#22c55e',
        icon: 'EO',
        pinned: true,
        visible: true,
        symbol: 'R_100',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 5, pattern: 'Even', trade: 'Even', operator: '≥', percent: 60 }],
    },
    {
        id: 'eo-pct',
        kind: 'even_odd_pct',
        title: 'Even/Odd (Percentages)',
        accent: '#22c55e',
        icon: '%',
        pinned: false,
        visible: true,
        symbol: 'R_100',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 50, pattern: 'Even', trade: 'Even', operator: '≥', percent: 60 }],
    },
    {
        id: 'ou-digits',
        kind: 'over_under_digits',
        title: 'Over/Under (Digits)',
        accent: '#3b82f6',
        icon: 'OU',
        pinned: true,
        visible: true,
        symbol: 'R_50',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 10, pattern: 'Over', trade: 'Over', operator: '≥', percent: 60 }],
    },
    {
        id: 'ou-pct',
        kind: 'over_under_pct',
        title: 'Over/Under (Percentages)',
        accent: '#3b82f6',
        icon: '‰',
        pinned: false,
        visible: true,
        symbol: 'R_50',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 50, pattern: 'Over', trade: 'Over', operator: '≥', percent: 60 }],
    },
    {
        id: 'rise-fall',
        kind: 'rise_fall',
        title: 'Rise / Fall',
        accent: '#8b5cf6',
        icon: 'RF',
        pinned: false,
        visible: true,
        symbol: 'R_25',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 5, pattern: 'Rise', trade: 'Rise', operator: '≥', percent: 60 }],
    },
    {
        id: 'matches',
        kind: 'matches',
        title: 'Matches / Differs',
        accent: '#f97316',
        icon: 'MD',
        pinned: false,
        visible: true,
        symbol: 'R_25',
        ticks: 1,
        stake: 0.5,
        barrier: 5,
        reanalyze: 'every_trade',
        running: false,
        conditions: [{ id: 'c1', lookback: 5, pattern: 'Differ', trade: 'Differ', operator: '≥', percent: 60 }],
    },
];

export const loadCards = (): TSignalForgeCard[] => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_CARDS;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CARDS;
        // Backfill barrier if undefined (older cards may be missing it)
        return parsed.map((card: TSignalForgeCard) => ({
            ...card,
            barrier: card.barrier ?? 5,
        }));
    } catch {
        return DEFAULT_CARDS;
    }
};

export const saveCards = (cards: TSignalForgeCard[]): void => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
        /* ignore quota errors */
    }
};

export const newCard = (): TSignalForgeCard => ({
    id: `card-${Date.now()}`,
    kind: 'rise_fall',
    title: 'New Strategy',
    accent: '#3b82f6',
    icon: 'NS',
    pinned: false,
    visible: true,
    symbol: 'R_100',
    ticks: 1,
    stake: 0.5,
    barrier: 5,
    reanalyze: 'every_trade',
    running: false,
    conditions: [{ id: 'c1', lookback: 5, pattern: 'Rise', trade: 'Rise', operator: '≥', percent: 60 }],
});
