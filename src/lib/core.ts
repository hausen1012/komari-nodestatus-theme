import type { Lang } from './types';

export const LS = {
  appearance: 'appearance',
  language: 'language',
  view: 'ss_view',
  accent: 'ss_accent'
};

export const VERSION = '1.0.5';
export const TICK_MS = 3000;
export const POLL_MS = 6000;

export const I18N: Record<string, Record<string, string>> = {
  'zh-CN': {
    brandSub: '节点监控面板',
    liveWs: '实时', livePoll: '轮询', liveDead: '已断开', liveIdle: '连接中',
    statOnline: '在线节点', statCpu: '平均 CPU', statNet: '当前速率', statTraffic: '累计流量',
    nOffline: '{n} 个离线', allOnline: '全部在线', peak: '峰值 {v}',
    colNode: '节点', colUsage: '资源使用', colNet: '网络', colInfo: '信息',
    colStatus: '状态', colName: '名称', colOs: '系统', colLocation: '位置',
    colUptime: '在线', colLoad: '负载', colSpeed: '网速', colTraffic: '流量',
    colCore: '核心', colMemory: '内存', colDisk: '硬盘',
    searchPlaceholder: '搜索节点 / 地区 / 系统', all: '全部', ungrouped: '未分组',
    cpu: 'CPU', mem: '内存', disk: '硬盘', swap: 'Swap', load: '负载',
    uptime: '运行', proc: '进程', conn: '连接', traffic: '流量', down: '下行', up: '上行',
    refresh: '刷新', viewToggle: '切换布局', themeToggle: '切换配色', langToggle: '切换语言', search: '搜索',
    emptyTitle: '没有匹配的节点', emptyDesc: '换个关键词或分组再试试。',
    errTitle: '无法获取节点数据', errDesc: '请确认 Komari 服务可访问，然后重试。', retry: '重试',
    secResource: '资源', secTraffic: '流量', secSpecs: '系统信息', secHistory: '历史趋势', secPing: '延迟探测',
    chartCpuMem: 'CPU / 内存', chartNet: '网络速率',
    cpuUsage: 'CPU 使用率', memUsage: '内存使用', swapUsage: 'Swap 使用', diskUsage: '硬盘使用',
    loadAvg: '系统负载', procCount: '进程数', connCount: '连接数', uptimeLabel: '运行时间',
    downRate: '下行速率', upRate: '上行速率', downTotal: '累计下行', upTotal: '累计上行',
    limit: '流量上限', noData: '暂无数据',
    pingLatest: '最新', pingAvg: '平均', pingLoss: '丢包', pingNone: '该节点暂无 Ping 任务',
    dOs: '系统', dArch: '架构', dVirt: '虚拟化', dKernel: '内核', dCpuModel: 'CPU 型号',
    dCores: '核心', dRegion: '地区', dGroup: '分组', dTags: '标签', dExpire: '到期',
    dPrice: '价格', dNodeId: '节点 ID', dUpdated: '最近上报', never: '永久', close: '关闭',
    last24: '最近 24 小时', loading: '加载中…', refreshed: '已刷新', msUnit: 'ms',
    login: '登录', logout: '退出登录', adminPanel: '管理后台', guest: '访客',
    loginTitle: '管理员登录', loginDesc: '登录后可访问管理后台与受保护的数据。',
    username: '用户名', password: '密码', twoFactor: '两步验证码',
    twoFactorHint: '未开启两步验证可留空。', loginSubmit: '登录', loginBusy: '登录中…',
    loginFailed: '登录失败，请检查用户名或密码。', loginNeed2fa: '请输入两步验证码。',
    loginSuccess: '已登录', logoutSuccess: '已退出登录', loginClose: '关闭登录窗口'
  },
  en: {
    brandSub: 'Node Monitor',
    liveWs: 'Live', livePoll: 'Polling', liveDead: 'Offline', liveIdle: 'Connecting',
    statOnline: 'Nodes online', statCpu: 'Avg CPU', statNet: 'Live rate', statTraffic: 'Total traffic',
    nOffline: '{n} offline', allOnline: 'All online', peak: 'peak {v}',
    colNode: 'Node', colUsage: 'Usage', colNet: 'Network', colInfo: 'Details',
    colStatus: 'Status', colName: 'Name', colOs: 'OS', colLocation: 'Location',
    colUptime: 'Uptime', colLoad: 'Load', colSpeed: 'Net', colTraffic: 'Traffic',
    colCore: 'CPU', colMemory: 'Memory', colDisk: 'Disk',
    searchPlaceholder: 'Search node / region / OS', all: 'All', ungrouped: 'Ungrouped',
    cpu: 'CPU', mem: 'MEM', disk: 'DISK', swap: 'SWAP', load: 'LOAD',
    uptime: 'UPTIME', proc: 'PROC', conn: 'CONN', traffic: 'TRAFFIC', down: 'Down', up: 'Up',
    refresh: 'Refresh', viewToggle: 'Toggle layout', themeToggle: 'Toggle appearance',
    langToggle: 'Switch language', search: 'Search',
    emptyTitle: 'No matching nodes', emptyDesc: 'Try another keyword or group.',
    errTitle: 'Unable to load nodes', errDesc: 'Make sure the Komari server is reachable, then retry.', retry: 'Retry',
    secResource: 'Resources', secTraffic: 'Traffic', secSpecs: 'System', secHistory: 'History', secPing: 'Latency',
    chartCpuMem: 'CPU / MEM', chartNet: 'Network rate',
    cpuUsage: 'CPU usage', memUsage: 'Memory', swapUsage: 'Swap', diskUsage: 'Disk',
    loadAvg: 'Load average', procCount: 'Processes', connCount: 'Connections', uptimeLabel: 'Uptime',
    downRate: 'Down rate', upRate: 'Up rate', downTotal: 'Total down', upTotal: 'Total up',
    limit: 'Traffic limit', noData: 'No data',
    pingLatest: 'last', pingAvg: 'avg', pingLoss: 'loss', pingNone: 'No ping task for this node',
    dOs: 'OS', dArch: 'Arch', dVirt: 'Virt', dKernel: 'Kernel', dCpuModel: 'CPU',
    dCores: 'Cores', dRegion: 'Region', dGroup: 'Group', dTags: 'Tags', dExpire: 'Expires',
    dPrice: 'Price', dNodeId: 'Node ID', dUpdated: 'Updated', never: 'never', close: 'Close',
    last24: 'Last 24 hours', loading: 'Loading…', refreshed: 'Refreshed', msUnit: 'ms',
    login: 'Sign in', logout: 'Sign out', adminPanel: 'Admin', guest: 'Guest',
    loginTitle: 'Admin sign in', loginDesc: 'Sign in to reach the admin panel and protected data.',
    username: 'Username', password: 'Password', twoFactor: '2FA code',
    twoFactorHint: 'Leave empty if two-factor is disabled.', loginSubmit: 'Sign in', loginBusy: 'Signing in…',
    loginFailed: 'Sign in failed, check your credentials.', loginNeed2fa: 'Two-factor code required.',
    loginSuccess: 'Signed in', logoutSuccess: 'Signed out', loginClose: 'Close sign-in dialog'
  }
};

let currentLang: Lang = 'zh-CN';
export function setI18nLang(lang: Lang) {
  currentLang = lang === 'en' ? 'en' : 'zh-CN';
  document.documentElement.lang = currentLang;
}
export function getI18nLang(): Lang { return currentLang; }

export function t(key: string): string {
  const pack = I18N[currentLang] || I18N.en;
  return pack[key] != null ? pack[key] : (I18N.en[key] != null ? I18N.en[key] : key);
}
export function tf(key: string, vars: Record<string, any>): string {
  let s = t(key);
  Object.keys(vars || {}).forEach((k) => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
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
  const zh = currentLang === 'zh-CN';
  if (d) return d + (zh ? ' 天' : 'd');
  if (h) return h + (zh ? ' 小时' : 'h');
  if (m) return m + (zh ? ' 分钟' : 'm');
  return s + (zh ? ' 秒' : 's');
}

export function pct(used: any, total: any): number {
  const u = num(used), a = num(total);
  return a > 0 ? clamp((u / a) * 100, 0, 100) : 0;
}
export function level(p: number): string { return p >= 88 ? 'crit' : p >= 65 ? 'warn' : 'ok'; }

export function flagOf(region: any): string {
  const r = String(region || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(r)) return '';
  return String.fromCodePoint.apply(null, r.split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65) as any);
}

const OS_HINTS: [string, string][] = [
  ['debian', 'Debian'], ['ubuntu', 'Ubuntu'], ['centos', 'CentOS'], ['alpine', 'Alpine Linux'],
  ['armbian', 'Armbian'], ['rocky', 'Rocky'], ['alma', 'AlmaLinux'], ['fedora', 'Fedora'], ['arch', 'Arch'],
  ['opensuse', 'openSUSE'], ['suse', 'SUSE'], ['windows', 'Windows'], ['darwin', 'macOS'],
  ['macos', 'macOS'], ['freebsd', 'FreeBSD'], ['openwrt', 'OpenWrt'], ['synology', 'DSM']
];
export function osShort(os: any): string {
  const s = String(os || '').trim();
  if (!s) return '';
  const low = s.toLowerCase();
  for (const [needle, label] of OS_HINTS) if (low.indexOf(needle) !== -1) return label;
  return s.split(/[\s/]+/)[0].slice(0, 14);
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

export function effectiveTheme(value: string): 'light' | 'dark' {
  if (value === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return value === 'light' ? 'light' : 'dark';
}

export function applyAppearance(value: string): void {
  document.documentElement.dataset.theme = effectiveTheme(value);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectiveTheme(value) === 'light' ? '#eef1f4' : '#07080a');
}
export function applyAccent(value: string): void {
  const allow = ['green', 'cyan', 'blue', 'violet', 'amber', 'rose'];
  document.documentElement.dataset.accent = allow.indexOf(value) === -1 ? 'green' : value;
}
