# 运行与部署

## 前端与静态演示

`dist/` 内为可编辑的原生 HTML / CSS / JS 源码。`npm run preview` 在 8840 端口启动静态预览，不需要 npm install。

`npm run build:pages` 把前端及资料导航、设计图复制到 `_pages/`。GitHub Actions 上传此目录，发布到 GitHub Pages。源文件中均使用相对资源路径，支持仓库子路径。

GitHub Pages 不运行 Worker、SQLite 或附件服务。检测到 github.io 时，工作区明确显示「演示模式 · 保存在当前浏览器」，不请求云端工作区 API。上传使用浏览器文件存储回退。清除浏览器数据会影响本机演示内容。

## 后端源码

`worker/index.js` 提供 `/api/student/workspace` 和 `/api/student/files/:id`。构建时通过 `scripts/build-worker.mjs` 把静态文件与 Worker 入口组合成 `dist/server/index.js`。

需要宿主提供：

- `DB`：D1 兼容 SQLite，先执行 `drizzle/0000_workspace.sql`。
- `BUCKET`：R2 兼容对象存储，用于原始附件。
- 可信认证入口：原代码读取 Sites 注入的 `oai-authenticated-user-id`。**不能把客户端随意设置的同名头当作真实身份。** 迁移到其他宿主必须替换为该环境验证过的会话或可信身份注入。

本仓库没有复用原站点的部署身份文件、云端数据或凭据。后端源码已经归档；本次新建的 GitHub Pages 地址仅部署静态演示。原 Sites 站点不受影响。

## 检查

```bash
npm run check
npm run check:backend
npm run build:pages
```

Node 22.13+ 提供 `node:sqlite`。后端检查使用内存 SQLite 和内存附件存储，覆盖账户隔离、并发修订、提交快照、附件权限和媒体 Range。

## 重新发布

推送 main 触发 `.github/workflows/pages.yml`。版本交付包用 `git archive` 从对应已提交源码生成，再上传到 GitHub Release。发布包不包含 node_modules、密钥、数据库、构建出的重复服务文件或浏览器个人数据。
