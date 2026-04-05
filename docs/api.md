# API 文档

Base URL: `http://localhost:4000/api`

## 认证

### `GET /security/csrf-token`

- 生成 CSRF Token
- 写入 `csrf-token` Cookie，并要求后续写操作带上 `x-csrf-token`

### `POST /auth/register`

请求体：

```json
{
  "username": "seller-demo",
  "email": "seller@example.com",
  "password": "Password123",
  "role": "SELLER"
}
```

### `POST /auth/login`

响应：

```json
{
  "accessToken": "jwt",
  "refreshToken": "token",
  "user": {
    "id": "seller-demo",
    "username": "seller-demo",
    "role": "SELLER",
    "phone": "138****5678",
    "creditScore": 99
  }
}
```

### `POST /auth/refresh`

- 使用刷新令牌换取新 `accessToken`
- 默认 7 天有效，刷新令牌保留 30 天

### `GET /auth/oauth/:provider`

- 支持 `wechat`、`qq`、`alipay`
- 当前返回接入占位信息，待填写正式第三方凭据

## 商品

### `POST /uploads/images`

- 权限：`SELLER` / `ADMIN`
- 图片上传压缩接口，占位返回压缩后尺寸与访问 URL

### `GET /products`

查询参数：

- `keyword`
- `category`
- `minPrice`
- `maxPrice`
- `sort=latest|priceAsc|priceDesc|sales`

### `GET /products/:id`

- 返回商品详情、卖家信誉和相关推荐

### `POST /products`

- 权限：`SELLER` / `ADMIN`
- 自动执行敏感词审核

### `PATCH /products/:id`

- 权限：`SELLER` / `ADMIN`
- 自动写入编辑历史

### `POST /products/batch`

请求体：

```json
{
  "ids": ["product-1", "product-2"],
  "action": "UNLISTED"
}
```

## 收藏与购物车

### `POST /favorites/:productId`

- 权限：`BUYER` / `ADMIN`

### `GET /favorites`

- 返回当前用户收藏商品列表

### `POST /cart`

```json
{
  "productId": "product-1",
  "quantity": 2
}
```

### `GET /cart`

- 返回当前买家购物车明细

### `DELETE /cart/:productId`

- 删除购物车商品

## 订单

### `POST /orders`

```json
{
  "productIds": ["product-1"],
  "paymentMethod": "ALIPAY",
  "paymentReference": "202604050001"
}
```

### `GET /orders`

- 买家返回自己的订单
- 卖家返回自己店铺的订单

### `PATCH /orders/:id/status`

```json
{
  "action": "ship",
  "shippingCompany": "SF",
  "trackingNumber": "SF1234567890"
}
```

### `GET /orders/export`

- 权限：`SELLER` / `ADMIN`
- 返回 CSV 数据

## 评价

### `POST /reviews`

```json
{
  "productId": "product-1",
  "rating": 5,
  "content": "成色符合描述，发货很快。"
}
```

## 聊天

### `GET /chat/conversations`

- 返回当前用户参与的会话

### `POST /chat/messages`

```json
{
  "conversationId": "conv-1",
  "receiverId": "seller-demo",
  "content": "支持小刀吗？"
}
```

### `GET /chat/messages?conversationId=conv-1&keyword=刀`

- 支持关键词搜索聊天记录

### `PATCH /chat/messages/:id/read`

- 更新已读状态

## 通知与支付

### `GET /notifications`

- 获取站内消息

### `POST /payments/intents`

- 预留微信支付 / 支付宝 / 银行卡接入层

## 错误码

- `400` 参数错误或非法状态流转
- `401` 未登录或 Token 失效
- `403` 角色无权限访问
- `404` 资源不存在
- `409` 资源冲突
