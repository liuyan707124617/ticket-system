# 票务系统后端 API 接口文档

> 版本：v1.0（MVP）
> 基础路径：`/api/v1`

---

## 1. 统一响应格式

所有接口返回统一 JSON 结构：

```json
{
  "code": 0,
  "message": "成功",
  "data": {},
  "trace_id": "abc-123-xyz"
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | int | 业务状态码，0 表示成功，非 0 为异常 |
| `message` | string | 提示信息，供前端直接展示 |
| `data` | any | 业务数据，失败时可为 null |
| `trace_id` | string | 链路追踪 ID，用于日志排查 |

### HTTP 状态码约定

| HTTP 码 | 使用场景 |
|---------|----------|
| 200 | 请求正常处理（含业务失败，由 code 区分） |
| 400 | 参数校验失败 |
| 401 | 未登录或 Token 过期 |
| 403 | 无权限访问 |
| 404 | 资源不存在 |
| 429 | 请求过于频繁（限流） |
| 500 | 服务器内部错误 |

---

## 2. 错误码规范

错误码采用 **5 位数字**：`A BB CC`

| 段 | 含义 | 取值 |
|----|------|------|
| A | 模块 | 1=用户，2=票务，3=订单，4=支付，5=核销，6=管理后台，9=系统 |
| BB | 具体错误 | 01~99 |
| CC | 细分 | 01~99 |

### 错误码清单

| 错误码 | 含义 | HTTP 码 |
|--------|------|---------|
| 0 | 成功 | 200 |
| 10001 | openid 缺失或无效 | 400 |
| 10002 | 手机号格式错误 | 400 |
| 20001 | 票种不存在 | 404 |
| 20002 | 票种已下架 | 400 |
| 20003 | 购票数量超限 | 400 |
| 30001 | 库存不足 | 400 |
| 30002 | 订单不存在 | 404 |
| 30003 | 订单已过期 | 400 |
| 30004 | 订单状态不允许此操作 | 400 |
| 30005 | 订单不属于当前用户 | 403 |
| 40001 | 微信支付统一下单失败 | 500 |
| 40002 | 支付回调验签失败 | 400 |
| 40003 | 退款失败 | 500 |
| 50001 | 核销码无效 | 400 |
| 50002 | 订单已核销 | 400 |
| 50003 | 非当前日期票无法核销 | 400 |
| 90001 | 系统内部错误 | 500 |
| 90002 | 服务不可用 | 503 |
| 99999 | 未知错误 | 500 |

---

## 3. 鉴权中间件设计

### 3.1 游客端（微信 openid）

```
请求头: Authorization: Bearer <user_token>
```

**流程：**
1. 用户通过微信授权获取 code
2. 调用 `/auth/wechat/login` 换取 openid + user_token（JWT）
3. 后续请求携带 user_token
4. 中间件验证 JWT，解析出 user_id 注入 `req.user`

**JWT Payload：**
```json
{
  "user_id": 123,
  "openid": "oXXXXXX",
  "exp": 1700000000
}
```

### 3.2 管理后台（Session）

```
请求头: Cookie: session_id=<sid>
或请求头: X-Session-Id: <sid>
```

**流程：**
1. 调用 `/admin/auth/login` 提交 username + password
2. 服务端验证后生成 sessionId，写入 Redis（`admin:session:{sid}` = admin_user 信息，TTL=8h）
3. 后续请求携带 sessionId
4. 中间件查 Redis 验证 session，注入 `req.admin`

### 3.3 中间件伪代码

```javascript
// 游客端鉴权中间件
async function authUser(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) throw new AuthError(401, 10001, '未登录');
  const payload = jwt.verify(token, JWT_SECRET);
  const user = await User.findById(payload.user_id);
  if (!user) throw new AuthError(401, 10001, '用户不存在');
  req.user = user;
  next();
}

// 管理端鉴权中间件
async function authAdmin(req, res, next) {
  const sid = req.headers['x-session-id'] || req.cookies?.session_id;
  if (!sid) throw new AuthError(401, 60001, '管理员未登录');
  const admin = await redis.get(`admin:session:${sid}`);
  if (!admin) throw new AuthError(401, 60001, 'Session 已过期');
  req.admin = JSON.parse(admin);
  next();
}

// 角色鉴权中间件
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.admin.role)) {
      throw new AuthError(403, 60002, '无此权限');
    }
    next();
  };
}
```

---

## 4. 核销码生成算法

```
qr_code = Base64URL( HMAC-SHA256( secret_key, order_id + "|" + visit_date ) )
取前 16 字符
```

**特性：**
- 不可逆：无法从 qr_code 反推 order_id
- 防伪造：无 secret_key 无法生成有效码
- 可验证：服务端用相同算法校验
- 唯一性：同一订单+日期生成相同码（幂等）

**存储：** `verify_record.qr_code_hash = SHA256(qr_code)`，核销时比对哈希值。

---

## 5. Redis 库存操作封装

```javascript
class StockService {
  /**
   * 扣减库存（原子操作）
   * @returns true 扣减成功，false 库存不足
   */
  async deduct(ticketTypeId, date, quantity) {
    const key = `ticket:stock:${ticketTypeId}:${date}`;
    this.ensureTTL(key, date);
    const result = await redis.decrby(key, quantity);
    if (result < 0) {
      await redis.incrby(key, quantity); // 回滚
      return false;
    }
    return true;
  }

  /**
   * 回补库存
   */
  async restore(ticketTypeId, date, quantity) {
    const key = `ticket:stock:${ticketTypeId}:${date}`;
    await redis.incrby(key, quantity);
  }

  /**
   * 查询库存
   */
  async getRemaining(ticketTypeId, date) {
    const key = `ticket:stock:${ticketTypeId}:${date}`;
    const val = await redis.get(key);
    return val ? parseInt(val) : await this.loadFromDB(ticketTypeId, date);
  }

  /**
   * 保证 TTL 到当日 24 点
   */
  ensureTTL(key, date) {
    // 计算到当天结束的秒数
  }

  /**
   * DB 兜底加载
   */
  async loadFromDB(ticketTypeId, date) {
    const stock = await DailyStock.findOne({ ticket_type_id, date });
    const remaining = stock.total_stock - stock.sold_count - stock.locked_count;
    await redis.set(`ticket:stock:${ticketTypeId}:${date}`, remaining);
    this.ensureTTL(key, date);
    return remaining;
  }
}
```

---

## 6. API 接口清单

### 6.1 游客端接口

#### 6.1.1 授权登录

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/auth/wechat/login` |
| 鉴权 | 无 |
| 说明 | 微信授权 code 换取用户身份 |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| code | string | 是 | 微信授权临时 code |

**响应：**
```json
{
  "code": 0,
  "message": "成功",
  "data": {
    "token": "eyJhbGciOi...",
    "user_id": 123,
    "is_new_user": true
  }
}
```

**后端逻辑：**
1. 用 code 调微信 API 获取 openid
2. 查 user 表，不存在则新建
3. 生成 JWT 返回

---

#### 6.1.2 绑定手机号

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/user/bind-phone` |
| 鉴权 | user_token |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |
| sms_code | string | 是 | 短信验证码 |

**响应：**
```json
{ "code": 0, "message": "绑定成功", "data": null }
```

---

#### 6.1.3 获取用户信息

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/user/info` |
| 鉴权 | user_token |

**响应：**
```json
{
  "code": 0,
  "data": {
    "openid": "oXXXX",
    "phone": "138****0000",
    "create_time": "2026-01-01 12:00:00"
  }
}
```

---

#### 6.1.4 查询票种列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/ticket/types` |
| 鉴权 | 无 |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | string | 是 | 游览日期 YYYY-MM-DD |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "name": "成人票",
      "base_price": 100,
      "limit_per_user": 5,
      "remaining_stock": 150,
      "status": "on_sale"
    }
  ]
}
```

---

#### 6.1.5 创建订单

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/orders` |
| 鉴权 | user_token |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticket_type_id | int | 是 | 票种 ID |
| visit_date | string | 是 | 游览日期 YYYY-MM-DD |
| quantity | int | 是 | 购票数量 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "order_id": 1001,
    "order_no": "ORD20260509120000001",
    "amount": 300,
    "expire_time": "2026-05-09T12:05:00Z",
    "status": "pending"
  }
}
```

**后端逻辑：**
1. 校验票种存在且上架
2. 校验购票数量 <= limit_per_user
3. Redis 原子扣减库存（DECRBY）
4. 创建订单（status=pending, expire_time=NOW+5min）
5. 生成核销码并关联订单
6. 设置 Redis 锁 `ticket:lock:{order_id}`，TTL=5min
7. 返回订单信息

**错误处理：**
- 库存不足 → code=30001
- 数量超限 → code=20003
- 票种下架 → code=20002

---

#### 6.1.6 发起微信支付（统一下单）

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/orders/{order_id}/pay` |
| 鉴权 | user_token |

**响应：**
```json
{
  "code": 0,
  "data": {
    "prepay_id": "wx20260509...",
    "timeStamp": "1700000000",
    "nonceStr": "abc123",
    "package": "prepay_id=wx...",
    "signType": "RSA",
    "paySign": "xxxx"
  }
}
```

**后端逻辑：**
1. 校验订单属于当前用户
2. 校验订单状态为 pending
3. 调微信 JSAPI 统一下单 API
4. 返回 JSAPI 调起参数给前端

**微信下单参数映射：**

| 微信字段 | 来源 |
|----------|------|
| out_trade_no | order_no |
| total | order.amount（分） |
| description | ticket_type.name + " x" + quantity |
| openid | user.openid |
| notify_url | 回调地址 |

---

#### 6.1.7 查询订单详情

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/orders/{order_id}` |
| 鉴权 | user_token |

**响应：**
```json
{
  "code": 0,
  "data": {
    "order_no": "ORD20260509120000001",
    "ticket_type_name": "成人票",
    "visit_date": "2026-06-01",
    "quantity": 3,
    "amount": 300,
    "status": "paid",
    "qr_code": "aB3xK9mN2pQ7rS1v",
    "payment_time": "2026-05-09 12:01:30",
    "expire_time": "2026-05-09 12:05:00"
  }
}
```

> 注意：仅 status=paid 时返回 qr_code，其他状态不返回。

---

#### 6.1.8 查询用户订单列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/orders` |
| 鉴权 | user_token |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | 状态过滤 |
| page | int | 否 | 页码，默认 1 |
| page_size | int | 否 | 每页条数，默认 20 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "total": 10,
    "items": [
      {
        "order_id": 1001,
        "order_no": "ORD...",
        "ticket_type_name": "成人票",
        "visit_date": "2026-06-01",
        "quantity": 3,
        "amount": 300,
        "status": "paid",
        "create_time": "2026-05-09 12:00:00"
      }
    ]
  }
}
```

---

#### 6.1.9 主动取消订单

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/orders/{order_id}/cancel` |
| 鉴权 | user_token |

**响应：**
```json
{ "code": 0, "message": "订单已取消", "data": null }
```

**后端逻辑：**
1. 仅 status=pending 可取消
2. 更新订单状态为 cancelled
3. Redis INCRBY 回补库存
4. 删除 Redis 锁 `ticket:lock:{order_id}`

---

#### 6.1.10 申请退票

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/orders/{order_id}/refund` |
| 鉴权 | user_token |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| refund_quantity | int | 否 | 退票数量，不传则全退 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "refund_amount": 200,
    "refund_rule": "游览前48小时全额退款",
    "order_status": "refunded"
  }
}
```

**退票规则（服务端配置）：**

| 规则 | 退款比例 |
|------|----------|
| visit_date > 48h | 100% |
| visit_date 24h~48h | 80% |
| visit_date < 24h | 不可退 |

**后端逻辑：**
1. 校验订单 status=paid
2. 根据退票规则计算退款金额
3. 调微信退款 API
4. 更新订单状态为 refunded
5. 记录 refund_amount, refund_time

---

### 6.2 微信支付回调

#### 6.2.1 支付成功回调

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/pay/callback/wechat` |
| 鉴权 | 无（微信服务器回调，需验签） |

**请求体（微信标准格式）：**
```json
{
  "id": "EV-xxx",
  "create_time": "2026-05-09T12:01:30+08:00",
  "resource_type": "encrypt-resource",
  "event_type": "TRANSACTION.SUCCESS",
  "resource": {
    "ciphertext": "...",
    "nonce": "...",
    "associated_data": "..."
  }
}
```

**响应：**
```json
{
  "code": "SUCCESS",
  "message": "成功"
}
```

> 注意：此处使用微信回调要求的响应格式，非统一格式。

**后端逻辑：**
1. 验证微信签名（用微信平台证书公钥）
2. 解密 resource.ciphertext 获取业务数据
3. 校验 out_trade_no 对应订单
4. 防重入检查（已处理的直接返回 SUCCESS）
5. 更新 order：status=paid, payment_time=NOW
6. 写入 payment_record：transaction_id, amount, status=success
7. 删除 Redis 锁 `ticket:lock:{order_id}`
8. 发送 MQ 消息：异步写 MySQL 库存（sold_count+quantity）
9. 返回 SUCCESS

---

#### 6.2.2 退款结果回调

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/pay/callback/wechat/refund` |
| 鉴权 | 无（验签同上） |

**后端逻辑：**
1. 验签 + 解密
2. 更新订单退款状态
3. 记录 refund_time
4. Redis INCRBY 回补库存

---

### 6.3 核销端接口

> 核销端使用独立的核销小程序/H5，通过 operator 账号登录。

#### 6.3.1 核销员登录

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/verify/login` |
| 鉴权 | 无 |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 核销员账号 |
| password | string | 是 | 密码 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGci...",
    "operator_id": 5,
    "role": "票务员"
  }
}
```

---

#### 6.3.2 扫码核销

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/verify/scan` |
| 鉴权 | verify_token（核销员身份） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| qr_code | string | 是 | 扫码得到的核销码 |
| device_id | string | 否 | 核销设备 ID |

**响应：**
```json
{
  "code": 0,
  "data": {
    "order_no": "ORD...",
    "ticket_name": "成人票",
    "quantity": 3,
    "visit_date": "2026-06-01",
    "verify_result": "success"
  }
}
```

**后端逻辑：**
1. 计算 `hash = SHA256(qr_code)`
2. 查 order 关联的核销码哈希是否匹配
3. 校验订单 status=paid
4. 校验 visit_date 是否为当天（或允许的使用日期范围）
5. 更新订单 status=verified
6. 写入 verify_record
7. offline_flag 标识是否离线核销（网络异常时）

**错误场景：**
- 核销码无效 → code=50001
- 已核销 → code=50002
- 非当日票 → code=50003

---

#### 6.3.3 查询核销记录

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/verify/records` |
| 鉴权 | verify_token |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| date | string | 否 | 日期过滤 |
| page | int | 否 | 页码 |

---

### 6.4 管理后台接口

> 所有管理后台接口路径前缀：`/api/v1/admin`
> 鉴权：X-Session-Id 或 Cookie: session_id

#### 6.4.1 管理员登录

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/auth/login` |
| 鉴权 | 无 |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 密码 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "session_id": "sess_xxx",
    "admin": {
      "id": 1,
      "username": "admin",
      "role": "管理员"
    }
  }
}
```

---

#### 6.4.2 管理员登出

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/auth/logout` |
| 鉴权 | admin session |

---

#### 6.4.3 票种管理 - 列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/ticket-types` |
| 鉴权 | admin session |

**响应：** 返回全部票种及当前库存概览。

---

#### 6.4.4 票种管理 - 创建

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/ticket-types` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 票种名称 |
| base_price | int | 是 | 基础价格（分） |
| limit_per_user | int | 是 | 单人限购数量 |

---

#### 6.4.5 票种管理 - 更新

| 项目 | 值 |
|------|-----|
| 路径 | `PUT /api/v1/admin/ticket-types/{id}` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：** name、base_price、status、limit_per_user（按需传）。

---

#### 6.4.6 票种管理 - 上/下架

| 项目 | 值 |
|------|-----|
| 路径 | `PATCH /api/v1/admin/ticket-types/{id}/status` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 是 | on_sale / off_sale |

---

#### 6.4.7 库存管理 - 设置每日库存

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/stock/set` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticket_type_id | int | 是 | 票种 ID |
| date | string | 是 | 日期 YYYY-MM-DD |
| total_stock | int | 是 | 总库存数量 |

**响应：**
```json
{ "code": 0, "data": { "remaining": 500 } }
```

**后端逻辑：**
1. upsert daily_stock 记录
2. 同步写 Redis `ticket:stock:{ticket_type_id}:{date}` = total_stock

---

#### 6.4.8 库存管理 - 批量设置

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/stock/batch-set` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticket_type_id | int | 是 | 票种 ID |
| start_date | string | 是 | 起始日期 |
| end_date | string | 是 | 结束日期 |
| total_stock | int | 是 | 每日库存量 |

---

#### 6.4.9 库存管理 - 查询

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/stock` |
| 鉴权 | admin session |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ticket_type_id | int | 否 | 票种过滤 |
| date | string | 否 | 日期过滤 |

---

#### 6.4.10 订单管理 - 列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/orders` |
| 鉴权 | admin session |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | 状态过滤 |
| user_phone | string | 否 | 手机号搜索 |
| order_no | string | 否 | 订单号搜索 |
| date_from | string | 否 | 起始日期 |
| date_to | string | 否 | 结束日期 |
| page | int | 否 | 页码 |
| page_size | int | 否 | 每页条数 |

---

#### 6.4.11 订单管理 - 详情

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/orders/{order_id}` |
| 鉴权 | admin session |

---

#### 6.4.12 订单管理 - 手动退款

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/orders/{order_id}/refund` |
| 鉴权 | admin session（财务/管理员） |

**请求参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| refund_amount | int | 是 | 退款金额（分） |
| reason | string | 否 | 退款原因 |

---

#### 6.4.13 财务管理 - 收款统计

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/finance/payment-stats` |
| 鉴权 | admin session（财务/管理员） |

**请求参数：** date_from, date_to

**响应：**
```json
{
  "code": 0,
  "data": {
    "total_revenue": 50000,
    "total_refund": 3000,
    "order_count": 200,
    "refund_count": 5
  }
}
```

---

#### 6.4.14 核销管理 - 核销统计

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/verify/stats` |
| 鉴权 | admin session（运营/管理员） |

**请求参数：** date

**响应：**
```json
{
  "code": 0,
  "data": {
    "total_verified": 180,
    "total_pending": 20,
    "verify_rate": "90%"
  }
}
```

---

#### 6.4.15 核销记录 - 列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/verify/records` |
| 鉴权 | admin session |

**请求参数：** date, operator_id, page, page_size

---

#### 6.4.16 管理员管理 - 列表

| 项目 | 值 |
|------|-----|
| 路径 | `GET /api/v1/admin/users` |
| 鉴权 | admin session（管理员） |

---

#### 6.4.17 管理员管理 - 创建

| 项目 | 值 |
|------|-----|
| 路径 | `POST /api/v1/admin/users` |
| 鉴权 | admin session（管理员） |

**请求参数：** username, password, role

---

## 7. 订单号生成规则

```
格式: ORD + YYYYMMDDHHmmss + 6位随机数
示例: ORD202605091200000001
```

**保证方式：** 时间戳（精确到秒）+ 毫秒级序号/随机数，数据库 order_no 建 UNIQUE 索引。

---

## 8. 内部服务间调用关系

```
┌─────────────────────────────────────────────────────────┐
│                     Nginx / 网关                         │
│              路由 + 限流 + SSL 终止                        │
└────────┬──────────────────────────────┬─────────────────┘
         │                              │
    ┌────▼────┐                   ┌─────▼─────┐
    │ 游客服务  │                   │ 管理后台服务 │
    │ (Node.js)│                   │  (Node.js) │
    └────┬────┘                   └─────┬─────┘
         │                              │
    ┌────▼──────────────────────────────▼────┐
    │            业务服务层                    │
    │  ┌──────────┐  ┌──────┐  ┌──────────┐  │
    │  │ OrderSVC │  │PaySVC│  │VerifySVC │  │
    │  └────┬─────┘  └──┬───┘  └────┬─────┘  │
    │       │           │            │        │
    │  ┌────▼─────┐  ┌──▼───┐  ┌────▼─────┐  │
    │  │StockSVC  │  │StockSVC│ │StockSVC  │  │
    │  └──────────┘  └──────┘  └──────────┘  │
    └────────────────────────────────────────┘
         │           │            │
    ┌────▼───┐  ┌────▼────┐  ┌───▼────┐
    │ MySQL  │  │  Redis   │  │ 微信API │
    │ 7张表   │  │ 库存+锁  │  │ 支付+退款│
    └────────┘  └─────────┘  └────────┘
                       │
                  ┌────▼────┐
                  │   MQ    │
                  │(异步写库)│
                  └────┬────┘
                       │
                  ┌────▼────┐
                  │ MySQL   │
                  │库存同步  │
                  └─────────┘
```

### 服务职责划分

| 服务 | 职责 |
|------|------|
| **OrderSVC** | 订单创建、状态流转、取消、退票逻辑 |
| **PaySVC** | 微信统一下单、回调处理、退款调用 |
| **VerifySVC** | 核销码生成、扫码核销、核销记录 |
| **StockSVC** | Redis 库存操作（扣减/回补/查询）、MQ 消费同步 MySQL |

### 关键调用时序：购票支付流程

```
前端          游客服务           OrderSVC        StockSVC       PaySVC         Redis      MySQL      微信
 │               │                 │               │              │             │          │          │
 │─wechat login─>│                 │               │              │             │          │          │
 │<--token-------│                 │               │              │             │          │          │
 │               │                 │               │              │             │          │          │
 │─创建订单──────>│────────────────>│               │              │             │          │          │
 │               │                 │──扣库存───────>│              │             │──DECR───>│          │
 │               │                 │<──成功─────────│              │             │<─────────│          │
 │               │                 │──写订单───────>│              │             │          │──INSERT─>│
 │               │<──订单信息──────│               │              │             │          │          │
 │<──订单信息─────│                 │               │              │             │          │          │
 │               │                 │               │              │             │          │          │
 │─发起支付──────>│────────────────────────────────>│             │             │          │          │
 │               │                                  │─统一下单───>│             │          │          │
 │               │<─────────────────────────────────│<─prepay_id─│             │          │          │
 │<──支付参数─────│                                  │             │             │          │          │
 │               │                                  │             │             │          │          │
 │─调起微信──────>│                                  │             │             │──支付────>│          │
 │               │                                  │             │             │          │          │
 │               │                                  │             │<─回调通知───│          │<─成功────│
 │               │                                  │             │──验签+解密  │          │          │
 │               │                                  │             │──更新订单───│          │──UPDATE─>│
 │               │                                  │             │──写支付记录─│          │──INSERT─>│
 │               │                                  │             │──删Redis锁──│──DEL────>│          │
 │               │                                  │             │──发MQ消息──>│          │          │
 │               │                                  │             │             │          │          │
 │               │                                  │<────MQ消费────────────────│──UPDATE sold_count│
```

---

## 9. 定时任务

| 任务 | 频率 | 说明 |
|------|------|------|
| **订单超时取消** | 每 30 秒 | 扫描 expire_time < NOW() 且 status=pending 的订单，取消并回补库存 |
| **库存同步** | MQ 消费 | 消费 MQ 消息，将 Redis 扣减结果同步到 MySQL daily_stock.sold_count |
| **Redis 库存预热** | 每日 00:01 | 从 MySQL daily_stock 加载当日库存到 Redis |
| **退款超时检查** | 每 5 分钟 | 检查已发起退款但微信未回调的订单，主动查询退款状态 |
| **离线数据同步** | 每 1 分钟 | 扫描 verify_record 中 offline_flag=1 的记录，确认已同步 |

### 超时取消伪代码

```javascript
async function cancelExpiredOrders() {
  const expired = await Order.where({
    status: 'pending',
    expire_time: { '<': new Date() }
  }).findAll();

  for (const order of expired) {
    await transaction(async (tx) => {
      // 1. 更新订单状态
      await order.update({ status: 'cancelled', cancel_time: new Date() }, { transaction: tx });

      // 2. Redis 回补库存
      await redis.incrby(`ticket:stock:${order.ticket_type_id}:${order.visit_date}`, order.quantity);

      // 3. 删除订单锁
      await redis.del(`ticket:lock:${order.id}`);
    });
  }
}
```

---

## 10. 接口汇总表

| 模块 | 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|------|
| 授权 | POST | `/api/v1/auth/wechat/login` | 无 | 微信登录 |
| 用户 | POST | `/api/v1/user/bind-phone` | user | 绑定手机 |
| 用户 | GET | `/api/v1/user/info` | user | 用户信息 |
| 票务 | GET | `/api/v1/ticket/types` | 无 | 票种列表 |
| 订单 | POST | `/api/v1/orders` | user | 创建订单 |
| 订单 | POST | `/api/v1/orders/{id}/pay` | user | 发起支付 |
| 订单 | GET | `/api/v1/orders/{id}` | user | 订单详情 |
| 订单 | GET | `/api/v1/orders` | user | 我的订单列表 |
| 订单 | POST | `/api/v1/orders/{id}/cancel` | user | 取消订单 |
| 订单 | POST | `/api/v1/orders/{id}/refund` | user | 申请退票 |
| 支付 | POST | `/api/v1/pay/callback/wechat` | 验签 | 支付回调 |
| 支付 | POST | `/api/v1/pay/callback/wechat/refund` | 验签 | 退款回调 |
| 核销 | POST | `/api/v1/verify/login` | 无 | 核销员登录 |
| 核销 | POST | `/api/v1/verify/scan` | verify | 扫码核销 |
| 核销 | GET | `/api/v1/verify/records` | verify | 核销记录 |
| 管理 | POST | `/api/v1/admin/auth/login` | 无 | 管理员登录 |
| 管理 | POST | `/api/v1/admin/auth/logout` | admin | 管理员登出 |
| 管理 | GET | `/api/v1/admin/ticket-types` | admin | 票种列表 |
| 管理 | POST | `/api/v1/admin/ticket-types` | admin | 创建票种 |
| 管理 | PUT | `/api/v1/admin/ticket-types/{id}` | admin | 更新票种 |
| 管理 | PATCH | `/api/v1/admin/ticket-types/{id}/status` | admin | 上/下架 |
| 管理 | POST | `/api/v1/admin/stock/set` | admin | 设置库存 |
| 管理 | POST | `/api/v1/admin/stock/batch-set` | admin | 批量设置库存 |
| 管理 | GET | `/api/v1/admin/stock` | admin | 库存查询 |
| 管理 | GET | `/api/v1/admin/orders` | admin | 订单列表 |
| 管理 | GET | `/api/v1/admin/orders/{id}` | admin | 订单详情 |
| 管理 | POST | `/api/v1/admin/orders/{id}/refund` | admin | 手动退款 |
| 管理 | GET | `/api/v1/admin/finance/payment-stats` | admin | 收款统计 |
| 管理 | GET | `/api/v1/admin/verify/stats` | admin | 核销统计 |
| 管理 | GET | `/api/v1/admin/verify/records` | admin | 核销记录 |
| 管理 | GET | `/api/v1/admin/users` | admin | 管理员列表 |
| 管理 | POST | `/api/v1/admin/users` | admin | 创建管理员 |
