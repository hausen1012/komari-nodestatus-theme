import { t } from '../lib/core';
import { groupNodes, searchTextOf } from '../lib/nodes';
import type { NodeInfo, NodeStatus, ThemeConfig, View } from '../lib/types';
import NodeCard from './NodeCard';

interface ListProps {
  nodes: NodeInfo[];
  groups: [string, NodeInfo[]][];
  query: string;
  group: string;
  statuses: Record<string, NodeStatus>;
  online: Set<string>;
  synced: boolean;
  cfg: ThemeConfig;
  view: View;
  onOpen: (uuid: string) => void;
}

export function Chips({ nodes, groups, group, onGroup }: {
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
}

export default function NodeList({ nodes, groups, query, group, statuses, online, synced, cfg, view, onOpen }: ListProps) {
  const q = query.trim().toLowerCase();
  let idx = 0;

  if (view === 'list') {
    const flatVisible: NodeInfo[] = [];
    for (const [g, list] of groups) {
      if (group && g !== group) continue;
      for (const n of list) {
        if (!q || searchTextOf(n).includes(q)) {
          flatVisible.push(n);
        }
      }
    }

    return (
      <div className="ss-groups" id="ss-nodes">
        {flatVisible.length ? (
          <div className="ss-nodes">
            {flatVisible.map((n) => {
              idx++;
              return (
                <NodeCard
                  key={n.uuid}
                  node={n}
                  index={idx}
                  status={statuses[n.uuid]}
                  online={online.has(n.uuid)}
                  synced={synced}
                  cfg={cfg}
                  view={view}
                  onOpen={onOpen}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="ss-groups" id="ss-nodes">
      {groups.map(([g, list]) => {
        const visible = list.filter((n) => {
          const okQ = !q || searchTextOf(n).includes(q);
          const okG = !group || (n.group || '') === group;
          return okQ && okG;
        });
        if (!visible.length) return null;
        return (
          <section key={g} className="ss-group" data-group={g}>
            <h2 className="ss-group-title">{g || t('ungrouped')}<b>{list.length}</b></h2>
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
                    cfg={cfg}
                    view={view}
                    onOpen={onOpen}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
