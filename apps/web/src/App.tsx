import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth, type Role } from "./lib/auth";

type Product = {
  id: string;
  title: string;
  description: string;
  price: number;
  categoryName: string;
  subcategoryName: string;
  condition: string;
  favoritesCount: number;
  views: number;
  soldCount: number;
  image: string;
};

const demoProducts: Product[] = [
  {
    id: "1",
    title: "iPhone 13 128G",
    description: "成色 9 成新，电池健康 87%，支持同城面交。",
    price: 2899,
    categoryName: "数码家电",
    subcategoryName: "手机",
    condition: "9成新",
    favoritesCount: 34,
    views: 428,
    soldCount: 12,
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: "2",
    title: "MacBook Air M2",
    description: "轻微磕碰，功能完好，原装配件齐全。",
    price: 5680,
    categoryName: "数码家电",
    subcategoryName: "电脑",
    condition: "8成新",
    favoritesCount: 20,
    views: 190,
    soldCount: 6,
    image: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?q=80&w=1200&auto=format&fit=crop"
  },
  {
    id: "3",
    title: "皮质通勤托特包",
    description: "容量大，适合通勤，配色百搭。",
    price: 299,
    categoryName: "服饰鞋包",
    subcategoryName: "包袋",
    condition: "9成新",
    favoritesCount: 11,
    views: 87,
    soldCount: 4,
    image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=1200&auto=format&fit=crop"
  }
];

const sellerOrders = [
  { id: "SO-1001", buyer: "buyer-demo", status: "待发货", amount: 2899, shipping: "-" },
  { id: "SO-1002", buyer: "buyer-demo", status: "已完成", amount: 5680, shipping: "SF1234567890" }
];

const buyerOrders = [
  { id: "BO-2001", seller: "seller-demo", status: "待付款", amount: 2899, tracking: "-" },
  { id: "BO-2002", seller: "seller-demo", status: "运输中", amount: 299, tracking: "YT876543210" }
];

const sellerStats = [
  { label: "浏览量", value: "618" },
  { label: "收藏量", value: "65" },
  { label: "成交量", value: "18" },
  { label: "销售额", value: "¥8,579" }
];

const menuByRole: Record<Role | "GUEST", Array<{ to: string; label: string }>> = {
  BUYER: [
    { to: "/", label: "逛商品" },
    { to: "/favorites", label: "收藏" },
    { to: "/buyer/orders", label: "我的订单" },
    { to: "/chat", label: "消息" }
  ],
  SELLER: [
    { to: "/", label: "商品市场" },
    { to: "/seller/dashboard", label: "卖家工作台" },
    { to: "/seller/products", label: "商品管理" },
    { to: "/seller/orders", label: "订单管理" },
    { to: "/chat", label: "消息" }
  ],
  ADMIN: [
    { to: "/", label: "平台总览" },
    { to: "/seller/dashboard", label: "数据看板" },
    { to: "/chat", label: "消息" }
  ],
  GUEST: [{ to: "/", label: "首页" }]
};

const RequireRole = ({ roles, children }: { roles: Role[]; children: ReactNode }) => {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

const Shell = ({ children }: { children: ReactNode }) => {
  const { user, loginAsDemo, logout } = useAuth();
  const location = useLocation();
  const menu = menuByRole[user?.role || "GUEST"];

  return (
    <div className="page-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Second Chance Commerce</p>
          <h1>闲流</h1>
        </div>
        <nav className="nav">
          {menu.map((item) => (
            <Link className={location.pathname === item.to ? "active" : ""} key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="actions">
          <select
            value={user?.role || ""}
            onChange={(event) => loginAsDemo(event.target.value as Role)}
          >
            <option value="BUYER">买家演示</option>
            <option value="SELLER">卖家演示</option>
            <option value="ADMIN">管理员演示</option>
          </select>
          <button onClick={logout}>退出</button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
};

const HomePage = () => {
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState("latest");
  const [price, setPrice] = useState<[number, number]>([0, 9999]);

  const list = demoProducts.filter(
    (product) =>
      product.title.toLowerCase().includes(keyword.toLowerCase()) &&
      product.price >= price[0] &&
      product.price <= price[1]
  );
  const items =
    sort === "priceAsc"
      ? [...list].sort((a, b) => a.price - b.price)
      : sort === "priceDesc"
        ? [...list].sort((a, b) => b.price - a.price)
        : sort === "sales"
          ? [...list].sort((a, b) => b.soldCount - a.soldCount)
          : list;

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <p className="eyebrow">买家与卖家共用一套平台能力</p>
          <h2>从浏览、沟通、下单到履约，完整闭环的二手交易平台。</h2>
          <p>
            支持多级分类、模糊搜索、智能推荐、即时聊天、评价体系、卖家数据看板和基于角色的访问控制。
          </p>
        </div>
        <div className="hero-card">
          <strong>演示能力</strong>
          <ul>
            <li>RBAC 角色切换</li>
            <li>响应式商品瀑布流</li>
            <li>买家订单与收藏</li>
            <li>卖家商品与统计面板</li>
          </ul>
        </div>
      </section>

      <section className="toolbar">
        <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索商品、描述、联想词" />
        <input
          type="number"
          value={price[0]}
          onChange={(event) => setPrice([Number(event.target.value), price[1]])}
          placeholder="最低价"
        />
        <input
          type="number"
          value={price[1]}
          onChange={(event) => setPrice([price[0], Number(event.target.value)])}
          placeholder="最高价"
        />
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="latest">最新发布</option>
          <option value="priceAsc">价格升序</option>
          <option value="priceDesc">价格降序</option>
          <option value="sales">销量优先</option>
        </select>
      </section>

      <section className="grid cards">
        {items.map((product) => (
          <article key={product.id} className="card">
            <img alt={product.title} src={product.image} />
            <div className="card-body">
              <div className="meta-line">
                <span>{product.categoryName} / {product.subcategoryName}</span>
                <span>{product.condition}</span>
              </div>
              <h3>{product.title}</h3>
              <p>{product.description}</p>
              <div className="price-row">
                <strong>¥{product.price}</strong>
                <Link to={`/product/${product.id}`}>查看详情</Link>
              </div>
              <div className="meta-line">
                <span>{product.views} 浏览</span>
                <span>{product.favoritesCount} 收藏</span>
                <span>{product.soldCount} 成交</span>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};

const ProductPage = () => {
  const product = demoProducts[0];

  return (
    <div className="product-layout">
      <section className="gallery">
        <img alt={product.title} src={product.image} />
        <div className="gallery-strip">
          {[product.image, demoProducts[1].image, demoProducts[2].image].map((image) => (
            <img key={image} alt="preview" src={image} />
          ))}
        </div>
      </section>
      <section className="product-info card-panel">
        <p className="eyebrow">{product.categoryName} / {product.subcategoryName}</p>
        <h2>{product.title}</h2>
        <p>{product.description}</p>
        <strong className="price-large">¥{product.price}</strong>
        <div className="tag-row">
          <span>{product.condition}</span>
          <span>卖家信誉: 钻石卖家</span>
          <span>支持微信 / 支付宝 / 银行卡</span>
        </div>
        <div className="action-row">
          <button>加入购物车</button>
          <button className="ghost">收藏商品</button>
          <button className="ghost">联系卖家</button>
        </div>
        <div className="related-block">
          <h3>相关推荐</h3>
          <div className="mini-grid">
            {demoProducts.slice(1).map((item) => (
              <div key={item.id} className="mini-card">
                <img alt={item.title} src={item.image} />
                <strong>{item.title}</strong>
                <span>¥{item.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

const FavoritesPage = () => (
  <section className="stack">
    <div className="section-head">
      <h2>收藏夹</h2>
      <p>支持买家收藏商品并持续跟踪价格与状态。</p>
    </div>
    <div className="grid cards">
      {demoProducts.slice(0, 2).map((product) => (
        <article key={product.id} className="card">
          <img alt={product.title} src={product.image} />
          <div className="card-body">
            <h3>{product.title}</h3>
            <p>{product.description}</p>
            <strong>¥{product.price}</strong>
          </div>
        </article>
      ))}
    </div>
  </section>
);

const BuyerOrdersPage = () => (
  <section className="stack">
    <div className="section-head">
      <h2>我的订单</h2>
      <p>订单状态实时更新，支持物流跟踪、确认收货与评价。</p>
    </div>
    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>订单号</th>
            <th>卖家</th>
            <th>状态</th>
            <th>金额</th>
            <th>物流</th>
          </tr>
        </thead>
        <tbody>
          {buyerOrders.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.seller}</td>
              <td>{order.status}</td>
              <td>¥{order.amount}</td>
              <td>{order.tracking}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const SellerDashboardPage = () => (
  <section className="stack">
    <div className="section-head">
      <h2>卖家数据看板</h2>
      <p>支持按日/周/月查看浏览、收藏、成交量与销售额。</p>
    </div>
    <div className="stats-grid">
      {sellerStats.map((item) => (
        <article className="stat-card" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </article>
      ))}
    </div>
    <div className="chart-card">
      <div className="bar-group">
        <div style={{ height: "40%" }} />
        <div style={{ height: "68%" }} />
        <div style={{ height: "88%" }} />
      </div>
      <div className="bar-labels">
        <span>日</span>
        <span>周</span>
        <span>月</span>
      </div>
    </div>
  </section>
);

const SellerProductsPage = () => (
  <section className="stack">
    <div className="section-head">
      <h2>商品管理</h2>
      <p>支持批量上架、下架、删除，以及查看编辑历史。</p>
    </div>
    <div className="toolbar compact">
      <button>批量上架</button>
      <button className="ghost">批量下架</button>
      <button className="ghost">批量删除</button>
    </div>
    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>商品</th>
            <th>价格</th>
            <th>状态</th>
            <th>浏览 / 收藏 / 成交</th>
            <th>编辑历史</th>
          </tr>
        </thead>
        <tbody>
          {demoProducts.map((product) => (
            <tr key={product.id}>
              <td>{product.title}</td>
              <td>¥{product.price}</td>
              <td>已上架</td>
              <td>{product.views} / {product.favoritesCount} / {product.soldCount}</td>
              <td>2 次</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const SellerOrdersPage = () => (
  <section className="stack">
    <div className="section-head">
      <h2>卖家订单管理</h2>
      <p>支持待付款、已付款、已发货、已完成、已取消全链路状态跟踪和导出。</p>
    </div>
    <div className="table-card">
      <table>
        <thead>
          <tr>
            <th>订单号</th>
            <th>买家</th>
            <th>状态</th>
            <th>金额</th>
            <th>运单号</th>
          </tr>
        </thead>
        <tbody>
          {sellerOrders.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.buyer}</td>
              <td>{order.status}</td>
              <td>¥{order.amount}</td>
              <td>{order.shipping}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const ChatPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { id: "1", sender: "buyer-demo", content: "这台手机支持同城自提吗？", read: true },
    { id: "2", sender: "seller-demo", content: "支持，今晚 8 点后可以。", read: false }
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        { id: "3", sender: "system", content: "订单 BO-2002 状态已更新为运输中。", read: false }
      ]);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section className="chat-layout">
      <aside className="conversation-list">
        <h2>会话</h2>
        <div className="conversation-item active">
          <strong>关于 iPhone 13</strong>
          <span>未读 1</span>
        </div>
        <div className="conversation-item">
          <strong>系统公告</strong>
          <span>未读 1</span>
        </div>
      </aside>
      <div className="chat-panel">
        <div className="chat-header">
          <div>
            <h3>{user?.role === "SELLER" ? "买家咨询" : "卖家会话"}</h3>
            <p>支持历史消息搜索、已读未读状态和实时提醒。</p>
          </div>
          <input placeholder="搜索聊天记录" />
        </div>
        <div className="messages">
          {messages.map((message) => (
            <div key={message.id} className={`bubble ${message.sender === "seller-demo" ? "self" : ""}`}>
              <strong>{message.sender}</strong>
              <p>{message.content}</p>
              <span>{message.read ? "已读" : "未读"}</span>
            </div>
          ))}
        </div>
        <div className="composer">
          <input placeholder="输入消息内容" />
          <button>发送</button>
        </div>
      </div>
    </section>
  );
};

const AppRoutes = () => (
  <Shell>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/product/:id" element={<ProductPage />} />
      <Route
        path="/favorites"
        element={
          <RequireRole roles={["BUYER", "ADMIN"]}>
            <FavoritesPage />
          </RequireRole>
        }
      />
      <Route
        path="/buyer/orders"
        element={
          <RequireRole roles={["BUYER", "ADMIN"]}>
            <BuyerOrdersPage />
          </RequireRole>
        }
      />
      <Route
        path="/seller/dashboard"
        element={
          <RequireRole roles={["SELLER", "ADMIN"]}>
            <SellerDashboardPage />
          </RequireRole>
        }
      />
      <Route
        path="/seller/products"
        element={
          <RequireRole roles={["SELLER", "ADMIN"]}>
            <SellerProductsPage />
          </RequireRole>
        }
      />
      <Route
        path="/seller/orders"
        element={
          <RequireRole roles={["SELLER", "ADMIN"]}>
            <SellerOrdersPage />
          </RequireRole>
        }
      />
      <Route
        path="/chat"
        element={
          <RequireRole roles={["BUYER", "SELLER", "ADMIN"]}>
            <ChatPage />
          </RequireRole>
        }
      />
    </Routes>
  </Shell>
);

export const App = () => (
  <AuthProvider>
    <AppRoutes />
  </AuthProvider>
);
