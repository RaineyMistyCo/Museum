# Museum

直接打开 index.html。发布时保留 index.html、layout/foyer.css 和 assets/door.svg，无需构建。

跨站认证由 Estate 提供，接入规范见 Estate/README.md。

安装 Playwright 和 Edge 后，运行 node tests/browser.cjs 检查四种视口、跨站链接与认证脚本加载失败时的回退。
