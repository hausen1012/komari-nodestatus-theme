import { num } from './core';
import type { NodeInfo } from './types';

const nameCollator = new Intl.Collator();

export function groupNodes(nodes: NodeInfo[]): [string, NodeInfo[]][] {
  const sorted = nodes.slice().sort((a, b) => {
    const wa = num(a.weight), wb = num(b.weight);
    if (wa !== wb) return wa - wb;
    return nameCollator.compare(String(a.name || ''), String(b.name || ''));
  });
  const order: string[] = [];
  const map = new Map<string, NodeInfo[]>();
  sorted.forEach((n) => {
    const g = n.group || '';
    if (!map.has(g)) { map.set(g, []); order.push(g); }
    map.get(g)!.push(n);
  });
  return order.map((g) => [g, map.get(g)!]);
}

const searchTextCache = new WeakMap<NodeInfo, string>();

export function searchTextOf(node: NodeInfo): string {
  let cached = searchTextCache.get(node);
  if (cached !== undefined) return cached;
  cached = [node.name, node.region, node.os, node.cpu_name, node.group, node.tags, node.public_remark]
    .filter(Boolean).join(' ').toLowerCase();
  searchTextCache.set(node, cached);
  return cached;
}
