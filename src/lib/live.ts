import { useCallback, useSyncExternalStore } from 'react';
import type { IngestPayload, NodeStatus } from './types';

export interface NodeLiveSlice {
  status: NodeStatus | undefined;
  online: boolean;
  synced: boolean;
}

export interface LiveSnapshot {
  statuses: Readonly<Record<string, NodeStatus>>;
  online: ReadonlySet<string>;
  synced: boolean;
  version: number;
}

export interface LiveStore {
  ingest(payload: IngestPayload): void;
  setAll(
    statuses: Record<string, NodeStatus>,
    online: Iterable<string>,
    synced?: boolean
  ): void;
  subscribeNode(uuid: string, listener: () => void): () => void;
  getNodeSnapshot(uuid: string): NodeLiveSlice;
  subscribeAll(listener: () => void): () => void;
  getAllSnapshot(): LiveSnapshot;
}

function sameStatus(a: NodeStatus | undefined, b: NodeStatus | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.updated_at === b.updated_at &&
    a.message === b.message &&
    a.cpu?.usage === b.cpu?.usage &&
    a.ram?.used === b.ram?.used &&
    a.ram?.total === b.ram?.total &&
    a.swap?.used === b.swap?.used &&
    a.swap?.total === b.swap?.total &&
    a.disk?.used === b.disk?.used &&
    a.disk?.total === b.disk?.total &&
    a.load?.load1 === b.load?.load1 &&
    a.load?.load5 === b.load?.load5 &&
    a.load?.load15 === b.load?.load15 &&
    a.network?.down === b.network?.down &&
    a.network?.up === b.network?.up &&
    a.network?.totalDown === b.network?.totalDown &&
    a.network?.totalUp === b.network?.totalUp &&
    a.connections?.tcp === b.connections?.tcp &&
    a.connections?.udp === b.connections?.udp &&
    a.uptime === b.uptime &&
    a.process === b.process
  );
}

/**
 * 实时数据仓库：
 * - 每次推送只替换真正变化的节点状态引用
 * - 节点卡片按 uuid 订阅，单节点更新不会触发列表 / 整棵组件树重渲染
 * - 顶部总览订阅全局快照
 */
export function createLiveStore(): LiveStore {
  let statuses: Record<string, NodeStatus> = {};
  let online: Set<string> = new Set();
  let synced = false;
  let version = 0;
  let globalSnapshot: LiveSnapshot = { statuses, online, synced, version };

  const globalListeners = new Set<() => void>();
  const nodeListeners = new Map<string, Set<() => void>>();
  const slices = new Map<string, NodeLiveSlice>();

  function notifyGlobal(): void {
    version++;
    globalSnapshot = { statuses, online, synced, version };
    globalListeners.forEach((fn) => fn());
  }

  function refreshSlice(uuid: string): void {
    const prev = slices.get(uuid);
    if (!prev) return;
    const status = statuses[uuid];
    const isOn = online.has(uuid);
    if (prev.status === status && prev.online === isOn && prev.synced === synced) return;
    slices.set(uuid, { status, online: isOn, synced });
    const listeners = nodeListeners.get(uuid);
    if (listeners) listeners.forEach((fn) => fn());
  }

  function getNodeSnapshot(uuid: string): NodeLiveSlice {
    let slice = slices.get(uuid);
    if (!slice) {
      slice = { status: statuses[uuid], online: online.has(uuid), synced };
      slices.set(uuid, slice);
    }
    return slice;
  }

  function applyStatuses(incoming: Record<string, NodeStatus>): string[] {
    let next: Record<string, NodeStatus> | null = null;
    const changed: string[] = [];
    for (const uuid in incoming) {
      if (!Object.prototype.hasOwnProperty.call(incoming, uuid)) continue;
      const st = incoming[uuid];
      if (!st || sameStatus(statuses[uuid], st)) continue;
      if (!next) next = { ...statuses };
      next[uuid] = st;
      changed.push(uuid);
    }
    if (next) statuses = next;
    return changed;
  }

  function applyOnline(list: string[]): string[] {
    const nextOnline = new Set<string>();
    for (let i = 0; i < list.length; i++) nextOnline.add(list[i]);
    let changed = nextOnline.size !== online.size;
    if (!changed) {
      for (const id of nextOnline) {
        if (!online.has(id)) { changed = true; break; }
      }
    }
    if (!changed) return [];
    const touched: string[] = [];
    online.forEach((id) => { if (!nextOnline.has(id)) touched.push(id); });
    nextOnline.forEach((id) => { if (!online.has(id)) touched.push(id); });
    online = nextOnline;
    return touched;
  }

  function ingest(payload: IngestPayload): void {
    const changedNodes: string[] = [];
    let changed = false;

    if (payload.data) {
      const ids = applyStatuses(payload.data);
      if (ids.length) {
        changed = true;
        for (let i = 0; i < ids.length; i++) changedNodes.push(ids[i]);
      }
    }

    if (payload.online) {
      const ids = applyOnline(payload.online);
      if (ids.length) {
        changed = true;
        for (let i = 0; i < ids.length; i++) changedNodes.push(ids[i]);
      }
    }

    if (!synced) {
      synced = true;
      changed = true;
      slices.forEach((_, uuid) => changedNodes.push(uuid));
    }

    if (changedNodes.length) {
      const seen = new Set<string>();
      for (let i = 0; i < changedNodes.length; i++) {
        const uuid = changedNodes[i];
        if (seen.has(uuid)) continue;
        seen.add(uuid);
        refreshSlice(uuid);
      }
    }
    if (changed) notifyGlobal();
  }

  return {
    ingest,
    setAll(nextStatuses, onlineList, nextSynced) {
      statuses = { ...nextStatuses };
      online = new Set(onlineList);
      synced = nextSynced !== undefined ? nextSynced : true;
      slices.forEach((_, uuid) => refreshSlice(uuid));
      notifyGlobal();
    },
    subscribeNode(uuid, listener) {
      getNodeSnapshot(uuid);
      let set = nodeListeners.get(uuid);
      if (!set) {
        set = new Set();
        nodeListeners.set(uuid, set);
      }
      set.add(listener);
      return () => {
        const current = nodeListeners.get(uuid);
        if (!current) return;
        current.delete(listener);
        if (!current.size) nodeListeners.delete(uuid);
      };
    },
    getNodeSnapshot,
    subscribeAll(listener) {
      globalListeners.add(listener);
      return () => { globalListeners.delete(listener); };
    },
    getAllSnapshot() {
      return globalSnapshot;
    }
  };
}

export function useLiveNode(store: LiveStore, uuid: string): NodeLiveSlice {
  const subscribe = useCallback(
    (cb: () => void) => store.subscribeNode(uuid, cb),
    [store, uuid]
  );
  const getSnapshot = useCallback(
    () => store.getNodeSnapshot(uuid),
    [store, uuid]
  );
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useLiveAll(store: LiveStore): LiveSnapshot {
  const subscribe = useCallback((cb: () => void) => store.subscribeAll(cb), [store]);
  const getSnapshot = useCallback(() => store.getAllSnapshot(), [store]);
  return useSyncExternalStore(subscribe, getSnapshot);
}
