# Museum

序厅使用 index.html、layout/foyer.css 和 assets/door.svg。新房间入口按编号添加到 #guide 的有序列表，aria-current 只标记当前房间。跨站认证接入见 Estate/README.md。

旧馆藏正文保存在 collection/catalogue.html.txt。此前的展厅代码、素材与预览保留在仓库中，首页不加载这些文件。

- node tests/browser.cjs 使用 Playwright 和 Edge 检查三个视口与认证回退。
- node tests/reference.cjs 核对归档正文与旧画廊轨迹。
- node check-modules.cjs 核对模块基线。
