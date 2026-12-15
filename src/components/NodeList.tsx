import { memo, useMemo } from 'react';
import { t } from '../lib/core';
import { searchTextOf } from '../lib/nodes';
import type { NodeInfo, NodeStatus, View } from '../lib/types';
import NodeCard from './NodeCard';

interface ListProps {
  nodes: NodeInfo[];
  groups: [string, NodeInfo[]][];
  query: string;
  group: string;
  statuses: Record<string, NodeStatus>;
  online: Set<string>;
  synced: boolean;
  view: View;
  onOpen: (uuid: string) => void;
}

export const Chips = memo(function Chips({ nodes, groups, group, onGroup }: {
  nodes: NodeInfo[];
  groups: [string, NodeInfo[]][];
  group: string;
  onGroup: (g: string) => void;
}) {
  return (
    <div className="ss-chips" id="ss-chips">
      <button className={'ss-chip' + (group === '' ? ' is-active' : '')} data-group="" type="button" onClick={() => onGroup('')}>
        {t('all')}<b>{nodes.length}</b>
      </button>
      {groups.map(([g, list]) => g ? (
        <button key={g} className={'ss-chip' + (group === g ? ' is-active' : '')} data-group={g} type="button" onClick={() => onGroup(g)}>
          {g}<b>{list.length}</b>
        </button>
      ) : null)}
    </div>
  );
});

const NodeList = memo(function NodeList({ groups, query, group, statuses, online, synced, view, onOpen }: ListProps) {
  const q = query.trim().toLowerCase();

  const flatVisible = useMemo(() => {
    if (view !== 'list') return [];
    const out: NodeInfo[] = [];
    for (const [g, list] of groups) {
      if (group && g !== group) continue;
      for (const n of list) {
        if (!q || searchTextOf(n).includes(q)) {
          out.push(n);
        }
      }
    }
    return out;
  }, [groups, group, q, view]);

  const groupedVisible = useMemo(() => {
    if (view === 'list') return [];
    const out: { g: string; total: number; visible: NodeInfo[] }[] = [];
    for (const [g, list] of groups) {
      if (group && g !== group) continue;
      const visible = q ? list.filter((n) => searchTextOf(n).includes(q)) : list;
      if (visible.length) out.push({ g, total: list.length, visible });
    }
    return out;
  }, [groups, group, q, view]);

  if (view === 'list') {
    return (
      <div className="ss-groups" id="ss-nodes">
        {flatVisible.length ? (
          <div className="ss-nodes">
            {flatVisible.map((n, i) => (
              <NodeCard
                key={n.uuid}
                node={n}
                index={i + 1}
                status={statuses[n.uuid]}
                online={online.has(n.uuid)}
                synced={synced}
                view={view}
                onOpen={onOpen}
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  let idx = 0;
  return (
    <div className="ss-groups" id="ss-nodes">
      {groupedVisible.map(({ g, total, visible }) => (
        <section key={g} className="ss-group" data-group={g}>
          <h2 className="ss-group-title">{g || t('ungrouped')}<b>{total}</b></h2>
          <div className="ss-nodes">
            {visible.map((n) => {
              idx++;
              return (
                <NodeCard
                  key={n.uuid}
                  node={n}
                  index={idx}
                  status={statuses[n.uuid]}
                  online={online.has(n.uuid)}
                  synced={synced}
                  view={view}
                  onOpen={onOpen}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
});

export default NodeList;
