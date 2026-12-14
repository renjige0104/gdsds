# 广东圣诞树 · 省凳

47 张红胶凳，六层松枝和彩球，树顶一只金色蝴蝶结。拖动旋转，滚轮或双指缩放，长按让红凳散开，松手重新叠好。也可以在「手势控制」中开启摄像头，张开手掌或捏合。

- 在「圣诞布置」里切换爱心、银河、漂浮或圣诞树，调整颜色、灯光、飘雪和音乐。
- 在「回忆相册」上传本地照片或开启冬夜示例相框。指向或点选相框展开，握拳、点击大图或按 Esc 收回。
- 网页版可把名字、祝福、配色和场景设置放进分享链接。收到链接的人能读取这些内容。照片和自选音乐保存在当前浏览器，不会随链接发送。
- 从普通网址打开会直接进入场景，收到祝福链接时会先播放开场动画。

## 运行和打包

使用 Node.js 22.12 或更高版本。

```sh
npm install
npm run dev
npm run build
node scripts/standalone.mjs
```

网页构建产物在 `dist/`，可部署到静态网站。单文件版在 `dist-single/广东圣诞树.html`，双击即可打开，使用内置八音盒音乐，支持本地保存祝福。手势识别需要浏览器允许摄像头访问，建议使用 HTTPS 或 localhost。手机默认轻量模式，可用 `?full` 强制完整渲染，或用 `?lite` 强制轻量模式。

运行 `node scripts/test-gallery.mjs` 和 `node scripts/test-wish.mjs` 可检查相册交互与祝福链接。

## 素材与许可

- 代码以 MIT License 开源，详见 [LICENSE](LICENSE)
- Cormorant Garamond 与 Noto Serif SC 按 SIL Open Font License 分发，许可文件位于 `public/fonts/`
- 手势识别使用 [MediaPipe Hands](https://developers.google.com/mediapipe)（Apache-2.0）
- 默认音乐为外链 Ikson《Christmas》；外链不可用时播放项目内生成的《Silent Night》八音盒编曲

基于 [Aurora Noel](https://github.com/wdaaaa/aurora-noel) 与 [sdkl](https://github.com/renjige0104/sdkl) 改编，保留原作者许可。
