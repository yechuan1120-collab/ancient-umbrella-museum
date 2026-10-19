# 古伞文化馆

原生 HTML、CSS、JavaScript 与 Three.js 0.169.0 的本地网站，无需安装 npm 依赖。

## 预览

在此文件夹打开终端，运行 `node server.mjs`，访问 http://127.0.0.1:4288/ 。不要直接双击 HTML 文件，浏览器需通过 HTTP 加载模块。

- `index.html`：官网首页，含八类伞图鉴、四步工艺与赏伞入口。
- `experience.html`：三维赏伞页。拖动可不限方向旋转，滚轮/双指缩放；方向键亦可旋转，加减键缩放。可切换八种几何形态、八种纹样，开合、自动旋转、重置与全屏。
- `src/data.js`：伞种名称、形态参数、介绍、出处。
- `src/umbrella.js`：参数化几何与 WebGL 渲染。720°为全方位展示的交互用语，使用四元数旋转，不限制水平/垂直转动。
- `src/main.js`：页面与交互。
- `experience.css`：已确认的赏伞页视觉改版，包含桌面三栏与手机纵向布局；独立于首页样式。
- `assets/`：本项目生成的视觉素材。
- `vendor/three.module.js`：本地 Three.js 依赖，浏览页面时不依赖外部 CDN。

## 验证

使用 `node --check server.mjs`、`node --check src/main.js`、`node --check src/umbrella.js` 和 `node --check src/data.js` 检查语法。支持 npm 的环境也可运行 `npm run check`。

## 内容与素材

介绍标注了地域工艺、礼俗主题、主题设计和场景设计。非遗与博物馆资料来源见数据文件及页面来源入口，主题名不等同于独立历史伞种。模型属于艺术示意，不作为文物测绘复原。实拍风格图像与纹样由内置 ImageGen 生成，并非下载的原文素材包。

目前为本地预览，尚未绑定域名或公开上线。
