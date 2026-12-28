# Privacy Guard
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](LICENSE)


![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

> A comprehensive browser fingerprint privacy extension. Merge of four focused anti-fingerprinting tools into one unified Chrome Manifest V3 extension.

## 项目简介 / About

**Privacy Guard** 是一个综合性的浏览器指纹隐私防护扩展。它把四个独立且经过验证的指纹防护模块合并到一个统一的 Chrome Manifest V3 扩展中，在保持各自原有能力的同时，减少了脚本注入冲突和重复工作。

This is a comprehensive browser fingerprint privacy extension. It merges four proven anti-fingerprinting modules into a single unified Chrome Manifest V3 extension while preserving each module's original capabilities and reducing script-injection conflicts.

## 功能特性 / Features

### 1. Fingerprint Jammer
- Canvas `toDataURL` / `toBlob` 像素级随机噪点注入（临时 Canvas 复制，不影响页面渲染）
- WebGL 指纹干扰：固定 `UNMASKED_VENDOR_WEBGL` / `UNMASKED_RENDERER_WEBGL`
- Navigator 属性标准化：`hardwareConcurrency`、`deviceMemory`、`platform`、`languages`、`maxTouchPoints`
- Screen 属性固定：分辨率、可用尺寸、`colorDepth`、`pixelDepth`
- AudioBuffer 极微弱浮点噪声注入（稀疏采样）

### 2. Anti-Fingerprint Fixer
- `Function.prototype.toString` 篡改检测修复，防止指纹脚本通过 toString 反查自定义 hook
- Canvas toDataURL 稳定化（基于内容特征的固定哈希尾部，消除随机噪声波动）
- AudioContext `createOscillator` / `start` 行为修正，并伪装 native code 格式
- TTS 语音伪装：固定返回日语语音列表（匹配 JP IP 环境）

### 3. Timezone Spoofer
- 拦截并统一 `Intl.DateTimeFormat`，强制覆盖 `timeZone` 为 `America/Los_Angeles`
- 拦截 `Date.prototype.getTimezoneOffset`，返回固定 UTC-8 偏移
- 修正 `Date.prototype.toString` / `toLocaleString` 中的 GMT 信息，避免暴露真实时区

### 4. CJK Font Guard
- Canvas 2D `font` 存取器 hook：对 `measureText` / `fillText` / `strokeText` / `TextMetrics` 统一净化
- `document.fonts.check()` / `load()` 过滤保护字体
- `new FontFace(... src: local("..."))` 探针拦截
- Popup 开关：通过 `chrome.storage` 控制是否启用中文字体探测屏蔽，bridge 事件实时同步到 content script
- 默认保护字体：微软雅黑、苹方、宋体/黑体/楷体、思源黑体/宋体、Noto CJK、细明体等

## 文件结构 / File Structure

```
privacy-guard/
├── manifest.json         # Chrome Manifest V3 配置
├── content.js            # 主内容脚本，合并所有指纹防护逻辑
├── bridge.js             # Popup ? Content 状态同步桥接
├── popup.html            # 扩展弹窗页面
├── popup.js              # 弹窗交互逻辑
├── popup.css             # 弹窗样式
├── icon16.png            # 扩展图标
├── icon48.png
├── icon128.png
└── README.md             # 项目说明
```

## 安装说明 / Installation

### 开发者模式加载 / Load in Developer Mode

1. 下载或克隆本项目到本地
2. 打开 Chrome，进入 `chrome://extensions/`
3. 右上角开启「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择本项目根目录（`privacy-guard/`）
6. 安装完成后，点击扩展图标即可打开 CJK Font Guard 开关面板

### 权限说明 / Permissions

- `storage`：用于保存 CJK Font Guard 开关状态

## 使用说明 / Usage

### 默认行为 / Default Behavior

安装后扩展会自动在全部页面以 `document_start` + `MAIN world` 注入 `content.js`，以下防护默认激活：

- Canvas / WebGL / Audio / Navigator / Screen 指纹随机化/标准化
- Function.toString 篡改修复与 native code 伪装
- 时区伪装为 `America/Los_Angeles` (UTC-8)
- 中文字体探测屏蔽默认开启

### CJK Font Guard 开关 / Toggle CJK Font Guard

点击浏览器工具栏上的扩展图标，可打开弹窗控制中文字体探测屏蔽：

- **开启**：Canvas 宽度探测、`document.fonts` API、`@font-face local()` 探针均会返回“未安装”一致结果
- **关闭**：页面可正常探测本机已安装的中文字体

开关状态会通过 `chrome.storage.local` 持久化，并在所有标签页中实时生效。

## 技术细节 / Technical Details

### 注入顺序 / Injection Order

- `content.js`：`run_at: document_start`，`world: MAIN`，`all_frames: true`，确保在所有页面脚本之前执行，避免被检测到 hook 痕迹
- `bridge.js`：`run_at: document_start`，`all_frames: true`，负责从 `chrome.storage` 读取用户开关并分发 `__cjkFontGuardSet` 自定义事件

### toString 伪装策略 / toString Disguise Strategy

扩展内部维护一个 `disguise Map`，对所有被替换的函数统一返回标准格式：

```
function name() { [native code] }
```

通过 Proxy 统一拦截 `Function.prototype.toString`，既修复 Anti-Fingerprint Fixer 的 toString 检测漏洞，也为 CJK Font Guard 的所有自定义 hook 提供一致的 native code 伪装。

### Canvas 双重处理 / Dual Canvas Protection

Fingerprint Jammer 对 Canvas 像素注入随机噪点，Anti-Fingerprint Fixer 在此基础上对 toDataURL 结果追加固定内容哈希尾部。两者叠加既实现了不可预测的像素变化，又保证了同一 Canvas 在不同时间返回的 base64 具有稳定的尾部特征，降低被熵值分析识别的概率。

## 兼容性 / Compatibility

- Chrome 88+ （Manifest V3）
- Edge 88+
- 其他基于 Chromium 的现代浏览器

## 已知限制 / Known Limitations

- 时区伪装目前固定为 `America/Los_Angeles`，如需切换请修改 `content.js` 中的 `targetTimezone`
- Audio 指纹噪声非常微弱，仅用于改变浮点运算结果；如需更强保护可调整采样密度
- WebGL 厂商/渲染器目前固定为 `Intel Inc.` / `Intel Iris OpenGL Engine`

## 开源协议 / License

MIT
