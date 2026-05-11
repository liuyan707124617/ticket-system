# 景区票务管理系统 - 编码实现计划

> 版本: v1.0 | 日期: 2026-05-11 | 状态: 待确认

## 一、技术栈确认

| 模块 | 选型 | 版本 | 理由 |
|------|------|------|------|
| 后端 | Node.js + Express + TypeScript | Node 20 LTS | 前后端统一语言，生态成熟 |
| ORM | Prisma | 5.x | 类型安全，迁移方便 |
| 数据库 | MySQL | 8.0 | 关系型数据，事务支持 |
| 缓存 | Redis | 7.0 | 原子操作，并发库存扣减 |
| 游客端前端 | Vue 3 + Vite + Pinia | Vue 3.4+ | 轻量，适合微信H5 |
| 管理后台前端 | React 18 + Ant Design 5 + Vite | React 18+ | 表格/表单组件丰富 |
| 微信支付 | wechatpay-node-v3 | 最新版 | 官方SDK封装 |
| 定时任务 | node-cron | - | 轻量定时任务调度 |

## 二、项目目录结构

```
ticket-system/
├── PRD.md
├── api-docs.md
├── prototype/                    # HTML原型（已有）
├── plan-stage/                   # 规划文档（已有）
├── plan-with-files/              # 计划文件（已有）
├── prompt/                       # AI使用记录（已有）
│
├── backend/                      # 后端项目
│   ├── prisma/
│   │   └── schema.prisma         # 数据库模型定义
│   ├── src/
│   │   ├── config/               # 配置
│   │   │   ├── database.ts       # MySQL连接
│   │   │   ├── redis.ts          # Redis连接
│   │   │   └── wechat.ts         # 微信配置
│   │   ├── controllers/
│   │   │   ├── tourist/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── home.controller.ts
│   │   │   │   ├── order.controller.ts
│   │   │   │   └── payment.controller.ts
│   │   │   ├── admin/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── ticket.controller.ts
│   │   │   │   ├── order.controller.ts
│   │   │   │   └── verify.controller.ts
│   │   │   └── callback/
│   │   │       └── wechat-pay.controller.ts
│   │   ├── services/
│   │   │   ├── order.service.ts
│   │   │   ├── stock.service.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── verify.service.ts
│   │   │   ├── refund.service.ts
│   │   │   └── wechat.service.ts
│   │   ├── middleware/
│   │   │   ├── tourist-auth.ts   # X-OpenID鉴权
│   │   │   ├── admin-auth.ts     # Session鉴权
│   │   │   ├── wechat-pay.ts     # 微信签名验证
│   │   │   ├── error-handler.ts  # 统一错误处理
│   │   │   └── logger.ts         # 日志中间件
│   │   ├── routes/
│   │   │   ├── tourist.ts
│   │   │   ├── admin.ts
│   │   │   └── callback.ts
│   │   ├── tasks/
│   │   │   ├── order-timeout.ts   # 超时取消
│   │   │   ├── stock-check.ts     # 库存校验
│   │   │   └── stock-init.ts      # 库存初始化
│   │   ├── utils/
│   │   │   ├── qrcode.ts          # 核销码生成
│   │   │   └── response.ts        # 统一响应格式
│   │   └── app.ts                 # 应用入口
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend-tourist/             # 游客端Vue 3
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.ts
│   │   │   ├── home.ts
│   │   │   ├── order.ts
│   │   │   ├── stock.ts
│   │   │   └── payment.ts
│   │   ├── views/
│   │   │   ├── AuthPage.vue      # 授权页
│   │   │   ├── HomePage.vue      # 首页
│   │   │   ├── BuyPage.vue       # 购票页
│   │   │   ├── OrderPage.vue     # 订单页
│   │   │   └── SuccessPage.vue   # 成功页
│   │   ├── components/
│   │   │   ├── TicketCard.vue
│   │   │   ├── StockIndicator.vue
│   │   │   ├── CountdownTimer.vue
│   │   │   ├── SkeletonLoader.vue
│   │   │   └── PayModal.vue
│   │   ├── router/
│   │   │   └── index.ts
│   │   ├── store/
│   │   │   └── index.ts          # Pinia状态管理
│   │   ├── utils/
│   │   │   ├── request.ts        # Axios封装
│   │   │   └── wechat.ts         # 微信JS-SDK封装
│   │   ├── App.vue
│   │   └── main.ts
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
└── frontend-admin/               # 管理后台React 18
    ├── src/
    │   ├── api/
    │   │   ├── auth.ts
    │   │   ├── ticket.ts
    │   │   ├── order.ts
    │   │   └── verify.ts
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── TicketMgmt.tsx
    │   │   ├── OrderMgmt.tsx
    │   │   └── VerifyMgmt.tsx
    │   ├── components/
    │   │   ├── Layout.tsx
    │   │   └── StockEditor.tsx
    │   ├── utils/
    │   │   └── request.ts
    │   ├── App.tsx
    │   └── main.tsx
    ├── index.html
    ├── vite.config.ts
    └── package.json
```

## 三、数据库设计（7张表）

### 3.1 users（用户表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 用户ID |
| openid | VARCHAR(64) UNIQUE | 微信openid |
| phone | VARCHAR(20) | 手机号 |
| id_card | VARCHAR(18) | 身份证号（可选） |
| created_at | DATETIME | 注册时间 |

### 3.2 admins（管理员表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 管理员ID |
| username | VARCHAR(32) UNIQUE | 登录账号 |
| password_hash | VARCHAR(255) | 密码hash(bcrypt) |
| role | ENUM('admin','verifier') | 角色 |
| permissions | JSON | 权限列表 |
| created_at | DATETIME | 创建时间 |

### 3.3 ticket_types（票种表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 票种ID |
| name | VARCHAR(64) | 票种名称 |
| base_price | DECIMAL(10,2) | 基础价格 |
| unit | VARCHAR(10) | 单位（人/张） |
| limit_per_user | INT | 单用户限购数量 |
| status | ENUM('active','inactive') | 状态 |
| created_at | DATETIME | 创建时间 |

### 3.4 daily_stocks（每日库存表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| ticket_type_id | INT FK→ticket_types | 票种ID |
| date | DATE | 日期 |
| total_stock | INT | 总库存 |
| sold_count | INT DEFAULT 0 | 已售数量 |
| locked_count | INT DEFAULT 0 | 锁定数量 |
| updated_at | DATETIME | 更新时间 |
| UNIQUE(ticket_type_id, date) | | 联合唯一索引 |

### 3.5 orders（订单表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 订单ID |
| order_no | VARCHAR(32) UNIQUE | 订单号 |
| user_id | INT FK→users | 用户ID |
| ticket_type_id | INT FK→ticket_types | 票种ID |
| quantity | INT | 数量 |
| amount | DECIMAL(10,2) | 金额 |
| visit_date | DATE | 游玩日期 |
| status | ENUM('pending','paid','cancelled','refunded','verified') | 状态 |
| expire_time | DATETIME | 过期时间 |
| created_at | DATETIME | 创建时间 |

### 3.6 payment_records（支付记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| order_id | INT FK→orders | 订单ID |
| transaction_id | VARCHAR(64) | 微信交易号 |
| amount | DECIMAL(10,2) | 支付金额 |
| payment_time | DATETIME | 支付时间 |
| refund_amount | DECIMAL(10,2) | 退款金额（可选） |
| refund_time | DATETIME | 退款时间（可选） |

### 3.7 verify_records（核销记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| order_id | INT FK→orders | 订单ID |
| qr_code_hash | VARCHAR(64) | 核销码hash |
| verify_time | DATETIME | 核销时间 |
| operator_id | INT FK→admins | 操作人 |
| device_id | VARCHAR(64) | 设备ID（可选） |

## 四、开发步骤（分8个阶段）

### 阶段1：后端基础搭建（第1-2天）
- [ ] 初始化Node.js + TypeScript + Express项目
- [ ] 配置Prisma，编写schema.prisma（7张表）
- [ ] 执行数据库迁移 `prisma migrate dev`
- [ ] 配置Redis连接
- [ ] 编写统一响应格式、错误处理中间件
- [ ] 编写日志中间件
- [ ] 编写CORS配置

### 阶段2：管理后台登录（第3天）
- [ ] 管理员登录接口（POST /api/admin/auth/login）
- [ ] 验证码接口（GET /api/admin/auth/captcha）
- [ ] Session管理中间件
- [ ] 退出登录接口
- [ ] 初始管理员账号种子数据

### 阶段3：微信授权 + 用户体系（第4天）
- [ ] 游客端X-OpenID鉴权中间件
- [ ] 微信授权登录接口（POST /api/tourist/auth/login）
- [ ] 微信service封装（code换openid）
- [ ] 用户注册/查找逻辑

### 阶段4：票种 + 库存管理（第5-6天）
- [ ] 票种查询接口（GET /api/admin/ticket-types）
- [ ] 票种编辑接口（PUT /api/admin/ticket-types/:id）
- [ ] 库存设置接口（PUT /api/admin/stock）
- [ ] 库存查询接口（GET /api/admin/stock/:date/:ticketTypeId）
- [ ] 游客端库存查询（GET /api/tourist/stock/:date/:ticketTypeId）
- [ ] Redis库存初始化（GET→DECR→INCR原子操作）
- [ ] Redis库存初始化定时任务

### 阶段5：订单 + 支付核心（第7-10天）
- [ ] 创建订单接口（POST /api/tourist/order/create）
  - Redis库存扣减（DECR原子操作）
  - 订单创建（pending状态）
  - Redis锁（TTL=5min）
  - 防重复下单校验
  - 限购规则校验
- [ ] 微信支付统一下单（POST /api/tourist/payment/wechat-pay）
- [ ] 微信支付回调处理（POST /api/callback/wechat-pay）
  - 签名验证
  - 订单状态更新
  - 支付记录写入
- [ ] 订单查询接口（current、history、pending）
- [ ] 订单超时取消定时任务（每1分钟）
- [ ] 库存一致性校验定时任务（每1小时）

### 阶段6：核销 + 退票（第11-12天）
- [ ] 核销码生成算法（MD5+SHA256，30秒刷新）
- [ ] 核销码查询/刷新接口（GET /api/tourist/order/qrcode）
- [ ] 扫码核销接口（POST /api/admin/verify/scan）
- [ ] 核销记录查询接口（GET /api/admin/verify/records）
- [ ] 退票申请接口（POST /api/tourist/refund/apply）
- [ ] 管理员退款处理接口（POST /api/admin/orders/:orderId/refund）

### 阶段7：前端开发（第13-18天）
- [ ] Vue 3游客端项目搭建
  - 授权页、首页、购票页、订单页、成功页
  - API请求模块封装
  - 路由配置
  - 微信支付调起
- [ ] React管理后台项目搭建
  - 登录页
  - 票种管理页
  - 订单管理页
  - 核销管理页
  - Ant Design组件集成

### 阶段8：联调 + 测试（第19-21天）
- [ ] 前后端联调
- [ ] 支付流程端到端测试
- [ ] 核销流程端到端测试
- [ ] 异常场景测试（超时、库存不足、并发）
- [ ] Bug修复

## 五、关键风险点

| 风险 | 影响 | 缓解措施 |
|------|------|---------|
| 微信支付需要商户号 | 无法真实支付 | MVP用沙箱环境，或先Mock |
| Redis宕机 | 库存数据丢失 | 降级到MySQL行锁 |
| 并发超卖 | 库存扣减错误 | Redis DECR原子操作 |
| 核销码泄露 | 截图转卖 | 30秒刷新+SHA256加密存储 |

## 六、上下文保存策略

为避免上下文窗口爆掉，采用以下策略：

1. **plan-with-files目录**：所有计划文件、进度日志存放在此
2. **每步完成更新progress.md**：记录已完成/未完成的任务
3. **关键决策记录在findings.md**：技术选型、方案调整的决策
4. **数据库schema存于prisma/schema.prisma**：数据模型随时可查
5. **API接口已有api-docs.md**：不需要重新回忆接口定义

## 七、下一步行动

1. 确认本计划
2. 初始化后端项目（阶段1）
3. 每完成一个阶段，更新progress.md和AI使用记录
