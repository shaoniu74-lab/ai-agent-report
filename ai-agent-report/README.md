# AI Agent 使用报告

GitHub 账号：**shaoniu74-lab**  
记录日期：**2026 年 10 月 18 日**

这是一份可直接放到 GitHub Pages 的中文静态网页报告，使用提供的 5 张截图，介绍 Claude Code、Codex 的使用入口，并整理 ChatGPT Work 中 SLAM / RViz 工程协作的记录。

## 先在电脑上查看

直接用浏览器打开本文件夹中的 **index.html** 即可。无需安装 Node.js、Python 或其他依赖。

网页包含：工具介绍、5 张截图及说明、SLAM / RViz 案例、学习总结和记录对照表；支持按工具筛选、点击放大、键盘左右切换、手机浏览和打印 / 保存 PDF。

## 发布到你的 GitHub Pages

下面以新建 `ai-agent-report` 仓库为例。**当前文件已准备好；这不代表远程仓库已经创建或网站已经发布。**

1. 登录 [GitHub](https://github.com/)，点击右上角 `+` → `New repository`。
2. Owner 选择 `shaoniu74-lab`，Repository name 填 `ai-agent-report`，选择 **Public**，启用 `Add README`，点击 `Create repository`。如果同名仓库已经存在，可以换一个名称，并相应调整最后的网站地址。
3. 在仓库中点击 `Add file` → `Upload files`。把本地 **ai-agent-report 文件夹里面的内容**拖入上传区域。至少应包含 `index.html`、`styles.css`、`script.js` 和整个 `assets` 文件夹；可以同时上传本 README 和 `.nojekyll`。然后点击 `Commit changes`。如果出现同名 README，使用本地版本覆盖即可。
4. 确认仓库首页能直接看到 `index.html`。不要把整个外层 `ai-agent-report` 文件夹作为一层目录上传，也不要只上传 ZIP：GitHub 不会自动解压 ZIP。
5. 打开仓库的 **Settings → Pages**。在 `Build and deployment` 中，Source 选择 **Deploy from a branch**，Branch 选择 **main**，Folder 选择 **/(root)**，点击 **Save**。
6. 等 GitHub 完成部署，再在 Pages 设置页点击 `Visit site`。按上述名称创建并发布后，预期地址是：

   **https://shaoniu74-lab.github.io/ai-agent-report/**

发布可能需要几分钟。以上菜单与发布方式参考 [GitHub 官方创建说明](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)和[发布来源设置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 想加姓名、班级或学号

编辑 `index.html` 即可。当前统一使用 GitHub 账号署名，没有编造姓名、班级、学号或使用次数。你可以在首页的 `REPORT BY` 区域和页脚补充课程要求的信息。

案例中的修改、测试与网络检查来自截图里的助手回复。报告已经说明未独立运行原项目复验；如果后续补充运行截图或测试日志，可以继续完善案例。

## 文件说明

```text
ai-agent-report/
├── index.html                # 报告网页
├── styles.css                # 样式、手机适配和打印排版
├── script.js                 # 截图筛选、放大和导航
├── README.md                 # 本说明
├── .nojekyll                 # GitHub Pages 直接发布静态文件
├── .gitignore
└── assets/
    ├── favicon.svg
    ├── claude-vscode.png      # 原图：2026-10-18_15-43.png
    ├── claude-terminal.png    # 原图：2026-10-18_15-43_1.png
    ├── codex-terminal.png     # 原图：2026-10-18_15-44.png
    ├── codex-vscode.png       # 原图：2026-10-18_15-45.png
    └── chatgpt-work.png       # 原图：2026-10-18_15-45_1.png
```

图片是原始截图的副本，原文件仍保留在上级“人工智能作业”文件夹中。网页的字体、脚本和样式都在本地，不依赖 CDN；所有站内资源使用相对路径，兼容 GitHub Pages 项目子路径。

