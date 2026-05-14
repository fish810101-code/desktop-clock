# 花一个下午，用 Electron 搓了个桌面小时钟

> 没有产品文档，没有设计稿，只有一个念头：我要一个好看的桌面时钟。

---

事情是这样的。

某个周末下午，我盯着电脑屏幕右下角那个小小的数字时间，忽然觉得很没劲。**我想要一个能一眼看清的、好看的、指针会动的钟。**

翻了翻应用商店，要么带广告，要么长得像 Windows XP 时代的产物，要么功能多到让人焦虑——我就只是想看个时间而已啊。

于是打开 VS Code，决定自己搞一个。

---

## 技术选型：别想太多，先跑起来

需求很明确：

1. **圆形的**——传统指针钟面的样子
2. **透明的**——不能是个方方正正的窗口，太丑
3. **置顶的**——不能被其他窗口挡住
4. **能拖拽**——想放哪放哪
5. **支持多时区**——有时需要看一眼海外的时间

脑子里闪过几个方案：Python + tkinter？太丑。C# WinForms？不想开 Visual Studio。最后选了 **Electron**——虽然很多人喷它吃内存，但做一个 280x280 像素的小时钟，能吃多少？而且 Canvas 画钟面天生就是一把好手。

> 再说了，写前端写习惯了，一把 `npx electron .` 就起来了，省事。

---

## 先搞个圆角窗口出来

Electron 的无边框窗口很容易：

```javascript
mainWindow = new BrowserWindow({
  width: 280,
  height: 280,
  frame: false,       // 去掉标题栏
  transparent: true,  // 窗口透明
  alwaysOnTop: true,  // 始终置顶
  skipTaskbar: true,  // 不在任务栏显示
  resizable: false,
});
```

透明窗口 + 无边框搞定了，但还有个问题：窗口本身是矩形的，内容也是矩形的，透明区域虽然看不到，但鼠标点过去还是会点到窗口。

这时候发现 Electron 有一个神奇的 API —— `setShape`。传一个矩形数组进去，窗口就会被裁剪成对应的形状。

这不就能搞个正圆了吗？

写了个函数生成圆形蒙版：

```javascript
function createCircularMask(size) {
  const center = size / 2;
  const radius = size / 2;
  const mask = [];

  for (let y = 0; y < size; y++) {
    const dy = y - (center - 0.5);
    if (Math.abs(dy) > radius) continue;
    const halfWidth = Math.sqrt(radius * radius - dy * dy);
    const x = Math.floor(center - halfWidth);
    const w = Math.ceil(2 * halfWidth);
    mask.push({ x, y, width: w, height: 1 });
  }

  return mask;
}
```

不复杂，就是逐行扫描，算出每一行能切多少像素。效果立竿见影——**窗口真的变圆了**。

---

## Canvas 画钟面：回到高中数学课

接下来是最有意思的部分——用 Canvas 把钟面画出来。

### 刻度

60 个小刻度 + 12 个大刻度。每隔 6 度画一根线，遇到整点就画粗一点。

```javascript
for (let i = 0; i < 60; i++) {
  const angle = (i * 6 - 90) * (Math.PI / 180); // -90 是为了从12点方向开始
  const isHour = i % 5 === 0;                     // 5的倍数就是整点刻度
  const inner = isHour ? radius * 0.78 : radius * 0.84;
  const outer = isHour ? radius * 0.95 : radius * 0.92;
  // ...画线
}
```

高中数学里学的三角函数 `cos`、`sin`，工作了这么多年，终于又派上用场了。

### 指针

时针、分针、秒针——三根线，角度不一样：

- 秒针：每秒走 6 度，顺便加上毫秒数做平滑过渡
- 分针：每分钟走 6 度，加上秒数/60 的小数部分
- 时针：每小时走 30 度，加上分钟/60 的小数部分

```javascript
const secondAngle = (seconds + millis / 1000) * 6;
const minuteAngle = (minutes + seconds / 60) * 6;
const hourAngle   = (hours + minutes / 60) * 30;
```

秒针用红色，时针和分针用白色，中心点再加个小红点——这个配色参考了一些经典腕表的设计，红白黑三色，简洁耐看。

### 日期和城市名

钟面下半部分写上日期，切换时区时显示城市名。字体用了苹方和微软雅黑的 fallback，中英文都能好好显示。

---

## 拖拽和多时区：小功能大体验

**拖拽**很简单，监听 mousedown/mousemove/mouseup，通过 IPC 通知主进程移动窗口位置。Canvas 区域的点击默认就是拖拽，拖动的时候顺手把关闭按钮的 hover 状态清掉，避免误触。

**右键菜单**用来切换时区。Electron 的 `Menu.buildFromTemplate` 直接生成原生菜单：

```javascript
const timezones = [
  { label: '本地时间', value: 'local' },
  { label: '北京时间', value: 'Asia/Shanghai' },
  { label: '东京时间', value: 'Asia/Tokyo' },
  { label: '纽约时间', value: 'America/New_York' },
  { label: '伦敦时间', value: 'Europe/London' },
];
```

用 `toLocaleString` 的 `timeZone` 参数转换时区，不需要引入任何第三方库。

---

## 最后的样子

黑色圆形表盘，白色刻度，细细的红色秒针平滑地扫过钟面。安静地贴在桌面右上角，不争不抢。右键可以切换到不同时区，左键拖拽随意摆放。

代码总共不到 300 行，一个下午写完。整个项目就 4 个文件：

```
desktop-clock/
├── main.js       # Electron 主进程，窗口管理
├── index.html    # 页面入口
├── renderer.js   # Canvas 绘制 + 交互逻辑
└── style.css     # 不到 20 行
```

---

## 一点感悟

有时候写代码就是图个开心。不用考虑扩展性、不用管测试覆盖率、不用纠结架构模式——**想做什么就直接写，跑起来的那一刻，快乐是真实可感的。**

这大概就是 side project 的魅力吧。不为上线，不为用户增长，单纯因为"我想用这个东西"而去把它做出来。写完往桌面上挂着，每次余光扫到那个红色秒针在走，都会觉得——嗯，这个下午没白过。

---

*如果你也想试试，Node.js 环境下 `npm install electron`，把代码拷过去 `npm start` 就能跑了。祝你也写得开心。*

---

> 代码已放在 GitHub：[desktop-clock](https://github.com)（链接占位，等你真传上去再替换）
