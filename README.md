# 魁星点斗

等朱笔的笔尖对准正上方，点「出笔」，一次飞行最多点亮 333 颗星。电脑也可以用空格键。成绩和声音设置保存在本机，榜单使用模拟数据。

## 网页试玩

直接打开 `docs/index.html` 即可离线试玩。要用 GitHub Pages 发布，进入仓库 Settings → Pages，选择 Deploy from a branch，设置为 `main` 和 `/docs`，保存后等待部署完成。

网页使用内置资源，无需额外服务器。修改游戏后，运行 `python3 build.py` 重新生成网页，并一同提交更新后的 `docs/index.html`。发布前请确保工程中不含敏感信息。

## 抖音小游戏

用抖音开发者工具导入 [kuixing](kuixing/) 目录。工程未绑定 AppID，正式上传前需配置自己的 AppID、接入平台必接能力并完成真机测试。更多内容见[玩法和工程说明](kuixing/README.md)。

数字字形使用 Nunito，详见[字体许可](kuixing/OFL-Nunito.txt)。
