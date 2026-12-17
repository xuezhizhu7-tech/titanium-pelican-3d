# 钛合金鹈鹕骑钻石自行车（Three.js + 自定义 GLSL 复现）

参照 DeepSeek V4.1-Flash-1214 更新公告中的演示画面，使用 Codex 按中文复现提示词独立编写的 3D 交互网页（未使用官方演示源代码）。

## 在线预览与直接下载

- **在线 3D 预览**：https://xuezhizhu7-tech.github.io/titanium-pelican-3d/
- **离线单文件 HTML 直接下载**（内置 Three.js，断网双击浏览器即可打开）：
  https://github.com/xuezhizhu7-tech/titanium-pelican-3d/releases/download/v1.0.0/pelican.html
- **完整源码包直接下载**（含拆分源码与构建脚本）：
  https://github.com/xuezhizhu7-tech/titanium-pelican-3d/releases/download/v1.0.0/pelican-source.zip

## 使用与交互

1. 下载 pelican.html 后，直接用支持 WebGL 2 的桌面浏览器双击打开即可离线运行。
2. 鼠标拖动 360° 旋转、滚轮缩放、空格键暂停骑行。
3. 顶部可切换 **日蚀金 / 月光银 / 玫瑰铜** 三种灯光；左下角可切换 **全景 / 鸟喙 / 羽翼 / 传动** 视角；右下角支持复位视角与隐藏界面。

## 文件说明与本地构建

- pelican.html / index.html：已打包 Three.js 的离线单文件成品
- ird.js：钛合金鹈鹕模型与动画逻辑
- ike.js：钻石自行车模型、自定义 GLSL 切面着色器与传动逻辑
- main.js：主场景、灯光方案、相机视角与交互控制
- page.html：页面排版与控制栏样式
- uild.mjs：使用 esbuild 打包单文件离线网页的脚本
- 提示词.txt：本次复现使用的完整中文提示词

如需自行修改源码并重新打包离线单文件，请安装 Node.js 后在仓库目录执行：

`ash
npm ci
node build.mjs
`

## 许可说明

本仓库为独立复现作品，未使用 DeepSeek 官方演示源代码。内嵌的 Three.js 遵循 MIT 协议，详见 THREE-LICENSE.txt。