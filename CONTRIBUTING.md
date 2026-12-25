# 参与贡献

感谢你对本项目的关注！

## 项目范围

本仓库开源的是前端（`apps/web`）和桌面外壳（`apps/desktop`）。后端程序不提供源码，也不接受针对后端的 Pull Request；如果发现后端行为有问题，请提 Issue 说明现象，由维护者处理。

## 搭建开发环境

1. 复刻（Fork）本仓库并克隆到本地
2. 安装 Node.js 18+
3. 按 README「开发环境」一节准备后端程序并启动前端

## 代码检查

```bash
cd apps/web
npm run lint
npm run build
```

`npm run build` 会先做 TypeScript 类型检查，再生成前端产物。

## 提交流程

1. 较大的改动请先提 Issue 说明思路
2. 创建功能分支：`git checkout -b feat/你的功能名`
3. 确保代码检查通过
4. 按需更新文档
5. 提交 PR，并写清楚改动说明

## 前端约定

- 界面文案同时提供中英文（`src/i18n/index.tsx`），不要在组件里写死文字
- 权限和授权状态以后端返回为准，前端只负责展示
- 沿用现有的组件风格、Tailwind CSS 和 lucide-react 图标

## 行为准则

请保持尊重、有建设性和包容。我们遵循 [贡献者公约](https://www.contributor-covenant.org/)。
