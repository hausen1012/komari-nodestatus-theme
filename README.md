# Komari NodeStatus Theme

致敬经典行式探针的数据密度与工业控制台质感：分段进度条、等宽数字、行式节点列表与实时状态灯。

![NodeStatus Preview](./preview.png)

## 特性

- **双视图模式**：支持经典高密度行式列表（`list`）与卡片视图（`grid`，提供紧凑、标准、宽松三种列宽模式）
- **实时状态更新**：基于 WebSocket 实时推送（断线自动降级轮询），支持在线状态灯、等宽数字对齐与百分比进度条
- **顶部概览与筛选**：展示在线节点数、点亮地区、累计流量与实时网速，支持按名称 / 地区 / 系统搜索及分组筛选
- **高度可定制外观**：支持亮色 / 暗色 / 跟随系统切换，内置 6 种强调色（`green`、`cyan`、`blue`、`violet`、`amber`、`rose`）及可选背景网格纹理
- **节点详情面板**：点击任意节点可查看硬件规格、系统信息与实时状态详情
- **后台可视化配置**：兼容 Komari `1.0.5+` 动态主题配置，可在管理后台直接调整默认视图、配色与展示选项

## 安装方式

1. 前往 [Releases](https://github.com/hausen1012/komari-nodestatus-theme/releases) 页面下载最新版本的 `nodestatus-theme.zip`（**注意**：请下载 Release 附件中的构建产物，不要直接下载 GitHub 自动生成的 Source code 压缩包）。
2. 登录 Komari 管理后台，进入主题管理页面上传 `nodestatus-theme.zip`。
3. 启用 `NodeStatus` 主题，并按需在主题设置中调整默认参数。

## 主题设置项

在 Komari 管理后台的「主题设置」中可配置以下选项：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| 默认配色 (`default_appearance`) | `light` | `dark` / `light` / `system`，访客未手动切换时生效 |
| 强调色 (`accent`) | `green` | `green` / `cyan` / `blue` / `violet` / `amber` / `rose` |
| 背景网格纹理 (`background_grid`) | `false` | 是否开启背景网格纹理 |
| 默认视图 (`default_view`) | `list` | `list` 为经典行式列表，`grid` 为卡片视图 |
| 显示顶部总览 (`show_summary`) | `true` | 是否显示顶部在线、地区、流量与网速概览卡片 |
| 显示搜索与分组栏 (`show_search`) | `true` | 是否显示搜索框与分组筛选标签 |
| 移动端显示流量 (`mobile_show_traffic`) | `true` | 移动端列表视图是否在实时网速下方显示累计流量 |
| 卡片展示 (`card_columns`) | `standard` | 仅卡片视图生效：`compact` / `standard` / `wide` |

## 本地开发与构建

```bash
# 安装依赖
npm install

# 仅启动 Vite 前端开发服务器
npm run dev:vite

# TypeScript 类型检查
npm run check

# 构建 dist/ 产物
npm run build

# 打包可直接上传 Komari 的主题压缩包 (nodestatus-theme.zip)
npm run zip
```

### 发版说明

- 主题版本号统一在 `komari-theme.json` 的 `version` 字段维护，构建时会自动注入前端。
- 推送 `v*` 格式的 Git Tag（例如 `v1.0.0`）时，GitHub Actions 会自动执行类型检查、构建并打包发布 `nodestatus-theme.zip` 与 `nodestatus-theme.zip.sha256` 到 Release。

## 致谢

- [Komari Monitor](https://github.com/komari-monitor/komari)
