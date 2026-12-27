# Museum · 模块维护指南

直接打开 index.html。本站独立运行，使用普通脚本和 CSS，不依赖构建或 Estate。发布时保留入口、adaptive-motion.js、app.js、museum.css、collection、layout、modules、shared 和引用的静态资源。previews 和 tests 只用于本地开发。

## 从设计需求定位文件

- 页面位置与响应式排列在 layout/。museum.css 只负责载入样式。shared/ 管理变量、排版、公共按钮和对话框基础样式。
- index.html 保留静态语义结构和唯一馆藏正文。禁用 JS 可直接阅读。collection/ 负责解析。不要复制正文，保留作品与分类锚点。
- app.js 组装展厅、目录与资料，负责当前筛选和地址同步。各模块通过回调通信。
- modules/navigation 管理站点导航与目录入口。backdrop 管理背景字样。caption、guide、counter 分别管理标注、提示、计数。catalogue 管理抽屉与筛选，details 管理资料对话框。
- modules/gallery/gallery.js 管理卡片序列与舞台。card/ 负责封面与容器适配，controls/ 处理滚轮、拖动与键盘。motion/ 独立管理参数、几何与缓动。低帧率与系统减少动效由 adaptive-motion.js 提供。
- 组件专有图片就近放在组件下的 assets/。全站图片、图标、字体按需放在根目录 assets/。无需空占位目录。

## Gallery 对外接口

用 RaineyMuseum.createGallery(room, options) 挂载。容器应有明确尺寸和定位，内部提供可聚焦的 data-spiral-stage 和 data-gallery-empty 节点。参见 previews/gallery.html。默认只监听容器键盘事件，完整展厅传 keyboard 为 window。onChange(entry,index,total) 更新标注和计数，onSelect(entry) 打开资料。settings 可传入独立动画参数，避免修改全局默认值。

setCollection(items,index) 装入作品，next()、previous() 前后移动，goTo(index) 立即定位，setProgress(value,immediate) 控制连续进度。resize() 重算容器，focus() 聚焦舞台，destroy() 清理事件、观察器与动画。替换实例前先销毁旧实例。

## 设计保护与版本

普通优化默认保留已有表现。先阅读 modules.json，再明确本次允许改动的模块。locked 需要明确点名修改，preserve 默认保留，editable 也仅限本次范围。锁定是工作约定与文件校验，不能阻止编辑器写入。共享样式与 HTML 可能间接影响组件，仍要复查页面。

在 Museum 下运行以下命令（Node 22+）。

- node check-modules.cjs 对照本地基线，任何未声明的正式代码变化都返回失败。
- node check-modules.cjs --allow=layout --allow=navigation 只允许布局与导航变化。名称按 modules.json，子模块单独声明。检查覆盖正式文件，预览、文档、测试和清单自身用 git diff 复核。
- node tests/reference.cjs 用本地 Git 版本 fee122f 核对馆藏原文和轨迹。正式改变内容或轨迹后需复核测试基准。
- node tests/browser.cjs 需要开发环境可解析 playwright 且已安装 Edge。可加 capture 或 compare 和已有截图目录，在同一环境保存或严格比较三种视口。字体和渲染的微小差异也会触发失败。
- 直接打开 previews/ 下的 gallery、motion、card、catalogue 四个 HTML。示例内容仅作演示。动画参数只在当前预览生效。
- 确认效果后才运行 node check-modules.cjs --allow=layout --record --version=1.0.1 更新获准模块。新增或移除整个模块时手动审查清单。将清单和文件一起提交到 Museum 自己的 Git 仓库。
- git log -- modules/gallery/motion 查看历史。恢复前先检查工作区并保存未提交更改，使用 git restore --source=<版本> -- modules/gallery/motion 仅恢复该目录，再核对清单和集成效果。不要整站回滚来替换单个模块。
