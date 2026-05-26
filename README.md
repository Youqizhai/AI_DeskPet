# AI DeskPet

Q 版黑衣小水獭 AI 桌宠 MVP。

## 运行

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

在 `.env.local` 中填写 OpenAI 兼容接口配置：

```text
OPENAI_API_KEY=你的 Key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

## 第一版功能

- 透明置顶桌宠窗口
- 小水獭 9 状态精灵图动画
- 聊天面板
- OpenAI 兼容接口对话
- 请求状态驱动动画切换
