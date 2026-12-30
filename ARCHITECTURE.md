# Museum

直接打开 index.html，无需构建。gamecoach.html 兼容旧入口，fineprint.html 可直达 Fineprint。hall.html 可直达 Hall 作品墙。发布时保留四个 HTML、hall.js、gamecoach.js、layout 和 assets。跨站认证规范见 Estate/README.md。

## 墙面与部件

- 默认显示 GameCoach。左右箭头、方向键与触屏滑动在 GameCoach、Fineprint 和 Hall 之间循环。右上角菜单可直接选择作品或前往 Hall 和 Profile。
- assets/gamecoach/ 下的 14 个透明 PNG 从用户提供的插画提取，wall.webp 是补绘的背景。桌面遮挡处做了填补，连接线由 index.html 中的 SVG 绘制。
- layout/parts.css 使用原图 1672 × 941 的百分比坐标，layout/gamecoach.css 控制交互和缩放。替换等比例素材无需改变坐标。
- gamecoach.js 包含示例阵容、预写的 Quick 与 Coach 示例、抽屉手记和电脑入口。笔记仅保存在当前浏览器的 localStorage 中，不上传或同步。电脑中的链接通往真实项目和源码。

- assets/fineprint/ 保存 18 个从原图提取的 PNG 部件和补绘背景。layout/fineprint.css 负责按原图坐标定位和竖屏适配。合同、结算说明、账单与核对单均为 Fineprint 虚构案例的静态演示。

- assets/hall/ 中的 18 个 PNG 部件来自用户的邮局插画。雨云图案取自 Hall/art/mark.svg。hall.js 保存本机明信片、邮戳和已到访墙面，不发送邮件。信件为场景创作，地图与邮筒指向真实站点。

## 检查

安装 Playwright 和 Edge 后运行 node tests/browser.cjs。可传入已存在的截图目录。测试覆盖五种视口的部件交互、换墙、笔记持久化与 Estate 脚本加载失败时的回退。
