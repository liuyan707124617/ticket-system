# 景区票务管理系统 - API接口文档

> 版本：v1.0 | 日期：2026-05-09 | 状态：初稿

---

## 一、基础约定

### 1.1 接口前缀

| 模块 | 前缀 | 说明 |
|------|------|------|
| 游客端 | `/api/tourist` | 微信H5端调用 |
| 管理后台 | `/api/admin` | Web管理后台调用 |
| 支付回调 | `/api/callback` | 微信支付异步通知 |

### 1.2 统一响应格式

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 业务状态码，0=成功，非0=失败 |
| message | string | 提示信息 |
| data | object/array/null | 业务数据 |

### 1.3 鉴权方式

| 模块 | 鉴权方式 | 传递方式 |
|------|---------|---------|
| 游客端 | openid | 请求头 `X-OpenID: wx_openid_xxx` |
| 管理后台 | Session | Cookie `session_id=xxx` |

### 1.4 错误码规范

| 错误码 | 分类 | 说明 |
|--------|------|------|
| 0 | 成功 | 请求成功 |
| 1001 | 参数错误 | 缺少必填参数或格式错误 |
| 1002 | 未授权 | openid无效或Session过期 |
| 1003 | 权限不足 | 管理员角色无权操作 |
| 2001 | 订单不存在 | 订单ID无效 |
| 2002 | 订单状态异常 | 无法执行当前操作 |
| 2003 | 订单已超时 | 支付超时已取消 |
| 3001 | 库存不足 | 剩余库存<请求数量 |
| 3002 | 库存查询失败 | Redis连接异常 |
| 4001 | 购票超限 | 超过单用户限购数量 |
| 4002 | 购票重复 | 同日期已有待支付订单 |
| 5001 | 支付失败 | 微信支付失败 |
| 5002 | 退款失败 | 退款条件不满足 |
| 6001 | 核销失败 | 二维码无效或已过期 |
| 6002 | 重复核销 | 该订单已核销 |
| 9001 | 系统错误 | 服务器内部异常 |

---

## 二、游客端接口（/api/tourist）

### 2.1 授权登录

#### POST /api/tourist/auth/login

微信授权后调用，完成用户身份绑定。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| code | string | 是 | 微信授权code |
| phone | string | 是 | 手机号（微信授权获取） |
| idCard | string | 否 | 身份证号（可选） |

**响应数据：**

```json
{
  "code": 0,
  "message": "授权成功",
  "data": {
    "openid": "wx_openid_abc123",
    "phone": "138****1234",
    "isNewUser": true
  }
}
```

**前端使用场景：** auth.html 授权按钮点击后，携带微信code调用此接口，获取openid后存储到localStorage，后续请求通过 `X-OpenID` 头传递。

---

### 2.2 首页相关

#### GET /api/tourist/home

获取首页完整数据（票种信息、库存状态、未完成订单提示）。

**请求头：** `X-OpenID: xxx`

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "scenicArea": {
      "name": "青山绿水景区",
      "description": "国家4A级旅游景区"
    },
    "ticketTypes": [
      {
        "id": 1,
        "name": "成人票",
        "basePrice": 80,
        "unit": "人",
        "status": "available"
      }
    ],
    "stockStatus": {
      "2026-05-09": {
        "ticketTypeId": 1,
        "remainingStock": 23,
        "status": "warning"
      },
      "2026-05-10": {
        "ticketTypeId": 1,
        "remainingStock": 50,
        "status": "normal"
      }
    },
    "pendingOrder": {
      "orderId": "202605091234567891",
      "ticketTypeName": "成人票",
      "quantity": 1,
      "totalPrice": 80,
      "remainingSeconds": 225
    }
  }
}
```

**前端使用场景：** home.html 页面加载时调用，渲染票种卡片、库存预警、未完成订单提示条。

#### GET /api/tourist/stock/{date}/{ticketTypeId}

查询指定日期、指定票种的库存状态。

**请求头：** `X-OpenID: xxx`

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "date": "2026-05-09",
    "ticketTypeId": 1,
    "totalStock": 100,
    "soldCount": 77,
    "remainingStock": 23,
    "status": "warning"
  }
}
```

**前端使用场景：** buy.html 选择日期时实时查询库存，切换日期时调用。

---

### 2.3 购票相关

#### POST /api/tourist/order/create

创建购票订单（扣减库存+生成待支付订单）。

**请求头：** `X-OpenID: xxx`

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticketTypeId | int | 是 | 票种ID |
| visitDate | string | 是 | 游玩日期(YYYY-MM-DD) |
| quantity | int | 是 | 购票数量 |

**响应数据：**

```json
{
  "code": 0,
  "message": "订单创建成功",
  "data": {
    "orderId": 1001,
    "orderNo": "202605091234567890",
    "ticketTypeName": "成人票",
    "quantity": 2,
    "amount": 160,
    "visitDate": "2026-05-09",
    "expireTime": "2026-05-09 17:05:30",
    "status": "pending"
  }
}
```

**错误返回：**

| 场景 | code | message |
|------|------|---------|
| 库存不足 | 3001 | 库存不足，仅剩X张 |
| 超过限购 | 4001 | 超过限购数量（每人限购5张） |
| 重复订单 | 4002 | 您有该日期的待支付订单，请先支付 |
| 已售罄 | 3001 | 今日票已售罄，请改日购票 |

**前端使用场景：** buy.html 点击"立即支付"后先调用此接口创建订单，成功后调起微信支付。

**后端处理流程：**
1. 校验用户身份（openid）
2. 检查是否已有该日期待支付订单（防重复）
3. 校验限购规则
4. Redis执行 `DECR ticket:stock:{ticketTypeId}:{date}` 扣减库存
5. 扣减成功：创建order记录(status=pending)、设置Redis锁`ticket:lock:{orderId}`(TTL=5min)、发送MQ消息异步写库存
6. 扣减失败：返回"库存不足"

#### POST /api/tourist/payment/wechat-pay

调起微信支付（获取支付参数）。

**请求头：** `X-OpenID: xxx`

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| orderId | int | 是 | 订单ID |

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "appId": "wx_app_id",
    "timeStamp": "1715241600",
    "nonceStr": "abc123",
    "package": "prepay_id=wx20260509123456",
    "signType": "RSA",
    "paySign": "payment_signature"
  }
}
```

**前端使用场景：** 获取支付参数后调用 `WeixinJSBridge.invoke('getBrandWCPayRequest', ...)` 调起微信支付。

---

### 2.4 订单相关

#### GET /api/tourist/order/current

获取当前订单详情（支付成功后调用）。

**请求头：** `X-OpenID: xxx`

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 1001,
    "orderNo": "202605091234567890",
    "ticketTypeName": "成人票",
    "quantity": 2,
    "amount": 160,
    "visitDate": "2026-05-09",
    "status": "paid",
    "createTime": "2026-05-09 16:30:45",
    "paymentTime": "2026-05-09 16:31:12",
    "qrCodeHash": "hash_abcd1234efgh5678",
    "qrCodeRefreshTime": "17:00:45",
    "qrCodeExpireTime": "17:01:15"
  }
}
```

**前端使用场景：** success.html 和 order.html 调用，获取核销码和订单详情。

#### GET /api/tourist/order/qrcode

获取/刷新核销码。

**请求头：** `X-OpenID: xxx`

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| orderId | int | 是 | 订单ID |

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "qrCodeHash": "hash_xyz789",
    "qrCodeRefreshTime": "17:01:15",
    "qrCodeExpireTime": "17:01:45",
    "ticketTypeName": "成人票",
    "quantity": 2,
    "visitDate": "2026-05-09"
  }
}
```

**前端使用场景：** order.html 页面加载时调用获取核销码，每30秒自动调用刷新。

**核销码生成算法：**
```
qrCodeHash = MD5(orderId + openid + timestamp + secret_key)
```
每30秒重新生成，30秒内有效。

#### GET /api/tourist/order/history

获取历史订单列表。

**请求头：** `X-OpenID: xxx`

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | int | 否 | 页码(默认1) |
| pageSize | int | 否 | 每页数量(默认10) |
| status | string | 否 | 订单状态筛选 |

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 5,
    "list": [
      {
        "orderId": 1000,
        "orderNo": "202605081234567890",
        "ticketTypeName": "成人票",
        "quantity": 2,
        "amount": 160,
        "visitDate": "2026-05-08",
        "status": "verified",
        "verifyTime": "2026-05-08 14:30:00"
      }
    ]
  }
}
```

**前端使用场景：** order.html 历史订单列表区域调用。

#### GET /api/tourist/order/pending

获取待支付订单信息。

**请求头：** `X-OpenID: xxx`

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 1002,
    "orderNo": "202605091234567891",
    "ticketTypeName": "成人票",
    "quantity": 1,
    "amount": 80,
    "visitDate": "2026-05-10",
    "status": "pending",
    "expireTime": "2026-05-09 17:05:30",
    "remainingSeconds": 225
  }
}
```

**前端使用场景：** home.html 和 order.html 调用，展示待支付订单和倒计时。

---

### 2.5 退票相关

#### POST /api/tourist/refund/apply

申请退票。

**请求头：** `X-OpenID: xxx`

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| orderId | int | 是 | 订单ID |
| reason | string | 否 | 退票原因 |

**响应数据：**

```json
{
  "code": 0,
  "message": "退票申请已提交",
  "data": {
    "orderId": 1001,
    "refundAmount": 160,
    "refundFee": 0,
    "estimatedArrival": "24小时内到账",
    "status": "refunding"
  }
}
```

**错误返回：**

| 场景 | code | message |
|------|------|---------|
| 已核销 | 2002 | 订单已核销，不可退票 |
| 已退款 | 2002 | 订单已退款，无需重复操作 |
| 不满足提前时间 | 5002 | 不满足退票条件（需提前24小时） |

**退票规则：**

| 场景 | 手续费 | 退款比例 |
|------|--------|---------|
| 未核销+提前24小时 | 0% | 全额退款 |
| 未核销+提前2-24小时 | 10% | 退90% |
| 未核销+提前2小时内 | 30% | 退70% |
| 已核销 | - | 不可退 |

**前端使用场景：** MVP阶段退票功能可简化为客服处理，此接口为二期预留。

---

## 三、管理后台接口（/api/admin）

### 3.1 登录相关

#### POST /api/admin/auth/login

管理员账号密码登录。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 登录账号 |
| password | string | 是 | 登录密码 |
| captcha | string | 是 | 验证码 |

**响应数据：**

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "adminId": 1,
    "username": "admin",
    "role": "管理员",
    "permissions": ["ticket_manage", "order_manage", "verify_manage"]
  }
}
```

#### GET /api/admin/auth/captcha

获取验证码图片。

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "captchaId": "cap_abc123",
    "captchaImage": "data:image/png;base64,..."
  }
}
```

#### POST /api/admin/auth/logout

退出登录，清除Session。

---

### 3.2 票务管理

#### GET /api/admin/ticket-types

获取票种列表。

**鉴权：** Session

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "成人票",
        "basePrice": 80,
        "status": "active",
        "limitPerUser": 5,
        "createTime": "2026-01-01 00:00:00"
      },
      {
        "id": 2,
        "name": "学生票",
        "basePrice": 60,
        "status": "inactive",
        "limitPerUser": 5,
        "createTime": "2026-01-01 00:00:00"
      }
    ]
  }
}
```

**前端使用场景：** ticket-mgmt.html 票种列表表格渲染。

#### PUT /api/admin/ticket-types/{id}

编辑票种信息。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 否 | 票种名称 |
| basePrice | number | 否 | 基础价格 |
| status | string | 否 | 状态(active/inactive) |
| limitPerUser | int | 否 | 单用户限购数量 |

**响应数据：**

```json
{
  "code": 0,
  "message": "票种信息已更新",
  "data": {}
}
```

#### GET /api/admin/stock/{date}/{ticketTypeId}

查询指定日期、票种的库存详情。

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "date": "2026-05-09",
    "ticketTypeId": 1,
    "ticketTypeName": "成人票",
    "totalStock": 100,
    "soldCount": 77,
    "lockedCount": 3,
    "remainingStock": 20,
    "updateTime": "2026-05-09 16:30:00"
  }
}
```

#### PUT /api/admin/stock

设置每日库存。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticketTypeId | int | 是 | 票种ID |
| date | string | 是 | 日期(YYYY-MM-DD) |
| totalStock | int | 是 | 当日总库存 |

**响应数据：**

```json
{
  "code": 0,
  "message": "库存设置已保存",
  "data": {}
}
```

---

### 3.3 订单管理

#### GET /api/admin/orders

订单列表查询。

**鉴权：** Session

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| visitDate | string | 否 | 游玩日期筛选 |
| phone | string | 否 | 手机号筛选(模糊匹配) |
| status | string | 否 | 订单状态筛选 |
| page | int | 否 | 页码(默认1) |
| pageSize | int | 否 | 每页数量(默认20) |

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 156,
    "list": [
      {
        "orderId": 1001,
        "orderNo": "202605091234567890",
        "phone": "138****1234",
        "ticketTypeName": "成人票",
        "quantity": 2,
        "amount": 160,
        "visitDate": "2026-05-09",
        "status": "paid",
        "createTime": "2026-05-09 16:30:45",
        "paymentTime": "2026-05-09 16:31:12"
      }
    ],
    "summary": {
      "totalOrders": 156,
      "paidOrders": 120,
      "pendingOrders": 5,
      "totalAmount": 12480
    }
  }
}
```

**前端使用场景：** order-mgmt.html 订单列表+统计信息区域。

#### GET /api/admin/orders/{orderId}

获取订单详情。

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 1001,
    "orderNo": "202605091234567890",
    "userId": 100,
    "phone": "138****1234",
    "ticketTypeName": "成人票",
    "quantity": 2,
    "amount": 160,
    "visitDate": "2026-05-09",
    "status": "paid",
    "createTime": "2026-05-09 16:30:45",
    "paymentTime": "2026-05-09 16:31:12",
    "paymentRecord": {
      "transactionId": "wx_pay_xxx",
      "amount": 160,
      "paymentTime": "2026-05-09 16:31:12"
    }
  }
}
```

#### POST /api/admin/orders/{orderId}/refund

管理员处理退款。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| refundAmount | number | 是 | 退款金额 |
| reason | string | 是 | 退款原因 |

**响应数据：**

```json
{
  "code": 0,
  "message": "退款已处理",
  "data": {}
}
```

---

### 3.4 核销管理

#### POST /api/admin/verify/scan

扫码核销。

**鉴权：** Session

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| qrCodeHash | string | 是 | 核销码hash值 |
| deviceId | string | 否 | 核销设备ID |

**响应数据（成功）：**

```json
{
  "code": 0,
  "message": "核销成功",
  "data": {
    "orderId": 1001,
    "orderNo": "202605091234567890",
    "ticketTypeName": "成人票",
    "quantity": 2,
    "visitDate": "2026-05-09",
    "phone": "138****1234",
    "verifyTime": "2026-05-09 17:30:45",
    "operatorName": "李四"
  }
}
```

**错误返回：**

| 场景 | code | message |
|------|------|---------|
| 二维码无效 | 6001 | 二维码无效，请确认正确 |
| 已核销 | 6002 | 已核销，核销时间：2026-05-09 14:30:00 |
| 已过期 | 6001 | 核销码已过期，请刷新后重试 |
| 日期不匹配 | 6001 | 该票非今日有效 |

**前端使用场景：** verify-mgmt.html "启动扫码器"按钮点击后，调用微信扫一扫API获取qrCodeHash，然后调用此接口。

#### GET /api/admin/verify/records

获取今日核销记录。

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | string | 否 | 日期(默认今日) |
| page | int | 否 | 页码 |
| pageSize | int | 否 | 每页数量 |

**响应数据：**

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 89,
    "list": [
      {
        "orderId": 1001,
        "orderNo": "202605091234567890",
        "ticketTypeName": "成人票",
        "quantity": 2,
        "verifyTime": "2026-05-09 17:30:45",
        "operatorName": "李四",
        "deviceId": "device_01",
        "offlineFlag": false
      }
    ],
    "summary": {
      "totalVerified": 89,
      "offlineVerified": 3,
      "failedCount": 2
    }
  }
}
```

---

## 四、支付回调接口（/api/callback）

### 4.1 微信支付回调

#### POST /api/callback/wechat-pay

微信支付异步通知接口。微信服务器在支付完成后调用。

**鉴权：** 微信签名验证（无需openid/Session）

**请求体（微信XML格式）：**

```xml
<xml>
  <appid>wx_app_id</appid>
  <mch_id>商户号</mch_id>
  <nonce_str>随机字符串</nonce_str>
  <sign>签名</sign>
  <result_code>SUCCESS</result_code>
  <openid>用户openid</openid>
  <transaction_id>微信交易号</transaction_id>
  <out_trade_no>商户订单号</out_trade_no>
  <total_fee>支付金额(分)</total_fee>
  <time_end>支付完成时间</time_end>
</xml>
```

**响应（成功时返回）：**

```xml
<xml>
  <return_code><![CDATA[SUCCESS]]></return_code>
  <return_msg><![CDATA[OK]]></return_msg>
</xml>
```

**后端处理流程：**
1. 验证微信签名
2. 根据out_trade_no(订单号)查找订单
3. 校验订单状态（必须是pending）
4. 更新order状态为paid，记录payment_time
5. 写入payment_record表
6. 发送微信模板消息通知用户
7. 返回SUCCESS给微信服务器

### 4.2 微信退款回调

#### POST /api/callback/wechat-refund

微信退款异步通知。

**处理流程：** 类似支付回调，更新payment_record状态为退款，更新order状态为refunded。

---

## 五、定时任务

### 5.1 订单超时取消

**执行频率：** 每1分钟

**逻辑：**
```sql
UPDATE order SET status='cancelled', cancel_time=NOW()
WHERE status='pending' AND expire_time < NOW();
```

**附带操作：**
- Redis执行 `INCR ticket:stock:{ticketTypeId}:{date}` 回补库存
- 删除Redis锁 `ticket:lock:{orderId}`

### 5.2 库存一致性校验

**执行频率：** 每1小时

**逻辑：**
1. 查询MySQL daily_stock表的sold_count
2. 查询Redis ticket:stock的当前值
3. 对比差异，若不一致则记录日志并自动补偿

### 5.3 Redis库存初始化

**执行时间：** 每日00:00

**逻辑：**
1. 读取daily_stock表中当日total_stock
2. 设置Redis `ticket:stock:{ticketTypeId}:{date} = total_stock`
3. 设置TTL为当日24点

---

## 六、项目目录结构建议

```
ticket-system/
├── PRD.md
├── dev-review.md
├── api-docs.md                    ← 本文档
├── prototype/                     ← HTML原型
│   ├── tourist/
│   ├── admin/
│   └── assets/
├── frontend/                      ← 前端项目（待创建）
│   ├── tourist-h5/               ← 游客端Vue.js
│   │   ├── src/
│   │   │   ├── api/              ← API请求模块
│   │   │   │   ├── auth.js       ← 授权接口
│   │   │   │   ├── home.js       ← 首页接口
│   │   │   │   ├── order.js      ← 订单接口
│   │   │   │   ├── stock.js      ← 库存接口
│   │   │   │   └── payment.js    ← 支付接口
│   │   │   ├── views/            ← 页面组件
│   │   │   ├── components/       ← 公共组件
│   │   │   ├── router/           ← 路由配置
│   │   │   └── store/            ← 状态管理
│   │   └── package.json
│   └── admin-web/                ← 管理后台React
│       ├── src/
│       │   ├── api/
│       │   │   ├── auth.js       ← 登录接口
│       │   │   ├── ticket.js     ← 票务管理接口
│       │   │   ├── order.js      ← 订单管理接口
│       │   │   └── verify.js     ← 核销管理接口
│       │   ├── pages/
│       │   ├── components/
│       │   └── utils/
│       └── package.json
├── backend/                       ← 后端项目（待创建）
│   ├── src/
│   │   ├── config/               ← 配置文件
│   │   ├── controllers/          ← 控制器
│   │   │   ├── tourist/          ← 游客端控制器
│   │   │   │   ├── AuthController.js
│   │   │   │   ├── HomeController.js
│   │   │   │   ├── OrderController.js
│   │   │   │   └── PaymentController.js
│   │   │   ├── admin/            ← 管理后台控制器
│   │   │   │   ├── AuthController.js
│   │   │   │   ├── TicketController.js
│   │   │   │   ├── OrderController.js
│   │   │   │   └── VerifyController.js
│   │   │   └── callback/         ← 回调控制器
│   │   │       └── WechatPayController.js
│   │   ├── services/             ← 业务服务
│   │   │   ├── OrderService.js
│   │   │   ├── StockService.js   ← Redis库存操作
│   │   │   ├── PaymentService.js
│   │   │   ├── VerifyService.js
│   │   │   ├── RefundService.js
│   │   │   └── WechatService.js  ← 微信相关
│   │   ├── middleware/           ← 中间件
│   │   │   ├── auth.js           ← 游客端openid鉴权
│   │   │   ├── adminAuth.js      ← 管理员Session鉴权
│   │   │   └── wechatPay.js      ← 微信签名验证
│   │   ├── models/               ← 数据模型
│   │   ├── tasks/                ← 定时任务
│   │   │   ├── orderTimeout.js   ← 超时取消
│   │   │   ├── stockCheck.js     ← 库存校验
│   │   │   └── stockInit.js      ← 库存初始化
│   │   ├── routes/               ← 路由
│   │   └── app.js                ← 应用入口
│   ├── package.json
│   └── .env
└── docs/                         ← 文档目录
    ├── Review.md
    ├── qa.md
    └── dev-review.md
```

---

## 七、前后端联调建议

### 7.1 开发阶段划分

| 阶段 | 时间 | 前端任务 | 后端任务 |
|------|------|---------|---------|
| 第1周 | W1 | Vue/React项目搭建、页面框架搭建 | Node.js项目搭建、数据库建表 |
| 第2周 | W2 | 授权+首页+购票页开发 | 授权接口+库存接口+订单创建接口 |
| 第3周 | W3 | 订单页+核销码+成功页开发 | 支付接口+核销接口+核销码生成 |
| 第4周 | W4 | 管理后台3页面开发 | 管理后台接口+定时任务 |
| 第5周 | W5 | 联调+Bug修复 | 联调+Bug修复 |

### 7.2 前后端协作约定

1. **Mock数据先行**：后端先提供Mock JSON，前端先用Mock开发
2. **接口变更同步**：接口变更需在本文档中更新，并通知前端
3. **跨域处理**：开发阶段使用CORS允许localhost跨域
4. **接口调试**：所有接口返回统一格式，便于前端统一拦截处理
5. **版本控制**：接口路径加版本号`/api/v1/...`，便于后续升级

### 7.3 开发环境配置

| 环境 | 地址 | 用途 |
|------|------|------|
| 本地开发 | http://localhost:3000 | 后端API服务 |
| 本地前端 | http://localhost:5173 | 游客端H5(Vue) |
| 本地前端 | http://localhost:3001 | 管理后台(React) |
| 测试环境 | http://test.xxx.com | 联调测试 |

---

*文档作者：前后端工程师协作定义 | 审核日期：2026-05-09*
