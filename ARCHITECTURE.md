# Museum

直接打开 index.html，无需构建。gamecoach.html 兼容旧入口，fineprint.html 可直达 Fineprint。hall.html 可直达 Hall 作品墙。发布时保留全部 HTML 和 JS 文件、layout 和 assets。跨站认证规范见 Estate/README.md。

## 墙面与部件

- 默认显示 Museum。点击湖畔博物馆画作进入 GameCoach，点击铜牌查看 Museum 介绍。左右箭头、方向键与触屏滑动按 Museum、GameCoach、Fineprint、Hall、After Hours 的顺序循环。右上角菜单可直接选择作品或前往 Hall 和 Profile。
- After Hours 在首页左侧，可通过 index.html#dusk 直达。dusk.js 控制全馆壁灯、笼门与黑鸟。layout/dusk.css 在 main.night 上叠加统一夜色，换墙保留，刷新后默认亮灯。灯光与网址无关，墙纸保持不变。物品栏和站点认证位于遮罩外。
- 点击画框可凑近，远近景共用 assets/dusk/frame-detail.webp 和同一幅画，只有侧门能切换开合。鸟笼和栖鸟的倒影沿水面翻转。夜晚且侧门打开时，黑鸟从横杆飞出，羽毛同时脱落并飘到长椅上。放飞时立即保存羽毛位置，尚未拾取时为 bench。亮灯、换墙或刷新均保留空笼和羽毛，已有羽毛的旧存档也视为已放飞。夜间 GameCoach 的屏幕和指示灯跟随主机电源，屏幕发光范围由玻璃轮廓裁切。
- 黑羽毛始终是同一个道具 feather。玩家拿羽毛碰到雕像鼻子后，羽毛在鼻尖轻扫三次，雕像打喷嚏并向右滑停。Hall 的墨水瓶根据羽毛所在位置切换空瓶与插有黑羽毛的整幅插画，点击可取回原羽毛。道具位置和雕像位置随其他道具保存在本机。
- 雕像移开后可取望远镜。用 Fineprint 放大镜补上物镜，保存为 fp-lens 的位置 scope。在装配近景点空柄可取回镜片。持完整望远镜拖到地图或合同时也可使用原有的放大功能。
- town.js 控制望远镜和广场。移动鼠标、单指拖动或按方向键瞄准，点击或按回车收镜。仅当视野中心落在首页画中的建筑时进入广场。画作和广场共用 assets/town/square.webp，广场另有两栋可走近的建筑。点击正中建筑回馆。
- assets/museum/ 保存独立的画灯、画框、铜牌、围绳、长椅、墙纸和木地板。layout/museum.css 让围绳底座对齐公共地板。gamecoach.html 直达 index.html#room。
- assets/gamecoach/ 下的 14 个透明 PNG 从用户提供的插画提取，wall.webp 是补绘的背景。桌面遮挡处做了填补，连接线由 index.html 中的 SVG 绘制。
- layout/parts.css 保留 GameCoach 的原图坐标，layout/gamecoach.css 控制交互。替换等比例素材无需改变坐标。
- gamecoach.js 负责换墙、菜单、信息卡、开关机与铃声，包含软盘里的阵容、教练分析和电脑入口。笔记仅保存在当前浏览器的 localStorage 中，不上传或同步。电脑中的链接通往真实项目和源码。

- assets/fineprint/ 保存 18 个从原图提取的 PNG 部件和补绘背景。layout/fineprint.css 负责按原图坐标定位和竖屏适配。合同、结算说明、账单与核对单均为 Fineprint 虚构案例的静态演示。

- assets/hall/ 中的 18 个 PNG 部件来自用户的邮局插画。雨云图案取自 Hall/art/mark.svg。hall.js 保存本机明信片、邮戳和已到访墙面，不发送邮件。信件为场景创作，地图指向真实站点，草稿只保存在 Museum。寄出后，邮筒临时保留一张待取件，最长 24 小时。

## 近景与道具

- GameCoach 的十枚棋子固定在原位，点击轮换五种分路图案。点击钟上的两支箭头，让箭头对准钟面上同色的刻点，可触发钟声和雨云印记。
- Fineprint 的打字机支持六位整数金额。点击摇柄打印，点击纸条查看。未输入时打印 Aurora 案例的核对单。木柜有四扇独立右开门，前两扇直接开，第三扇需要 GameCoach 最下层抽屉的黄铜钥匙，第四扇需要第三格内的银钥匙。解锁状态单独保存。锁孔始终保留，横向表示已经解锁。菜单可重置柜锁和两把钥匙，原位若有其他物品会移入道具栏。点击窗口只升降帘子，按铃只从传递口送出核对单。两张桌子和木柜都先靠近再打开，近景为完全打开的抽屉留出空间，开合时保持镜头固定。assets/props/ 提供远近景共用的高清部件，抽屉内部另有俯视托盘。
- Hall 的地图有五个站点入口，九格柜中点信选中，再点空格移动、点其他信交换、点原信阅读。明信片可以手写、盖章、拿起并投入邮筒。
- closeups.js 和 layout/closeups.css 控制特写、抽屉开合、道具栏与棋子。近景时禁止滑动换墙。向下三角或 Esc 逐层返回。
- 在道具栏中点选，再点使用目标，也可直接拖放。笔记本用于电脑，放大镜用于合同和地图，印章用于护照和明信片，护照用于地图。抽屉和搁板每层可以放两件道具。桌面的空位可以交换放置。明信片可以放回原位或收进抽屉，原来的明信片位置留给它。再次点击选中的物品或按 Esc 放下。棋子和物品保存在浏览器的 museum.props.v1，笔记与明信片沿用 museum.gamecoach.note 和 museum.hall.v1。

## 跨站投递与收藏

- `post-office.js` 将待取件和草稿分开。只有完成盖章和投筒才生成随机编号，站内的 Hall 链接把编号放在地址片段中，不含留言。
- Hall 在同一浏览器中通过 `mailroom.html` 请求印张。收件页仅向指定 Hall 来源发送位图和无障碍文字，仅在收到对应窗口的确认后清空该编号。投递编号仅能使用一次，Hall 会在同一浏览器内独立保存每张来件及投递时间。字迹使用 assets/lettering 中随附许可的马善政字体。
- 在 Museum 目录运行 `node tests/delivery.cjs`，默认从两个相邻的仓库加载页面，在隔离浏览器中测试跨站取件和防止重放。加 `--live` 可测试已发布版本。

## 新作品的构图

在 index.html 地址末尾加 `?guides` 即可边切墙边检查。青线是踢脚线下沿，虚线框是主要物件的范围。直接对照 Fineprint 可打开 `index.html?guides#fineprint`。

- layout/stage.css 统一墙纸、踢脚线、地板和主体缩放。以 GameCoach 的 1672 × 941 画布为基准，踢脚线从 y=664 延伸到 y=690，地板从屏幕高度 73.33% 处开始。换墙时只换纸面和地板材质。
- 主体框 x=449–1223，y=206–712。桌脚或柜台底边落在 y=712 左右。首页围栏和长椅位于前景，底边分别在 y=735 和 y=767。吊链可以伸出框顶。竖屏时主体等比缩小，仍以踢脚线下沿为锚点。
- 新墙使用 class="scene"，设置独立的 --paper、--boards 和 --floor-size。在部件样式中用 --x、--y、--w 指定设计画布上的左边、顶边、宽度，图片按原比例显示。桌面、抽屉和摆件成组调整，墙上挂件可以另排。
- 在 tests/browser.cjs 中切换到新墙后调用 checkStage，核对边界、基线和交互。

## 检查

安装 Playwright 和 Edge 后运行 node tests/browser.cjs 和 node tests/drawers.cjs。可传入已存在的截图目录。测试覆盖五种视口的近景、部件交互、换墙、棋子与道具和笔记持久化与 Estate 脚本加载失败时的回退。
