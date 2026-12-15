export type Appearance = 'light' | 'dark' | 'system';
export type Accent = 'green' | 'cyan' | 'blue' | 'violet' | 'amber' | 'rose';
export type View = 'list' | 'grid';
export type CardDensity = 'compact' | 'standard' | 'wide';
export type LiveKind = 'idle' | 'ws' | 'poll' | 'dead';

export interface NodeInfo {
  uuid: string;
  name?: string;
  region?: string;
  os?: string;
  arch?: string;
  virtualization?: string;
  kernel_version?: string;
  cpu_name?: string;
  cpu_cores?: number;
  cpu_physical_cores?: number;
  mem_total?: number;
  disk_total?: number;
  group?: string;
  tags?: string;
  weight?: number;
  price?: number;
  currency?: string;
  billing_cycle?: number;
  auto_renewal?: boolean;
  expired_at?: string;
  traffic_limit?: number;
  public_remark?: string;
  [key: string]: any;
}

export interface NodeStatus {
  cpu?: { usage?: number; name?: string; cores?: number; arch?: string };
  ram?: { total?: number; used?: number };
  swap?: { total?: number; used?: number };
  disk?: { total?: number; used?: number };
  load?: { load1?: number; load5?: number; load15?: number };
  network?: { up?: number; down?: number; totalUp?: number; totalDown?: number };
  connections?: { tcp?: number; udp?: number };
  uptime?: number;
  process?: number;
  message?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface ThemeConfig {
  default_appearance: string;
  accent: string;
  background_grid: boolean;
  default_view: string;
  show_summary: boolean;
  show_search: boolean;
  mobile_show_traffic: boolean;
  card_columns: CardDensity;
  brand_icon: string;
  brand_title: string;
  brand_subtitle: string;
  [key: string]: any;
}

export interface PingTask {
  id: number;
  name?: string;
  [key: string]: any;
}

export interface PingRecord {
  task_id: number;
  value: number;
  time?: string;
  [key: string]: any;
}

export interface HistoryRecord {
  time: string;
  cpu: number;
  ram: number;
  ram_total: number;
  disk: number;
  disk_total: number;
  net_in: number;
  net_out: number;
  [key: string]: any;
}

export interface Session {
  username: string;
  logged_in: boolean;
  twofa_enabled?: boolean;
}

export interface IngestPayload {
  data?: Record<string, NodeStatus>;
  online?: string[];
}
