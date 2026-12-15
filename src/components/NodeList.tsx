import { memo } from 'react';
import { t } from '../lib/core';
import type { NodeInfo, View } from '../lib/types';
import type { LiveStore } from '../lib/live';
import { preloadNodeDetail } from '../lib/preload';
import NodeCard from './NodeCard';

interface GroupedNodes {
  g: string;
  total: number;
  visible: NodeInfo[];
}

interface ListProps {
  flat: NodeInfo[];
  grouped: GroupedNodes[];
  live: LiveStore;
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
      <button className={'ss-chip' + (group === '' ? ' is-active' : '')} data-group="" type="button" aria-pressed={group === ''} onClick={() => onGroup('')}>
        {t('all')}<b>{nodes.length}</b>
      </button>
      {groups.map(([g, list]) => g ? (
        <button key={g} className={'ss-chip' + (group === g ? ' is-active' : '')} data-group={g} type="button" aria-pressed={group === g} onClick={() => onGroup(g)}>
          {g}<b>{list.length}</b>
        </button>
      ) : null)}
    </div>
  );
});

const NodeList = memo(function NodeList({ flat, grouped, live, view, onOpen }: ListProps) {
  if (view === 'list') {
    return (
      <div className="ss-groups" id="ss-nodes" onMouseEnter={preloadNodeDetail} onTouchStart={preloadNodeDetail}>
        {flat.length ? (
          <div className="ss-nodes">
            {flat.map((n, i) => (
              <NodeCard
                key={n.uuid}
                node={n}
                index={i + 1}
                live={live}
                view={view}
                onOpen={onOpen}
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  const hasNamedGroup = grouped.some(({ g }) => g !== '');
  let idx = 0;
  return (
    <div className="ss-groups" id="ss-nodes" onMouseEnter={preloadNodeDetail} onTouchStart={preloadNodeDetail}>
      {grouped.map(({ g, total, visible }) => (
        <section key={g} className="ss-group" data-group={g}>
          {hasNamedGroup ? <h2 className="ss-group-title">{g || t('ungrouped')}<b>{total}</b></h2> : null}
          <div className="ss-nodes">
            {visible.map((n) => {
              idx++;
              return (
                <NodeCard
                  key={n.uuid}
                  node={n}
                  index={idx}
                  live={live}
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
