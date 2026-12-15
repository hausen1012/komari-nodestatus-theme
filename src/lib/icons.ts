// 资源运行在主题的 dist 目录下（由 public/ 原样复制），这里通过当前模块 URL
// 推导出主题根目录，避免把 258 个国旗 / 19 个系统图标的 URL 全部打进主包。
function moduleBase(): string {
  const url = import.meta.url;
  const cut = url.lastIndexOf('/');
  return cut > 0 ? url.slice(0, cut + 1) : '';
}

const ASSET_ROOT = import.meta.env.DEV
  ? '/'
  : moduleBase().replace(/assets\/$/, '');
const FLAG_BASE = ASSET_ROOT + 'flags/';
const OS_BASE = ASSET_ROOT + 'os/';

const FLAG_CODES = 'AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CP CR CU CV CW CX CY CZ DE DG DJ DK DM DO DZ EA EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM UN US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW';

const RI_A = 0x1f1e6;
const RI_Z = 0x1f1ff;

const regionCodeCache = new Map<string, string>();
const regionLabelCache = new Map<string, string>();
const flagUrlCache = new Map<string, string>();
const osIconCache = new Map<string, string>();

/** 把地区字段统一成两位国家代码：兼容 "CN"、"cn" 以及 "🇨🇳" 这类国旗 emoji */
export function regionCode(region?: string): string {
  const raw = String(region || '').trim();
  if (!raw) return '';
  const hit = regionCodeCache.get(raw);
  if (hit !== undefined) return hit;

  let code = '';
  const plain = raw.toUpperCase();
  if (/^[A-Z]{2}$/.test(plain)) {
    code = plain;
  } else {
    const ris: number[] = [];
    for (const ch of raw) {
      const cp = ch.codePointAt(0) || 0;
      if (cp >= RI_A && cp <= RI_Z) ris.push(cp);
    }
    if (ris.length >= 2) {
      code = String.fromCharCode(ris[0] - RI_A + 65, ris[1] - RI_A + 65);
    }
  }
  regionCodeCache.set(raw, code);
  return code;
}

/** 地区展示文本：有国家代码时用代码，否则回退原始文本 */
export function regionLabel(region?: string): string {
  const raw = String(region || '').trim();
  if (!raw) return '';
  const hit = regionLabelCache.get(raw);
  if (hit !== undefined) return hit;
  const label = regionCode(raw) || raw;
  regionLabelCache.set(raw, label);
  return label;
}

export function flagUrl(region?: string): string {
  const code = regionCode(region);
  if (!code) return '';
  const hit = flagUrlCache.get(code);
  if (hit !== undefined) return hit;
  const url = FLAG_CODES.includes(code) ? FLAG_BASE + code + '.svg' : '';
  flagUrlCache.set(code, url);
  return url;
}

const OS_FILES: [RegExp, string][] = [
  [/alpine/, 'os-alpine.webp'],
  [/armbian/, 'os-armbian.svg'],
  [/debian/, 'os-debian.svg'],
  [/ubuntu/, 'os-ubuntu.svg'],
  [/centos|redhat|rocky|alma|fedora/, 'os-centos.svg'],
  [/opensuse|suse/, 'os-opensuse.svg'],
  [/arch|aosc|manjaro|gentoo|nix/, 'os-arch.svg'],
  [/windows/, 'os-windows.svg'],
  [/macos|apple|darwin/, 'os-macos.svg'],
  [/freebsd|openbsd|netbsd/, 'os-freebsd.svg'],
  [/openwrt|huawei|istore|astar/, 'os-openwrt.svg'],
  [/synology|qnap|unraid/, 'os-qnap.svg'],
  [/mint/, 'os-mint.svg']
];

export function osIconUrl(os?: string): string {
  const raw = String(os || '');
  const key = raw.toLowerCase();
  const hit = osIconCache.get(key);
  if (hit !== undefined) return hit;
  let file = 'linux.svg';
  for (const [re, name] of OS_FILES) {
    if (re.test(key)) { file = name; break; }
  }
  const url = OS_BASE + file;
  osIconCache.set(key, url);
  return url;
}
