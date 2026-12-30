# dsh-session-context-cap

> 给 DeepSeek Harness（DSH）的每个会话单独设置上下文上限的插件。
>
> Per-session context limit for DeepSeek Harness — set a context cap for one conversation without changing global model settings or other sessions.

## 功能

- 输入框模型菜单新增「**上下文上限**」一行（位于「推理等级」与「智能体团队协作」之间），点击进入详情面板。
- 详情面板提供滑块与 **− / +** 按钮（每次 1,000 token，停止操作约 0.5 秒自动保存），并显示：
  - 当前上限 / 跟随模型；
  - 可调范围与步进；
  - 达到多少 token 时自动压缩（上限 × 压缩比例，默认 80%）；
  - 当前会话已用上下文估算与百分比；
  - 「恢复默认（跟随模型）」按钮。
- 设置上限的会话会在**自己的阈值提前触发压缩**，不改全局模型配置；没设上限的会话保持 DSH 原生行为。
- 设了上限的会话在输入框下方显示一枚紧凑标记：仪表盘图标 + 占用百分比（如 `69%`），悬停显示完整信息；点击标记弹出详情面板（滑块、可调范围、自动压缩阈值、当前用量、恢复默认）。没设上限的会话不显示任何额外内容（全新空会话首屏时 DSH 不渲染该底栏插槽，发送首条消息后出现）。
- 上限按 `sessionId` 持久化，重启 DSH 或重新打开该会话后仍有效；不同会话互不影响。
- 切换模型后自动按新模型窗口重新计算范围和阈值；旧上限高于新窗口时按新窗口生效，可在面板里重置。

## 安装

插件尚未发布到 npm，直接从源码目录安装即可（`dsh` 为 DSH 的 CLI；桌面版可在安装目录的 `resources/runtime/cli/bin/dsh.cmd` 找到）。

```bash
git clone https://github.com/Sylphinford/dsh-session-context-cap.git
cd dsh-session-context-cap
dsh plugin --profile desktop add "file:$PWD"
```

Windows（PowerShell / cmd）把 `file:$PWD` 换成目录的绝对路径，例如 `file:D:\path\to\dsh-session-context-cap`。

也可以先打包再安装（`client.js` 已是构建产物，无需先 `npm install`）：

```bash
npm pack
dsh plugin --profile desktop add "file:$PWD/dsh-session-context-cap-0.1.1.tgz"
```

安装后**重启 DeepSeek Harness**，在「设置 → 插件」中能看到「会话上下文上限」。

<details>
<summary>手动写入 profile</summary>

1. 把本仓库放到 `~/.dsh/profiles/desktop/node_modules/dsh-session-context-cap`（或用 `pnpm add` 装进该 profile）；
2. 在 `~/.dsh/profiles/desktop/package.json` 的 `dsh.profile.bundles` 末尾加入 `"dsh-session-context-cap"`；
3. 重启 DSH。

</details>

## 使用

1. 打开任意会话，点击输入框里的模型名称打开模型菜单；
2. 点击「上下文上限」，拖动滑块或点 − / + 调整（最右端 = 跟随模型默认）；
3. 关闭菜单即可。之后该会话每次准备请求前都会检查：估算上下文达到阈值时先压缩，再发送请求；
4. 想恢复默认，在面板里点「恢复默认（跟随模型）」。

> 只对当前会话生效：同一时间其他会话各自使用自己的上限或模型默认窗口。

## 工作原理

- **宿主半边**（`host.js`，ESM，无运行时依赖）
  - 用 `ctx.storageDomain` 打开独立存储域 `session_context_cap`，表 `caps` 以 `sessionId → { contextWindow }` 保存上限；
  - 注册 `POST /api/dsh-session-context-cap`（`read` / `set`），供模型菜单读取状态和保存上限；
  - 监听 `agent/pre-step`：当前会话有上限时，按会话上限（而不是模型真实窗口）复用 compaction-basic 的预算公式（`thresholdRatio`、`headroomTokens`、`retainRatio`/`retainTokens`、输出预留）计算阈值；用量达到阈值时调用压缩引擎的 `compactRegion()`，压缩最早的可压缩区间（保留最近尾部、不拆散 tool-call/result 配对，与内置策略一致）；压缩失败只记日志并继续本轮，不阻塞对话；
  - DSH 0.3 的 `compaction` 服务位于每个 Agent 预设的隔离作用域内，因此通过 `ctx.agentPresets.serviceFor(agent, 'compaction')` 获取当前 Agent 实际使用的压缩引擎（同时保留根级 / `agent.ctx` 回退）；
  - 上限 ≥ 模型窗口时不做额外处理，交给 DSH 内置压缩策略。
- **浏览器半边**（`src/client.jsx`，构建为 `client.js`）
  - 在 `conversation.input.model.options` 注册菜单行；
  - 在 `conversation.input.model.pane` 注册 key 为 `session-context-cap` 的详情面板；
  - 在 `conversation.composer.dock` 注册仅在设置上限后显示的图标 + 百分比标记，点击打开详情弹层；
  - 通过同源 `fetch` 调用宿主接口，并用自定义事件在三个位置间同步状态。

## 数据与权限

- 不发起任何外部网络请求，不读取或修改模型供应商凭据。
- 只在本地 DSH 存储域 `session_context_cap` 中写入 `sessionId → { contextWindow }` 一条记录；重置上限会删除对应记录。
- 只调用宿主已提供的 `agents`、`agentPresets`、`llm`、`tokenMeter`、`storageDomain`、`connection` 服务。

## 开发

```bash
npm install        # 安装 esbuild（仅构建用）
npm run build      # 由 src/client.jsx 生成 client.js
npm test           # 宿主逻辑单元测试（node --test）
```

`client.js` 是提交进仓库的构建产物，安装插件不需要执行构建。

## 兼容性与限制

- 面向 DSH `0.3.x`（`0.3.0-rc.1` 及以上、`0.4.0` 以下），依赖 `conversation.input.model.options` / `conversation.input.model.pane` / `conversation.composer.dock` 三个客户端插槽。
- 已在 DSH `0.3.0-rc.4` 验证：模型菜单出现「上下文上限」行、滑块保存 / 恢复默认、底栏标记、按会话隔离持久化；并在超限会话中确认请求前触发 `compaction/start → compaction/summary → compaction/end`，且仅压缩设置了上限的会话。
- 若挂载的压缩实现不是 `compaction-basic`（例如改用 `dsh-live-compact`），阈值、headroom 等策略会退回默认值（80% / 64K / 16%）；`compactRegion` 仍走 `compaction` 服务抽象接口。
- 压缩阈值沿用 compaction-basic 的预算规则：`min(窗口 × 压缩比例, 窗口 − 输出预留 − headroom)`，且需大于保留尾部预算；可调下限由当前模型的输出预留与 headroom 决定（例如 1M 窗口、无输出预留时约 79K；输出预留 64K 时约 142K）。
- 上限在**下一次准备请求时**生效：调整的当下不会立即压缩已有历史，发送下一条消息前会按新上限判断并压缩。
- 内置上下文占用圆环仍按模型真实窗口显示百分比；设置上限后，输入框下方会出现「仪表盘图标 + Y%」标记，按会话上限显示占用比例，点击可查看并调整详情。

## 目录结构

```
dsh-session-context-cap/
├─ host.js               宿主插件入口（纯 ESM，无运行时依赖）
├─ client.js             浏览器插件产物（由 src/client.jsx 构建）
├─ src/client.jsx        浏览器端源码
├─ scripts/build.mjs     客户端打包脚本（esbuild）
├─ test/host.test.mjs    宿主逻辑单元测试
├─ cordis.patch.yml      bundle 补丁层
├─ locale/zh.json, en.json  插件页元数据
├─ icon.svg, LICENSE, README.md
```

## 许可

[MIT](./LICENSE)
