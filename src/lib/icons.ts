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

export function flagUrl(region?: string): string {
  const code = String(region || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? assetUrl(flagAssets, code + '.svg') : '';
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
