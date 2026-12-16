import type { Accent, Appearance } from './types';

export const LS = {
  appearance: 'appearance',
  view: 'ss_view',
  accent: 'ss_accent',
  grid: 'ss_grid',
  showSummary: 'ss_show_summary',
  showSearch: 'ss_show_search',
  mobileTraffic: 'ss_mobile_traffic',
  cardColumns: 'ss_card_columns'
};

export const ACCENTS: readonly Accent[] = ['green', 'cyan', 'blue', 'violet', 'amber', 'rose'];

export const VERSION = __APP_VERSION__;
export const TICK_MS = 3000;
export const POLL_MS = 6000;

export const I18N: Record<string, string> = {
  brandSub: '节点监控面板',
  liveWs: '实时', livePoll: '轮询', liveDead: '已断开', liveIdle: '连接中',
  statOnline: '当前在线', statRegions: '点亮地区', statNet: '网络速率', statTraffic: '流量概览',
  regionUnit: '个地区',
  colNode: '节点', colUsage: '资源使用', colNet: '网络', colInfo: '信息',
  colStatus: '状态', colName: '名称', colOs: '系统', colLocation: '位置',
  colUptime: '在线', colLoad: '负载', colSpeed: '网速', colTraffic: '流量',
  colCore: '核心', colMemory: '内存', colDisk: '硬盘',
  searchPlaceholder: '搜索节点 / 地区 / 系统', all: '全部', ungrouped: '未分组',
  cpu: 'CPU', mem: '内存', disk: '硬盘', swap: 'Swap', load: '负载',
  uptime: '运行', proc: '进程', conn: '连接', traffic: '流量', down: '下行', up: '上行',
  refresh: '刷新', viewToggle: '切换布局', themeToggle: '切换配色', search: '搜索',
  emptyTitle: '没有匹配的节点', emptyDesc: '换个关键词或分组再试试。',
  errTitle: '无法获取节点数据', errDesc: '请确认 Komari 服务可访问，然后重试。', retry: '重试',
  secBilling: '账单信息', secResource: '资源', secTraffic: '流量', secSpecs: '系统信息', secHistory: '历史趋势', secPing: '延迟探测',
  billPrice: '续费价格', billCycle: '计费周期', billExpire: '到期时间', billStatus: '账单状态', billRenew: '续费方式',
  billFree: '免费', billUnset: '未设置', billOneTime: '一次性', billNoCycle: '无周期', billNoLimit: '无到期限制',
  billAutoRenew: '自动续费', billManualRenew: '手动续费', billAutoRenewDesc: '到期自动扣费续期', billManualRenewDesc: '需手动确认续费',
  billMonthly: '月付', billQuarterly: '季付', billSemiAnnual: '半年付', billAnnual: '年付', billMultiYear: '年付',
  billDaysUnit: '天', billDaysLeft: '剩余', billExpiredDays: '已过期', billToday: '今日到期',
  billStateOk: '正常', billStateWarn: '即将到期', billStateUrgent: '临期告警', billStateCrit: '已过期', billStateForever: '永久有效',
  chartCpuMem: 'CPU / 内存', chartNet: '网络速率', chartPing: '延迟趋势',
  cpuUsage: 'CPU 使用率', memUsage: '内存使用', swapUsage: 'Swap 使用', diskUsage: '硬盘使用',
  loadAvg: '系统负载', procCount: '进程数', connCount: '连接数', uptimeLabel: '运行时间',
  downRate: '下行速率', upRate: '上行速率', downTotal: '累计下行', upTotal: '累计上行',
  limit: '流量上限', noData: '暂无数据',
  pingLatest: '最新', pingAvg: '平均', pingLoss: '丢包', pingNone: '该节点暂无 Ping 任务',
  pingGapBreak: '断线断开', pingGapConnect: '断线连线', pingGapHint: '点击切换：遇到丢包或断线时断开折线或连续连接',
  dOs: '系统', dArch: '架构', dVirt: '虚拟化', dKernel: '内核', dCpuModel: 'CPU 型号',
  dCores: '核心', dRegion: '地区', dGroup: '分组', dTags: '标签', dExpire: '到期',
  dPrice: '价格', dNodeId: '节点 ID', dUpdated: '最近上报', never: '永久', close: '关闭',
  last24: '最近 24 小时', last6: '最近 6 小时', loading: '加载中…', refreshed: '已刷新', msUnit: 'ms',
  login: '登录', logout: '退出登录', adminPanel: '管理后台', guest: '访客',
  loginTitle: '管理员登录', loginDesc: '登录后可访问管理后台与受保护的数据。',
  username: '用户名', password: '密码', twoFactor: '两步验证码',
  twoFactorHint: '未开启两步验证可留空。', loginSubmit: '登录', loginBusy: '登录中…',
  loginFailed: '登录失败，请检查用户名或密码。', loginNeed2fa: '请输入两步验证码。',
  loginSuccess: '已登录', logoutSuccess: '已退出登录', loginClose: '关闭登录窗口',
  appearanceSettings: '外观与展示', appearanceMode: '配色模式',
  appearanceSection: '外观', displaySection: '展示',
  displayView: '视图布局', viewList: '列表', viewGrid: '卡片',
  displaySummary: '显示顶部总览', displaySearch: '显示搜索与分组栏',
  displayMobileTraffic: '移动端显示流量', displayCardColumns: '卡片展示',
  cardCompact: '紧凑', cardStandard: '标准', cardWide: '宽松',
  appearanceLight: '浅色', appearanceDark: '深色', appearanceSystem: '跟随系统',
  appearanceAccent: '强调色', appearanceGrid: '背景网格纹理',
  appearanceReset: '恢复默认', appearanceResetDone: '已恢复站点默认设置',
  accentGreen: '绿色', accentCyan: '青色', accentBlue: '蓝色',
  accentViolet: '紫色', accentAmber: '琥珀', accentRose: '玫瑰',
  summaryLabel: '总览',
  backToTop: '回到顶部'
};

export function t(key: string): string {
  return I18N[key] != null ? I18N[key] : key;
}

export function num(v: any): number {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
export function splitBytes(v: any): [string, string] {
  let value = num(v);
  if (value <= 0) return ['0', 'B'];
  let i = 0;
  while (value >= 1024 && i < UNITS.length - 1) { value /= 1024; i++; }
  const d = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return [value.toFixed(d), UNITS[i]];
}
export function fmtBytes(v: any): string {
  const p = splitBytes(v);
  return p[0] + ' ' + p[1];
}
export function compactBytes(v: any): string {
  const p = splitBytes(v);
  return p[0] + (p[1] === 'B' ? 'B' : p[1].charAt(0));
}
export function fmtSpeed(v: any): string { return fmtBytes(v) + '/s'; }

export function fmtUptime(sec: any): string {
  const s = Math.max(0, Math.floor(num(sec)));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d) return d + 'd ' + h + 'h';
  if (h) return h + 'h ' + m + 'm';
  if (m) return m + 'm';
  return s + 's';
}
export function fmtUptimeShort(sec: any): string {
  const s = Math.max(0, Math.floor(num(sec)));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d) return d + ' 天';
  if (h) return h + ' 小时';
  if (m) return m + ' 分钟';
  return s + ' 秒';
}

export function pct(used: any, total: any): number {
  const u = num(used), a = num(total);
  return a > 0 ? clamp((u / a) * 100, 0, 100) : 0;
}
export function level(p: number): string { return p >= 88 ? 'crit' : p >= 65 ? 'warn' : 'ok'; }

const OS_HINTS: [string, string][] = [
  ['debian', 'Debian'], ['ubuntu', 'Ubuntu'], ['centos', 'CentOS'], ['alpine', 'Alpine Linux'],
  ['armbian', 'Armbian'], ['rocky', 'Rocky'], ['alma', 'AlmaLinux'], ['fedora', 'Fedora'], ['arch', 'Arch'],
  ['opensuse', 'openSUSE'], ['suse', 'SUSE'], ['windows', 'Windows'], ['darwin', 'macOS'],
  ['macos', 'macOS'], ['freebsd', 'FreeBSD'], ['openwrt', 'OpenWrt'], ['synology', 'DSM']
];
const osShortCache = new Map<string, string>();
export function osShort(os: any): string {
  const s = String(os || '').trim();
  if (!s) return '';
  const hit = osShortCache.get(s);
  if (hit !== undefined) return hit;
  const low = s.toLowerCase();
  let label = '';
  for (const [needle, value] of OS_HINTS) {
    if (low.indexOf(needle) !== -1) { label = value; break; }
  }
  if (!label) label = s.split(/[\s/]+/)[0].slice(0, 14);
  osShortCache.set(s, label);
  return label;
}

export function pad2(n: number): string { return n < 10 ? '0' + n : '' + n; }
export function clockOf(d?: Date): string {
  const date = d || new Date();
  return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
}
export function hhmm(ts: number): string {
  const d = new Date(ts);
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

export function isLightSystem(): boolean {
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
}

export function effectiveTheme(value: string): 'light' | 'dark' {
  if (value === 'system') return isLightSystem() ? 'light' : 'dark';
  return value === 'light' ? 'light' : 'dark';
}

export function normalizeAppearance(value: any, fallback: Appearance = 'light'): Appearance {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return v === 'light' || v === 'dark' || v === 'system' ? v : fallback;
}

export function normalizeAccent(value: any, fallback: Accent = 'green'): Accent {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return (ACCENTS as readonly string[]).indexOf(v) !== -1 ? (v as Accent) : fallback;
}

const THEME_COLOR = { light: '#f4f5f7', dark: '#0f1216' };

export function applyAppearance(value: string): void {
  const root = document.documentElement;
  const theme = effectiveTheme(value);
  if (root.dataset.theme !== theme) root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  const color = theme === 'light' ? THEME_COLOR.light : THEME_COLOR.dark;
  if (meta && meta.getAttribute('content') !== color) meta.setAttribute('content', color);
}
export function applyAccent(value: string): void {
  const root = document.documentElement;
  const accent = normalizeAccent(value);
  if (root.dataset.accent !== accent) root.dataset.accent = accent;
}

const COMPACT_CURRENCIES = new Set(['$', '¥', '￥', '€', '£', '₽', '₩', '₹', '฿', '₫', '₱', '₺', '₴', '₪', 'NT$', 'HK$', 'US$', 'CA$', 'A$', 'S$', 'R$']);

export function parseNodeTags(raw?: string | null): string[] {
  if (!raw) return [];
  return String(raw)
    .split(/[;,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatCompactPrice(price?: number | null, currency?: string | null, cycle?: number | null): string {
  if (price == null || !isFinite(Number(price))) return '';
  const p = Number(price);
  if (p <= 0) return '免费';
  const cur = (currency || '').trim();
  const amount = Number.isInteger(p) ? String(p) : p.toFixed(2).replace(/\.?0+$/, '');
  const money = !cur ? amount : COMPACT_CURRENCIES.has(cur) ? `${cur}${amount}` : `${amount} ${cur}`;
  const c = num(cycle);
  if (c === 30 || c === 31) return `${money}/月`;
  if (c === 90 || c === 92) return `${money}/季`;
  if (c === 180 || c === 182 || c === 183) return `${money}/半年`;
  if (c === 365 || c === 366) return `${money}/年`;
  if (c > 366 && c % 365 === 0) return `${money}/${c / 365}年`;
  if (c > 0) return `${money}/${c}天`;
  return money;
}

export function formatCompactExpire(expiredAt?: string | null): { text: string; tone: 'ok' | 'warn' | 'crit' } {
  if (!expiredAt) return { text: '长期', tone: 'ok' };
  const s = String(expiredAt).trim();
  if (!s) return { text: '长期', tone: 'ok' };
  const ts = Date.parse(s);
  if (!isFinite(ts)) return { text: '长期', tone: 'ok' };
  const year = new Date(ts).getUTCFullYear();
  if (year < 1970 || year >= 2100) return { text: '长期', tone: 'ok' };
  const diffDays = Math.ceil((ts - Date.now()) / 86400000);
  if (diffDays < 0) return { text: '已过期', tone: 'crit' };
  if (diffDays === 0) return { text: '今日到期', tone: 'crit' };
  if (diffDays <= 7) return { text: `${diffDays} 天`, tone: 'crit' };
  if (diffDays <= 30) return { text: `${diffDays} 天`, tone: 'warn' };
  return { text: `${diffDays} 天`, tone: 'ok' };
}
