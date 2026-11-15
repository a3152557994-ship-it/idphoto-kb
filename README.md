# 寸照精压 · 公考/教资/签证寸照裁剪与精准 KB 压缩器 (`idphoto-kb`)

100% 纯前端本地运行的证件照裁剪、智能换底与精准卡 KB 工具，包含两套严格分工的交付产物：

1. **小红书 Builder Hub 离线小工具包**（`src-minitool/` → `dist/idphoto-kb-minitool.zip`）
   - 严格遵循 `minitool-zip-builder` CSP、离线零网络、ES2017 / Chrome 61 基线；
   - `index.html` 位于 zip 根目录，外置经典脚本 `./assets/kb-engine.js` 与 `./assets/app.js`；
   - 优先调用 `window.xhs.miniTool.writeTempFile` + `saveImageToPhotosAlbum` 保存相册，并可选适配 `postNote`、`followAuthor`、`share`、`vibrateShort`、`getWindowInfo`。
2. **公网独立 Web 版 + SEO/GEO 站点**（`docs/` → GitHub Pages）
   - 公网访问：<https://a3152557994-ship-it.github.io/idphoto-kb/>
   - 单张标准尺寸裁剪、边缘色距换底、精准卡 KB 下载完全免费；
   - 6 寸冲印相纸 8 连排版（300DPI `1800×1200 px`）免费生成带水印样张，支持 **¥9.9 永久买断**（`OPC1.` Ed25519 离线验签，产品标识 `idphoto-kb`）解锁无水印打印原图与全考期 4 规格一键导出。

## 本地验证与打包

```bash
# 运行核心算法、许可证验签与小工具 zip 规范测试
node --test tests/kb-engine.test.mjs

# 打包小红书离线小工具（必须进入 src-minitool 内部压缩，确保 index.html 在 zip 根目录）
cd src-minitool && zip -r ../dist/idphoto-kb-minitool.zip . -x '*.DS_Store'
```

## 联系与激活码获取

- 接单邮箱：`3152557994@qq.com` / `a3152557994@gmail.com`
