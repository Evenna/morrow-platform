# Morrow · Agent 原生教育工作坊平台

把课程、长期项目画布、AI 协作和教学流程放在同一个工作空间中。本仓库集中保存平台原型、学生端后端源码、产品说明、页面架构图和界面设计稿。

**当前交付是学生工作区原型与平台规划档案，整个平台尚未全部实现。**

## 访问与下载

| 入口 | 地址 |
| --- | --- |
| 新的学生工作区演示 | https://evenna.github.io/morrow-platform/ |
| 项目说明、参考图与链接导航 | https://evenna.github.io/morrow-platform/guide/ |
| 完整源码仓库 | https://github.com/Evenna/morrow-platform |
| 完整交付包 | https://github.com/Evenna/morrow-platform/releases/tag/v0.1.0 |
| 原 Sites 平台预览 | https://morrow-student-studio-demo.annualcanal8.chatgpt.site/ |
| 独立 Cooking 脑暴实验 | https://evenna.github.io/space-cook/ |

原 Sites 地址保留原有访问权限。新的 GitHub Pages 地址是公开、浏览器本地存储的演示版，不提供云端账户和多人实时同步。

## 从哪里开始

1. 打开演示，在「付老师 · 太空工作坊」中进入课程场景，选择素材、形成方向并回到同一项目画布。
2. 在项目画布中缩放、平移、框选与移动作品，直接修改文字，查看和展开叠放版本。
3. 底部 Agent 输入保留选中对象的上下文；普通讨论不自动变成新便签，独立作品才新增对象。
4. 从课堂入口查看阶段任务、提交快照，从项目资料入口管理文件与参考材料。
5. 需要讨论整体产品时，先阅读下方平台说明、页面结构和功能边界。

## 文档与参考

- [平台总说明：定位、角色、流程、计费与管理](docs/PLATFORM.md)
- [已实现、演示与规划功能边界](docs/IMPLEMENTATION.md)
- [学生工作区交互规范](WORKBENCH-INTERACTIONS.md)
- [各端页面与交互详细设计](docs/product/2026-11-04-各端页面与交互详细设计.md)
- [页面架构与交互流程](docs/product/2026-11-04-页面架构与交互流程.md)
- [4 组架构图：PNG / SVG / Mermaid 源码](docs/architecture/)
- [21 张界面设计稿与原设计说明](docs/design/)
- [全部相关链接与原始来源](docs/LINKS.md)
- [前后端部署与运行](docs/DEVELOPMENT.md)
- [归档来源与版本说明](docs/ARCHIVE.md)

## 源码结构

```text
dist/                     学生端 HTML / CSS / JavaScript 和演示素材
  guide/                  项目资料导航页
  workshop/materials.json 付老师工作坊资料
worker/index.js           学生工作区与附件 API
  （DB / BUCKET 绑定由宿主运行环境提供）
drizzle/                  SQLite / D1 数据库迁移
scripts/                  Worker 构建与 GitHub Pages 打包
check-*.mjs               数据模型、工作坊和后端检查
docs/                     产品方案、架构图、视觉设计、链接与部署说明
.github/workflows/        GitHub Pages 发布流程
```

`dist/` 是本原型的可编辑前端源码，沿用原工程目录约定，并非另有一套未上传的前端源文件。`dist/server/` 是构建产物，由源码生成，不重复入库。

## 本地运行与验证

Node 22.13+、Python 3。当前工程没有需要安装的第三方 npm 依赖。

```bash
npm run check
npm run check:backend
npm run preview
```

访问 http://localhost:8840/。没有云端 API 的本地预览会使用浏览器缓存，Agent 为本地规则演示。

GitHub Pages 打包：`npm run build:pages`，产物为 `_pages/`。

## 交付边界

- 已有学生工作区、付老师课程示例、工作坊流程和前端交互原型，以及账户工作区 / 附件后端源码与测试。
- AI、网页/图片/视频/三维生成目前是交互示例或规划接口，不应当被当作全部接入的真实生成服务。
- 教师、评委、机构、充值与 Token 预算、完整多人协作等见产品方案；它们不因被列在方案中而代表已上线。
- 原始本地工程未被覆盖；独立 Cooking 项目继续保持原仓库与网址。
