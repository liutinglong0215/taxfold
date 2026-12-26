# 桌面升级后的界面缓存

## 问题与定位

安装 1.1.0 正式版后，“关于 → 版本更新记录”可能仍显示 1.1.0-beta.1。现场核对已安装桌面清单、后端版本和前端文件摘要，均与正式制品一致；强制刷新后显示正确记录。原因是固定本机地址保留了 Chromium 旧 HTML/脚本缓存。

## 当前版本处理

在“关于”页按 `Ctrl+Shift+R` 强制刷新即可加载已安装的正式版页面，不会修改账套。

## 源码修复状态

以下防护已进入后续源码，**不包含在已发布的 1.1.0 安装包中**：

- 创建桌面窗口后、首次加载前等待 HTTP 缓存清理完成，再以禁止缓存的请求加载入口。
- 只清理 Chromium HTTP 缓存，不清理 Cookie、localStorage、登录、语言主题和账套文件。
- 后端对 HTML 和前端路由入口返回 `Cache-Control: no-store`，避免新入口再次长期缓存；带摘要的静态资源正常提供。
- 页面加载失败时显示启动错误，不留空白窗口。

## 验证

真实 Electron 在独立 profile 和同一本机 HTTP 地址下先加载并缓存合成 Beta 页面，再替换为正式资源：修复前仍显示 `1.1.0-beta.1`；新窗口加载前刷新缓存后显示 `1.1.0`，合成登录标记、主题和 Cookie 均保留。桌面单元回归 13 项通过，HTML 路由缓存回归 1 项通过。新增缓存模块已核对进入桌面包，本地桌面包另通过 15 项 UI 检查、捕获 47 个页面状态；此包仅用于本地验证，后端 HTML 响应头改动以源码回归结果为准。[结果](../verification/desktop-cache-followup.json)。

```powershell
cd apps/desktop
node --test scripts/*.test.cjs
node_modules/.bin/electron scripts/acceptance-upgrade-cache.cjs --output cache-result.json
```

本检查针对缓存行为，不代表执行了一次完整安装器升级。
