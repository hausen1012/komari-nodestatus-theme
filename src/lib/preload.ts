let detailPreloaded = false;

/** 在用户悬停/触摸节点列表时提前拉取详情弹窗代码块，点击时无需等待。 */
export function preloadNodeDetail(): void {
  if (detailPreloaded) return;
  detailPreloaded = true;
  import('../components/NodeDetail').catch(() => {
    detailPreloaded = false;
  });
}
