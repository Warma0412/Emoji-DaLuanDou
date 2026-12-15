# Emoji大乱斗网页字体

`round.woff2` 使用[霞鹜 975 圆体 SC 700W](https://github.com/lxgw/975Yuan/tree/37b753f408b25d3ab3d25cbddb5dd9dacca0289a)，版本为 26.207。游戏只保留界面所需的字形，将网页子集命名为 EmojiDaLuanDou Round Bold。字体仍按 [SIL Open Font License 1.1](OFL.txt) 单独授权，随游戏分发时请保留该许可文件。

如需在修改游戏文案后更新字体，在项目根目录运行以下命令。

```sh
python -m pip install "fonttools[woff]"
python tools/fonts/subset_font.py
```

脚本首次运行会下载[固定版本的原字体](https://raw.githubusercontent.com/lxgw/975Yuan/37b753f408b25d3ab3d25cbddb5dd9dacca0289a/TTF/LXGW975YuanSC-700W.ttf)并检查 SHA-256。离线构建可提前将该文件保存到 `tools/fonts/LXGW975YuanSC-700W.ttf`。游戏运行时只加载本地 WOFF2 文件。
