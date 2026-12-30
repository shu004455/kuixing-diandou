# 魁星点斗

[**点击在线试玩**](https://shu004455.github.io/kuixing-diandou/) · 手机也可以扫码打开

<img src="kuixing-qr.png" width="164" height="164" alt="魁星点斗网页试玩二维码">

等朱笔的笔尖对准正上方，点「出笔」，一次飞行最多点亮 333 颗星。电脑也可以用空格键。成绩和声音设置保存在本机，榜单使用模拟数据。

## 离线试玩与更新

下载仓库并解压，打开 `docs/index.html` 即可离线试玩。GitHub Pages 当前使用 `gh-pages` 分支的根目录发布。

网页使用内置资源，无需额外服务器。修改游戏后，运行 `python3 build.py` 重新生成网页，将源码和更新后的 `docs/index.html` 一同提交到 `main`，再将 `docs` 目录中的文件同步到 `gh-pages` 分支根目录。发布前请确保工程中不含敏感信息。

## 抖音小游戏

用抖音开发者工具导入 [kuixing](kuixing/) 目录。工程未绑定 AppID，正式上传前需配置自己的 AppID、接入平台必接能力并完成真机测试。更多内容见[玩法和工程说明](kuixing/README.md)。

数字字形使用 Nunito，详见[字体许可](kuixing/OFL-Nunito.txt)。
