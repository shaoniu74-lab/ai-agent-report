# 循迹 SweepLab

人工智能概论课程项目的 GitHub Pages 网站，展示 ROS 2 Humble / Gazebo 扫地机器人从 URDF 模型、场景和运动，到感知、建图导航与 Frontier 自主探索的过程。

网站地址：**https://shaoniu74-lab.github.io/ai-agent-report/**

包含六幕开场、项目主页、技术方法与接入计划、四段真实实验视频，以及访客留言。当前默认探索基于 Gazebo 提供的真实位姿进行二维占据栅格在线建图，未将完整 SLAM、IMU 融合或覆盖清扫列为已完成功能。

## 本地运行

使用 Node.js 24：

```bash
npm ci
npm run dev
```

访问终端显示地址下的 `/ai-agent-report/`。构建和预览：

```bash
npm run build
npm run preview
```

## 自动发布

向 `main` 推送后，`.github/workflows/pages.yml` 自动安装依赖、检查 TypeScript、构建并部署到 GitHub Pages。仓库 Settings → Pages 的发布来源使用 GitHub Actions。

- `src/page.tsx`：项目主页、技术方法、媒体与留言。
- `src/opening-journey.tsx`：六幕开场。
- `src/globals.css`、`src/opening-journey.css`：页面与开场样式。
- `public/media/`：实际项目图片、录屏和封面。
- `vite.config.ts`：`/ai-agent-report/` 路径配置。

`#intro` 可直接重看开场，`#toolkit` 可直达技术方法。原有 AI Agent 报告的历史保留在 `archive/ai-agent-report-2026-12-07` 分支；原来的根目录素材也保留在仓库中，不参与本网站构建。

## 留言服务

GitHub Pages 承载静态前端；公开留言仍由原 SweepLab 网站的 API 与 D1 数据库保存，因此两个网站共享留言。API 地址默认是 `https://sweeplab-ros2-exploration.shaoniu74.chatgpt.site/api/messages`，可在构建时通过 `VITE_GUESTBOOK_API_URL` 指定其他兼容服务。该地址是公开接口，不含访问密钥。

服务端仅额外允许 `https://shaoniu74-lab.github.io` 来源访问，保留输入校验与 30 秒提交间隔。仓库不包含数据库内容、私有笔记、环境文件或访问凭据。
