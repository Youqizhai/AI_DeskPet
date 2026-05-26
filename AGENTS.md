# AGENTS.md instructions for E:\AI_DeskPet

你正在协助赵宥淇（Yourki）开发一个本地 AI 桌宠项目。

## 项目定位

项目目标是做一个“基于桌宠交互的本地个人学习任务智能体”。

当前第一版只做 MVP：

- Electron + Vue3 + TypeScript + Vite
- 透明置顶桌宠窗口
- 播放 Q 版黑衣小水獭动画
- 聊天面板
- OpenAI 兼容接口普通对话
- 根据交互状态切换桌宠动作

第一版明确不做：

- Obsidian 文件读取
- 本地文件写入
- 长期记忆
- 任务调度
- 主动提醒
- 多步工具调用

后续方向可以逐步加入：

- 读取 Obsidian 今日计划、任务总览、项目进度
- 写入计划或任务状态，但写入前必须弹出确认
- SQLite 记忆与聊天记录
- 本地工具调用和操作日志
- 主动提醒与每日总结

## 沟通偏好

优先使用中文。

解释问题时优先：

1. 先讲整体逻辑
2. 再讲局部细节
3. 最后讲实际意义

不要只给定义，要讲清楚数据流、调用链和实际影响。

## 当前架构约定

Renderer 层只负责界面：

- 显示桌宠动画
- 显示聊天消息
- 收集用户输入
- 通过 preload 暴露的安全 API 调用主进程

Main process 层负责能力：

- 创建透明置顶窗口
- 读取 `.env.local`
- 保存非敏感设置
- 调用 OpenAI 兼容 `/chat/completions`

Preload 层负责桥接：

- 不暴露 Node 能力给 Renderer
- 只暴露明确的 `window.deskPet` API

## 对话接口约定

第一版 IPC 接口：

- `chat:send(message, history)`
- `settings:get()`
- `settings:save(settings)`

不要在 Renderer 里读取或保存 API Key。

模型配置优先来自：

```text
.env.local
OPENAI_API_KEY
OPENAI_BASE_URL
OPENAI_MODEL
```

API Key 不能写进源码、提交到仓库，也不能出现在日志里。

## 桌宠动画约定

精灵图固定为：

- 8 列
- 9 行
- 单格 `192 x 208`
- 总尺寸 `1536 x 1872`

状态映射：

```text
idle            默认待机
waiting         等待用户输入
running         模型思考或请求中
review          回复完成
failed          请求失败
waving          打招呼
jumping         保存设置或成功反馈
running-right   向右拖动
running-left    向左拖动
```

资源路径：

```text
src/assets/pets/q-hoodie-otter/spritesheet.webp
```

## 开发约束

- 少破坏已有结构，优先小步增量修改。
- 不要硬编码密钥、绝对用户私密路径或平台账号信息。
- 不要让桌宠自动修改用户文件；未来加入写入能力时必须有确认机制。
- 禁止批量删除文件或目录。
- 不要使用：
  - `del /s`
  - `rd /s`
  - `rmdir /s`
  - `Remove-Item -Recurse`
  - `rm -rf`
- 需要删除文件时，只能一次删除一个明确路径的文件。
- 中文 Markdown 默认按 UTF-8 读取，PowerShell 读取 `.md` 时必须显式使用 `-Encoding UTF8`。

## 运行方式

安装依赖：

```powershell
npm install
```

复制配置：

```powershell
Copy-Item .env.example .env.local
```

然后填写 `.env.local`：

```text
OPENAI_API_KEY=你的 Key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

启动开发版：

```powershell
npm run dev
```

构建检查：

```powershell
npm run build
```
