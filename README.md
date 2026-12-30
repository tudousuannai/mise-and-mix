# Mise & Mix 1.0

个人厨房与家庭酒吧。纯静态单页，无构建步骤，无运行时第三方依赖。

## 打开与部署

- 电脑快速试用可以直接用现代浏览器打开 index.html。请将 assets 和其他文件保留在同一项目内。file 协议下存储行为因浏览器而异，建议正式记录前先确定固定访问地址。
- 本地完整试用可在解压目录中运行 `python -m http.server 8080 --bind 127.0.0.1`（需要已有 Python 3），访问 http://127.0.0.1:8080/ 。这是可选的静态文件预览，不需要应用后端。
- 手机使用建议部署到 GitHub Pages。创建仓库，将解压后的文件和 assets 目录提交到 main 分支根目录，保证 index.html 位于最外层。进入 Settings → Pages → Build and deployment，Source 选择 Deploy from a branch，选择 main 和 / (root)，点击 Save。发布完成后在 Pages 中打开站点地址，通常是 https://用户名.github.io/仓库名/ 。[GitHub 官方说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- 在 Android Chrome 中在线打开 HTTPS 站点，等待首页加载完成，从浏览器菜单选择添加到主屏幕或安装应用。离线缓存需要 HTTPS 或 localhost。直接打开文件时不启用 Service Worker。
- 仅上传应用文件。请勿把个人备份放进公开仓库。部署不会同步本地记录。更换浏览器、设备或网址前先导出 JSON，再在新位置导入。

## 第一次使用

首次打开会生成 23 份菜谱、23 份酒单和 10 种示例现有食材。已有数据和旧版备份会一次性补入最多 20 道家常菜和 20 款鸡尾酒，跳过同名配方。新增配方不会修改现有食材或采购清单，删除后刷新也不会重新出现。

家常菜为家庭小份，主食约 1–2 人份，酒单按单杯调制。水按步骤添加，水果按采购单位列出，榨汁时以步骤中的体积为准。新增配方未预设照片、评分或收藏。菜式和技法参考 [The Woks of Life 番茄炒蛋](https://thewoksoflife.com/stir-fried-tomato-and-egg/)、[葱油拌面](https://thewoksoflife.com/soy-scallion-noodles-cong-ban-mian/)、[红烧肉](https://thewoksoflife.com/shanghai-style-braised-pork-belly/) 等，鸡尾酒比例主要参考 [国际调酒师协会 IBA 酒单](https://iba-world.com/cocktails/all-cocktails/)，用量与步骤按家庭制作调整。

1. 在 Pantry 直接输入食材名称，从下拉菜单选择分类。厨房和酒吧共享同一目录。食材改名会同步显示在关联配方中。编辑旧记录时可以保留原分类。
2. 在 Kitchen 或 Bar 添加配方。可以选已有食材，也可以输入新名称。只有加入 Pantry 才表示家中已有。基酒文字用于描述，需要采购的基酒也填入配料行。评分 0 表示未评分。点击爱心切换收藏，进入详情后用铅笔编辑心得。
3. 从详情添加缺少的食材，或在 Shopping 一次勾选多份配方。只按食材种类合并，保留手动添加的项目和已购状态。已有同名已购项时，若要再次购买，请取消勾选或清空已完成项后再生成。采购清单与 Pantry 分开维护，勾选不会自动入库。
4. 表单点保存后立即写入 localStorage，收藏、勾选和确认删除也立即保存。未提交的表单没有草稿。右上角滑杆图标打开数据管理。JSON 备份含图片、配方、心得、收藏和采购状态。导入会校验格式及引用，确认后整体替换现有数据。

## 文件

| 路径 | 用途 |
| --- | --- |
| index.html | 单页入口 |
| style.css | 深色主题、表单和响应式布局 |
| app.js | 页面、操作、图片压缩和保存恢复 |
| data.js | 示例数据、食材引用与备份校验 |
| assets/ | 六张本地示例照片，来自 Unsplash，文件名对应 images.unsplash.com/photo- 后的图片标识 |
| manifest.webmanifest、icon.png、sw.js | 安装信息、桌面图标与离线缓存 |
| README.md | 使用、部署及验收说明 |

本地键为 `mise-mix-v1`。ingredients 存食材定义，pantry 只存家里已有的编号。recipes 中的 items 用 ingredient_id 引用定义，amount、unit 仅用于展示。移出 Pantry 后，配方仍引用的定义保留。shopping 只记录编号、名称和完成状态。

## 验收与限制

使用独立临时配置的 Edge Chromium 和本地静态站点进行触控模拟，测试用的 Playwright 不属于应用依赖。

| 检查 | 结果 |
| --- | --- |
| 320、360、412、430 像素宽五页切换，320 像素表单宽度 | 通过，未检测到横向溢出 |
| 390 × 844 和 1280 × 920 首页截图 | 通过 |
| 新增、编辑、删除现有食材 | 通过 |
| 菜谱与酒单新增、收藏、详情、编辑心得、删除，菜谱上传图片 | 通过 |
| 两类配方共用蜂蜜编号，用量由 15 改到 99 | 通过，现有食材列表不变 |
| 混合选择及重复生成，跳过已有食材，移出后重新提取 | 通过，同名缺料仅一项 |
| 手动增改删采购项、勾选和清空已购 | 通过 |
| 普通刷新、离线重载、导出后删除再恢复、拒绝错误食材引用 | 通过，恢复数据与原数据逐项一致 |

未在实体 Android 设备上安装测试，也未实际发布到 GitHub。浏览器的安装入口、文件选取和存储额度可能不同。图片会压缩为最长边 900 像素的 JPEG，大量图片仍可能用完 localStorage。保存失败时会提示，并保留上次成功保存的数据。清除站点数据会丢失记录。避免同时在多个标签页编辑。食材名称忽略首尾空格、兼容字符及英文大小写，不合并别名。
