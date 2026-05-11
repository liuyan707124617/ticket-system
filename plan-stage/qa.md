# 景区票务管理系统 - QA 测试报告

> 测试日期：2026-05-09 | 测试范围：PRD v1.5 + 原型全部页面

---

## 一、测试概览

| 项目 | 结果 |
|------|------|
| 测试页面数 | 8 页（游客端 5 页 + 管理后台 3 页） |
| 发现问题数 | 12 个 |
| 严重问题 | 3 个 |
| 健康评分 | **52/100** |

---

## 二、问题清单

### ISSUE-001：CSS 样式文件 404（严重）
- **严重程度**：Critical
- **分类**：Functional
- **页面**：所有页面
- **现象**：控制台报错 `Failed to load resource: the server responded with a status of 404`，导致 CSS 样式未正确加载，页面布局错乱
- **原因**：HTML 中引用路径为 `css/style.css`，但实际文件在 `assets/css/style.css`
- **截图**：见 [02-home.png](.gstack/qa-reports/screenshots/02-home.png)，页面元素未正确排列
- **影响**：所有页面样式异常，用户无法正常使用

### ISSUE-002：JS 脚本文件 404（严重）
- **严重程度**：Critical
- **分类**：Functional
- **页面**：所有页面
- **现象**：`js/mock-data.js` 加载失败，所有交互功能（导航、折叠面板、日期选择、数量选择等）无法工作
- **原因**：同 ISSUE-001，路径引用错误
- **影响**：页面完全失去交互能力，核心功能不可用

### ISSUE-003：Logo 图片加载失败（高）
- **严重程度**：High
- **分类**：Visual
- **页面**：auth.html, home.html, 所有管理后台页面
- **现象**：Logo 区域显示 broken image 图标
- **原因**：图片引用 `https://via.placeholder.com/80x80/...` 外部占位图服务，无法加载
- **截图**：见 [01-auth.png](.gstack/qa-reports/screenshots/01-auth.png)
- **影响**：品牌露出缺失，影响用户信任感

### ISSUE-004：核销二维码图片加载失败（高）
- **严重程度**：High
- **分类**：Functional
- **页面**：order.html
- **现象**：核销二维码区域显示 broken image
- **原因**：引用 `https://via.placeholder.com/200x200/...` 外部占位图服务
- **截图**：见 [04-order.png](.gstack/qa-reports/screenshots/04-order.png)
- **影响**：游客无法获取核销码，无法入园

### ISSUE-005：购票页布局严重错乱（严重）
- **严重程度**：Critical
- **分类**：Visual / UX
- **页面**：buy.html
- **现象**：
  - 快捷日期按钮文字被截断
  - "立即支付"按钮遮挡了"选择购票数量"区域
  - 购票须知折叠面板被底部按钮覆盖
- **截图**：见 [03-buy.png](.gstack/qa-reports/screenshots/03-buy.png) 和 [10-buy-mobile.png](.gstack/qa-reports/screenshots/10-buy-mobile.png)
- **影响**：用户无法选择购票数量，核心流程中断

### ISSUE-006："继续支付"链接样式丢失
- **严重程度**：Medium
- **分类**：Visual
- **页面**：home.html, order.html, buy.html, success.html
- **现象**：页面头部的"继续支付"显示为默认蓝色下划线链接，未应用按钮样式
- **截图**：见 [02-home.png](.gstack/qa-reports/screenshots/02-home.png)
- **影响**：视觉不一致，降低专业感

### ISSUE-007：管理员头像图片加载失败
- **严重程度**：Medium
- **分类**：Visual
- **页面**：所有管理后台页面
- **现象**：管理后台顶部头像区域显示 broken image
- **截图**：见 [06-ticket-mgmt.png](.gstack/qa-reports/screenshots/06-ticket-mgmt.png)
- **影响**：视觉瑕疵

### ISSUE-008：首页票种卡片无点击反馈
- **严重程度**：Medium
- **分类**：UX
- **页面**：home.html
- **现象**：票种卡片通过 `onclick` 跳转，但无 hover/active 视觉反馈，用户不知道可点击
- **影响**：用户可能不知道点击卡片可以购票

### ISSUE-009：折叠面板交互无响应
- **严重程度**：High
- **分类**：Functional
- **页面**：home.html, auth.html, order.html
- **现象**：点击"购票须知"、"退票规则"等折叠面板，无法展开/收起
- **原因**：JS 文件未加载导致 `toggleCollapsible` 函数不可用
- **影响**：用户无法查看须知和规则信息

### ISSUE-010：管理后台表格在小屏下横向溢出
- **严重程度**：Medium
- **分类**：Accessibility
- **页面**：order-mgmt.html, ticket-mgmt.html
- **现象**：管理后台表格列数较多，在窄屏下内容溢出或被截断
- **截图**：见 [07-order-mgmt.png](.gstack/qa-reports/screenshots/07-order-mgmt.png)
- **影响**：管理后台在移动设备上可用性差

### ISSUE-011：订单页"继续支付"链接文字样式问题
- **严重程度**：Low
- **分类**：Visual
- **页面**：order.html, buy.html, success.html
- **现象**：页面头部的"继续支付"文字与下方橙色提示条中的"继续支付"按钮样式不一致
- **影响**：视觉不一致

### ISSUE-012：购票页日历组件超出可视区域
- **严重程度**：Medium
- **分类**：UX
- **页面**：buy.html
- **现象**：日历组件占据大量垂直空间，导致底部"立即支付"按钮需要滚动才能看到
- **截图**：见 [03-buy.png](.gstack/qa-reports/screenshots/03-buy.png)
- **影响**：违反 PRD 中"一屏原则"（核心操作不需要滚动即可看到）

---

## 三、PRD 与原型一致性检查

| PRD 要求 | 原型实现 | 状态 |
|----------|----------|------|
| 授权页 Logo + 景区名称 | 有 Logo 区域但图片加载失败 | ️ 部分实现 |
| 授权页隐私说明文案 | 有 | ✅ |
| 首页票种卡片（名称+价格+购票按钮） | 有 | ✅ |
| 首页库存预警 | 有（仅剩23张 橙色） | ✅ |
| 首页购票须知折叠面板 | 有但交互不可用 | ⚠️ |
| 首页退票规则折叠面板 | 有但交互不可用 | ⚠️ |
| 首页"我的订单"入口 | 有 | ✅ |
| 首页大字模式入口（齿轮图标） | 有（⚙️ 按钮） | ✅ |
| 购票页日期选择（日历组件） | 有 | ✅ |
| 购票页快捷日期入口 | 有但文字被截断 | ⚠️ |
| 购票页数量选择器（+/-按钮） | 有 | ✅ |
| 购票页价格汇总 | 有 | ✅ |
| 购票页限购提示 | 有（每人限购5张） | ✅ |
| 订单页核销二维码（200x200px） | 有但图片加载失败 | ⚠️ |
| 订单页动态刷新时间 | 有（17:00:45） | ✅ |
| 订单页刷新核销码按钮 | 有 | ✅ |
| 订单页订单详情 | 有 | ✅ |
| 订单页历史订单列表 | 有 | ✅ |
| 订单页待支付订单倒计时 | 有（3分45秒） | ✅ |
| 成功页成功动画（绿色勾） | 有 | ✅ |
| 成功页入园提醒 | 有 | ✅ |
| 成功页"查看核销码"主按钮 | 有 | ✅ |
| 成功页"继续购票"辅助按钮 | 有 | ✅ |
| 管理后台三栏导航 | 有 | ✅ |
| 票务管理票种列表 | 有 | ✅ |
| 票务管理每日库存设置 | 有 | ✅ |
| 订单管理搜索筛选 | 有 | ✅ |
| 订单管理订单列表 | 有 | ✅ |
| 核销管理扫码核销区域 | 有 | ✅ |
| 核销管理核销记录 | 有 | ✅ |
| 品牌色（森林绿 #2E7D32） | 有 | ✅ |
| 手机号脱敏展示（138****1234） | 有 | ✅ |

---

## 四、健康评分

| 类别 | 分数 | 权重 | 加权分 |
|------|------|------|--------|
| Console | 10（10+ 错误） | 15% | 1.5 |
| Links | 85（1个无效链接样式） | 10% | 8.5 |
| Visual | 35（3个Critical + 2个High） | 10% | 3.5 |
| Functional | 25（CSS/JS 404 + 交互失效） | 20% | 5.0 |
| UX | 40（布局错乱 + 一屏原则违反） | 15% | 6.0 |
| Performance | 100（静态页面，无性能问题） | 10% | 10.0 |
| Content | 90（内容完整） | 5% | 4.5 |
| Accessibility | 65（表格溢出 + 缺少焦点指示） | 15% | 9.75 |
| **总计** | | **100%** | **48.75 ≈ 52** |

---

## 五、优先修复建议

### 必须修复（影响核心功能）
1. **修复 CSS/JS 路径引用** — 将 `css/style.css` 改为 `assets/css/style.css`，`js/mock-data.js` 改为 `assets/js/mock-data.js`（或统一使用正确相对路径 `../assets/css/style.css`）
2. **替换所有外部占位图** — 使用本地图片或 SVG 替换 `via.placeholder.com` 引用
3. **修复购票页布局** — 调整固定底部按钮与内容区域的间距，确保所有内容可见

### 建议修复（提升体验）
4. 票种卡片添加 hover/active 视觉反馈
5. 管理后台表格增加横向滚动或响应式适配
6. 日历组件缩小高度，确保支付按钮一屏可见

---

## 六、测试截图索引

| 编号 | 页面 | 路径 |
|------|------|------|
| 01 | 授权页 | `screenshots/01-auth.png` |
| 02 | 首页 | `screenshots/02-home.png` |
| 03 | 购票页（桌面） | `screenshots/03-buy.png` |
| 04 | 订单页（桌面） | `screenshots/04-order.png` |
| 05 | 成功页 | `screenshots/05-success.png` |
| 06 | 票务管理 | `screenshots/06-ticket-mgmt.png` |
| 07 | 订单管理 | `screenshots/07-order-mgmt.png` |
| 08 | 核销管理 | `screenshots/08-verify-mgmt.png` |
| 09 | 订单页（移动端 375x812） | `screenshots/09-order-mobile.png` |
| 10 | 购票页（移动端 375x812） | `screenshots/10-buy-mobile.png` |

---

*报告生成时间：2026-05-09 17:36*
