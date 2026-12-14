const flagAssets = import.meta.glob('../assets/flags/*.svg', {
  eager: true, query: '?url', import: 'default'
}) as Record<string, string>;

const osAssets = import.meta.glob('../assets/os/*', {
  eager: true, query: '?url', import: 'default'
}) as Record<string, string>;

function assetUrl(map: Record<string, string>, file: string): string {
  const key = Object.keys(map).find((k) => k.endsWith('/' + file));
  return key ? map[key] : '';
}

const RI_A = 0x1f1e6;
const RI_Z = 0x1f1ff;

/** 把地区字段统一成两位国家代码：兼容 "CN"、"cn" 以及 "🇨🇳" 这类国旗 emoji */
export function regionCode(region?: string): string {
  const raw = String(region || '').trim();
  if (!raw) return '';
  const plain = raw.toUpperCase();
  if (/^[A-Z]{2}$/.test(plain)) return plain;
  const ris = Array.from(raw)
    .map((ch) => ch.codePointAt(0) || 0)
    .filter((cp) => cp >= RI_A && cp <= RI_Z);
  if (ris.length >= 2) {
    return String.fromCharCode(ris[0] - RI_A + 65, ris[1] - RI_A + 65);
  }
  return '';
}

/** 地区展示文本：有国家代码时用代码，否则回退原始文本 */
export function regionLabel(region?: string): string {
  const code = regionCode(region);
  return code || String(region || '').trim();
}

export function flagUrl(region?: string): string {
  const code = regionCode(region);
  return code ? assetUrl(flagAssets, code + '.svg') : '';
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
  const raw = String(os || '').toLowerCase();
  const hit = OS_FILES.find(([re]) => re.test(raw));
  return assetUrl(osAssets, hit ? hit[1] : 'linux.svg');
}
