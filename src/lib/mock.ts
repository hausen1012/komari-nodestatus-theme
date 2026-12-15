import { clamp } from './core';
import type { NodeInfo, NodeStatus, PingRecord, PingTask } from './types';

export function isMock(): boolean {
  return /(\?|&)mock(=1)?(&|$)/.test(location.search);
}

const GB = 1024 * 1024 * 1024;
const SEED: [string, string, string, number, number, number, number][] = [
  ['Tokyo-01', 'JP', 'Debian 12', 8, 16 * GB, 512 * GB, 32],
  ['Osaka-02', 'JP', 'Ubuntu 24.04', 4, 8 * GB, 200 * GB, 45],
  ['Singapore', 'SG', 'Alpine 3.20', 2, 4 * GB, 100 * GB, 61],
  ['Frankfurt', 'DE', 'Debian 12', 16, 32 * GB, 1000 * GB, 18],
  ['Los Angeles', 'US', 'CentOS 9', 4, 8 * GB, 300 * GB, 74],
  ['Hong Kong', 'HK', 'Windows Server', 6, 12 * GB, 512 * GB, 52]
];

export interface MockBundle {
  nodes: NodeInfo[];
  tasks: PingTask[];
  statuses: Record<string, NodeStatus>;
  online: string[];
}

const MOCK_NODES: NodeInfo[] = SEED.map((s, i) => ({
  uuid: 'mock-' + i,
  name: s[0], region: s[1], os: s[2], arch: 'x86_64', virtualization: 'kvm',
  kernel_version: '6.1.0-' + (10 + i), cpu_name: 'AMD EPYC 7003 Series',
  cpu_cores: s[3], cpu_physical_cores: s[3] / 2, mem_total: s[4], disk_total: s[5],
  group: i < 3 ? 'Asia' : 'Global', tags: 'production;ssd', weight: i,
  price: 5 + i, currency: 'USD', billing_cycle: 30,
  expired_at: '2027-0' + ((i % 9) + 1) + '-15T00:00:00Z',
  traffic_limit: 2048 * GB
}));

const MOCK_TASKS: PingTask[] = [
  { id: 1, name: 'Tokyo → Cloudflare', weight: 0 },
  { id: 2, name: 'Shanghai Telecom', weight: 1 },
  { id: 3, name: 'Frankfurt → AWS', weight: 2 }
];

export function createMockData(): MockBundle {
  const nodes = MOCK_NODES;
  const tasks = MOCK_TASKS;
  const online = nodes.filter((_, i) => i !== 4).map((n) => n.uuid);
  const statuses: Record<string, NodeStatus> = {};
  nodes.forEach((n, i) => { statuses[n.uuid] = makeStatus(n, i); });
  return { nodes, tasks, statuses, online };
}

function makeStatus(node: NodeInfo, i: number): NodeStatus {
  const cpuU = 8 + ((i * 37) % 60) + Math.random() * 6;
  return {
    cpu: { name: node.cpu_name, cores: node.cpu_cores, arch: 'x86_64', usage: cpuU },
    ram: { total: node.mem_total, used: (node.mem_total || 0) * (0.2 + (i * 0.1) % 0.6) },
    swap: { total: 2 * GB, used: 200 * 1024 * 1024 },
    disk: { total: node.disk_total, used: (node.disk_total || 0) * (0.15 + (i * 0.13) % 0.7) },
    load: { load1: 0.12 + i * 0.2, load5: 0.2 + i * 0.1, load15: 0.18 + i * 0.08 },
    network: {
      up: 120 * 1024 + Math.random() * 2 * 1024 * 1024,
      down: 900 * 1024 + Math.random() * 8 * 1024 * 1024,
      totalUp: 120 * GB, totalDown: 640 * GB
    },
    connections: { tcp: 80 + i * 24, udp: 12 },
    uptime: 86400 * (3 + i) + 3600 * i,
    process: 120 + i * 9,
    updated_at: new Date().toISOString()
  };
}

export function tickMockStatuses(nodes: NodeInfo[], statuses: Readonly<Record<string, NodeStatus>>, online: readonly string[] | ReadonlySet<string>): Record<string, NodeStatus> {
  const next: Record<string, NodeStatus> = { ...statuses };
  const onlineSet = online instanceof Set ? online : new Set(online);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const st = next[n.uuid];
    if (!st || !onlineSet.has(n.uuid)) continue;
    const usage = clamp((st.cpu?.usage || 0) + (Math.random() - 0.5) * 8, 1, 99);
    const down = clamp((st.network?.down || 0) + (Math.random() - 0.5) * 900000, 20000, 9e7);
    const up = clamp((st.network?.up || 0) + (Math.random() - 0.5) * 200000, 5000, 9e6);
    next[n.uuid] = {
      ...st,
      cpu: { ...st.cpu, usage },
      network: {
        ...st.network,
        down, up,
        totalDown: (st.network?.totalDown || 0) + down * 3,
        totalUp: (st.network?.totalUp || 0) + up * 3
      },
      updated_at: new Date().toISOString()
    };
  }
  return next;
}

export function mockRecords(uuid: string): any[] {
  const i = Number(String(uuid).replace('mock-', '')) || 0;
  const node = MOCK_NODES[i] || MOCK_NODES[0];
  const now = Date.now();
  const recs: any[] = [];
  for (let k = 1440; k >= 0; k--) {
    const f = k / 1440;
    recs.push({
      time: new Date(now - k * 60000).toISOString(),
      cpu: clamp(25 + Math.sin(f * 22 + i) * 14 + Math.random() * 6, 1, 99),
      ram: (node.mem_total || 0) * (0.35 + Math.sin(f * 9 + i) * 0.12),
      ram_total: node.mem_total,
      disk: (node.disk_total || 0) * 0.42,
      disk_total: node.disk_total,
      net_in: 4e6 + Math.sin(f * 34 + i) * 2.4e6 + Math.random() * 6e5,
      net_out: 1e6 + Math.cos(f * 28 + i) * 6e5 + Math.random() * 2e5
    });
  }
  return recs;
}

export function mockPingRecords(uuid: string, hours = 6): PingRecord[] {
  const idx = Number(String(uuid).replace('mock-', '')) || 0;
  const now = Date.now();
  const recs: PingRecord[] = [];
  const totalPts = Math.min(360, Math.max(60, hours * 30));
  const stepMs = (hours * 3600000) / totalPts;
  const bases = [18 + idx * 9, 56 + idx * 14, 128 + idx * 11];
  for (let k = totalPts; k >= 0; k--) {
    const time = new Date(now - k * stepMs).toISOString();
    MOCK_TASKS.forEach((task, ti) => {
      const drop = (k + ti * 7 + idx * 3) % 47 === 0;
      const wave = Math.sin((k / totalPts) * 14 + ti + idx) * (6 + ti * 4);
      const val = drop ? -1 : Math.max(1, Math.round((bases[ti] + wave + Math.random() * 5) * 10) / 10);
      recs.push({ task_id: task.id, time, value: val });
    });
  }
  return recs;
}
