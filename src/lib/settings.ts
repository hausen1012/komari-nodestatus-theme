import type { CardDensity, ThemeConfig } from './types';

export const CARD_DENSITY_WIDTH: Record<CardDensity, number> = {
  compact: 280,
  standard: 340,
  wide: 440
};

export function resolveCardDensity(value: any, fallback: CardDensity = 'standard'): CardDensity {
  if (typeof value === 'string') {
    const low = value.trim().toLowerCase();
    if (low === 'compact' || low === 'standard' || low === 'wide') return low;
    const n = Number(low);
    if (isFinite(n) && n > 0) {
      return n <= 305 ? 'compact' : n >= 400 ? 'wide' : 'standard';
    }
  } else if (typeof value === 'number' && isFinite(value) && value > 0) {
    return value <= 305 ? 'compact' : value >= 400 ? 'wide' : 'standard';
  }
  return fallback;
}

export const DEFAULTS: ThemeConfig = {
  default_appearance: 'light',
  accent: 'green',
  background_grid: false,
  default_view: 'list',
  show_summary: true,
  show_search: true,
  mobile_show_traffic: true,
  card_columns: 'standard',
  brand_icon: '',
  brand_title: 'NODE STATUS',
  brand_subtitle: '节点监控面板'
};

export function asBool(value: any, fallback: boolean): boolean {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const s = String(value).trim().toLowerCase();
  if (s === 'true' || s === '1' || s === 'on' || s === 'yes') return true;
  if (s === 'false' || s === '0' || s === 'off' || s === 'no') return false;
  return fallback;
}

export function normalizeSettings(data: any): Record<string, any> {
  let raw = data || {};
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { raw = {}; }
  }
  if (!raw || typeof raw !== 'object') raw = {};

  let found = false;
  let candidate = raw.theme_settings !== undefined ? raw.theme_settings : raw.settings;
  if (typeof candidate === 'string') {
    try { candidate = JSON.parse(candidate); } catch { candidate = null; }
  }
  if (candidate && typeof candidate === 'object') { raw = candidate; found = true; }

  if (!found || raw.theme_settings) {
    const themeName = raw.theme || raw.theme_short || raw.short;
    if (themeName && raw[themeName] && typeof raw[themeName] === 'object' && !Array.isArray(raw[themeName])) {
      raw = raw[themeName];
      found = true;
    }
  }
  if (raw && raw.theme_settings && typeof raw.theme_settings === 'object') raw = raw.theme_settings;
  return raw;
}

export function resolveConfig(publicData: any): ThemeConfig {
  const settings = normalizeSettings(publicData);
  const cfg: ThemeConfig = Object.assign({}, DEFAULTS, settings);
  cfg.background_grid = asBool(cfg.background_grid, DEFAULTS.background_grid);
  cfg.show_summary = asBool(cfg.show_summary, DEFAULTS.show_summary);
  cfg.show_search = asBool(cfg.show_search, DEFAULTS.show_search);
  cfg.mobile_show_traffic = asBool(cfg.mobile_show_traffic, DEFAULTS.mobile_show_traffic);
  if (typeof cfg.default_view === 'string') cfg.default_view = cfg.default_view.trim().toLowerCase();
  if (typeof cfg.default_appearance === 'string') cfg.default_appearance = cfg.default_appearance.trim().toLowerCase();
  if (typeof cfg.accent === 'string') cfg.accent = cfg.accent.trim().toLowerCase();
  cfg.card_columns = resolveCardDensity(cfg.card_columns, DEFAULTS.card_columns);
  cfg.brand_icon = typeof cfg.brand_icon === 'string' ? cfg.brand_icon.trim() : DEFAULTS.brand_icon;
  cfg.brand_title = typeof cfg.brand_title === 'string' && cfg.brand_title.trim() ? cfg.brand_title.trim() : DEFAULTS.brand_title;
  cfg.brand_subtitle = typeof cfg.brand_subtitle === 'string' ? cfg.brand_subtitle.trim() : DEFAULTS.brand_subtitle;
  return cfg;
}

export function applyConfigToDom(
  cfg: ThemeConfig,
  view: string,
  overrides?: { backgroundGrid?: boolean; mobileShowTraffic?: boolean; cardColumns?: CardDensity }
): void {
  const gridOn = overrides?.backgroundGrid !== undefined ? overrides.backgroundGrid : cfg.background_grid !== false;
  const mobileTrafficOn = overrides?.mobileShowTraffic !== undefined ? overrides.mobileShowTraffic : cfg.mobile_show_traffic !== false;
  const density = resolveCardDensity(overrides?.cardColumns !== undefined ? overrides.cardColumns : cfg.card_columns);
  const cardMin = CARD_DENSITY_WIDTH[density] + 'px';
  const root = document.documentElement;
  const ds = root.dataset;
  const nextView = view === 'grid' ? 'grid' : 'list';
  if (ds.view !== nextView) ds.view = nextView;
  const nextGrid = gridOn ? 'on' : 'off';
  if (ds.grid !== nextGrid) ds.grid = nextGrid;
  const nextMobile = mobileTrafficOn ? 'on' : 'off';
  if (ds.mobileTraffic !== nextMobile) ds.mobileTraffic = nextMobile;
  if (ds.cardDensity !== density) ds.cardDensity = density;
  if (root.style.getPropertyValue('--card-min') !== cardMin) {
    root.style.setProperty('--card-min', cardMin);
  }
}
