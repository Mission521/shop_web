# 数据库设计

## ER 图

```mermaid
erDiagram
  USER ||--o{ PRODUCT : publishes
  USER ||--o{ ORDER : places
  USER ||--o{ FAVORITE : likes
  USER ||--o{ CART_ITEM : stores
  USER ||--o{ CHAT_MESSAGE : sends
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ OAUTH_ACCOUNT : binds
  CATEGORY ||--o{ PRODUCT : classifies
  PRODUCT ||--o{ PRODUCT_IMAGE : contains
  PRODUCT ||--o{ PRODUCT_EDIT_HISTORY : tracks
  PRODUCT ||--o{ ORDER_ITEM : appears
  PRODUCT ||--o{ FAVORITE : collects
  PRODUCT ||--o{ REVIEW : gets
  ORDER ||--o{ ORDER_ITEM : includes
  CONVERSATION ||--o{ CHAT_MESSAGE : contains
```

## 核心表说明

### `User`

- 存储买家、卖家、管理员账户。
- `role` 为不可变角色字段，注册后只能由管理员在数据库层修改。
- 密码使用 `BCrypt` 存储，个人信息展示时使用脱敏字段。

### `Product`

- 存储商品主信息。
- 关键约束：
  - 标题最大 30 字
  - 价格使用 `Decimal(10,2)`
  - 状态支持 `DRAFT`、`LISTED`、`UNLISTED`、`SOLD_OUT`
  - 审核状态支持 `PENDING`、`APPROVED`、`REJECTED`

### `Order` / `OrderItem`

- 一个订单只归属一个买家和一个卖家。
- 支持支付、发货、完成、取消的状态流转。
- 支付参考号使用 AES 加密后写入 `encryptedPayRef`。

### `Conversation` / `ChatMessage`

- 用于买卖双方一对一聊天。
- 按 `conversationId + createdAt` 建索引，支持时间排序和关键词搜索。

### `Notification`

- 存储聊天、订单、系统公告等消息。
- 支持站内实时推送，并可扩展短信和邮件发送日志。

## 索引设计

- `Product.categoryId`
- `Product.price`
- `Product.createdAt`
- `Product.status, Product.createdAt`
- `Order.buyerId, Order.createdAt`
- `Order.sellerId, Order.createdAt`
- `ChatMessage.conversationId, ChatMessage.createdAt`
- `Notification.userId, Notification.createdAt`
- `RefreshToken.userId, RefreshToken.expiresAt`

## 缓存建议

- Redis 热点缓存：
  - 首页推荐商品
  - 商品详情聚合信息
  - 卖家统计面板
  - 搜索联想词
- 建议 TTL：
  - 首页推荐 5 分钟
  - 商品详情 2 分钟
  - 搜索联想 15 分钟

## 审核机制

- `SensitiveWord` 表维护敏感词库。
- 商品发布时先走自动检测。
- 命中敏感词时进入人工审核队列，管理员可在后台处理。
