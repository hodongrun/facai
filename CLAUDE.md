# SumScore - 打牌积分记录工具

## 重要问题
 昵称重复

## 项目概述

SumScore 是一个轻量级的打牌积分记录工具，支持多人实时记分、QR码邀请入房、历史战绩归档等功能。

- **前端**: Next.js 14 + React 18 + Zustand + Tailwind CSS
- **后端**: Go + Gin + GORM + Redis
- **数据库**: PostgreSQL (复用 divine 项目中间件)
- **端口**: 后端 8090, 前端 3001

---

## 目录结构

```
sumscore/
├── docker-compose.yml
├── backend/
│   ├── cmd/api/main.go              # 入口
│   ├── internal/
│   │   ├── config/                  # 配置管理
│   │   ├── database/                # 数据库连接 (postgres.go, redis.go, migrate.go)
│   │   ├── model/                   # 数据模型
│   │   │   ├── user.go              # 用户
│   │   │   ├── room.go              # 房间
│   │   │   ├── room_member.go       # 房间成员
│   │   │   ├── score_transfer.go    # 分数转移记录
│   │   │   └── game_history.go      # 历史战绩
│   │   ├── repository/              # 数据访问层
│   │   ├── service/                 # 业务逻辑层
│   │   ├── handler/                 # HTTP 处理器 + dto/
│   │   ├── middleware/              # 中间件 (cors.go, auth.go)
│   │   └── router/router.go         # 路由配置
│   └── pkg/
│       ├── redis/room_cache.go      # Redis 缓存封装
│       └── utils/code_generator.go  # 4位房间码生成器
└── frontend/
    └── src/
        ├── app/
        │   ├── home/page.tsx        # 首页
        │   ├── room/
        │   │   ├── create/page.tsx  # 创建房间 (自动创建并跳转)
        │   │   ├── join/page.tsx    # 扫码/输入房间码
        │   │   └── [code]/page.tsx  # 房间详情页
        │   └── history/page.tsx     # 历史战绩
        ├── components/
        │   ├── ui/                  # 基础组件 (Button, Input, Modal, Avatar)
        │   ├── onboarding/          # 首次进入昵称设置弹窗
        │   └── room/                # 房间相关组件
        ├── stores/                  # Zustand 状态管理
        ├── lib/                     # API 封装、工具函数
        └── types/index.ts           # TypeScript 类型定义
```

---

## 数据模型

### users
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| nickname | VARCHAR(50) | 昵称，默认"玩家" |
| avatar_url | VARCHAR(255) | 头像URL |
| device_id | VARCHAR(100) | 设备标识，唯一索引 |

### rooms
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| code | VARCHAR(4) | 4位房间码，唯一 |
| owner_id | UUID | 房主ID |
| name | VARCHAR(100) | 房间名称 (可选) |
| status | ENUM | active / settled / closed |
| settled_at | TIMESTAMP | 结算时间 |

### room_members
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| room_id | UUID | 房间ID |
| user_id | UUID | 用户ID |
| score | INT | 当前累计分数 |
| is_active | BOOLEAN | 是否在房间内 |

### score_transfers
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| room_id | UUID | 房间ID |
| loser_id | UUID | 输家ID |
| winner_id | UUID | 赢家ID |
| amount | INT | 转移分数 |
| is_revoked | BOOLEAN | 是否已撤销 |

### game_history
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| room_id | UUID | 房间ID |
| room_code | VARCHAR(4) | 房间码 (归档用) |
| user_id | UUID | 用户ID |
| final_score | INT | 最终分数 |
| rank | INT | 排名 |
| player_count | INT | 玩家数量 |

---

## API 设计

### 用户 API
| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/user/register` | 设备ID注册/登录 |
| GET | `/api/user/profile` | 获取用户信息 |
| PUT | `/api/user/profile` | 更新昵称 |
| GET | `/api/user/history` | 获取历史战绩 |

### 房间 API
| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/room/create` | 创建房间 (自动生成4位码) |
| GET | `/api/room/:code` | 获取房间信息 |
| POST | `/api/room/:code/join` | 加入房间 |
| POST | `/api/room/:code/leave` | 退出房间 |
| POST | `/api/room/:code/settle` | 结算房间 (仅房主) |

### 记分 API
| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/room/:code/score` | 记录分数转移 |
| GET | `/api/room/:code/transfers` | 获取转移记录 |
| DELETE | `/api/room/:code/transfer/:id` | 撤销记录 |

---

## Redis 缓存策略

| Key | 类型 | 说明 | TTL |
|-----|------|------|-----|
| `room:{code}` | Hash | 房间信息缓存 | 24h |
| `room:{code}:members` | Hash | 成员分数缓存 | 24h |
| `user:{id}:current_room` | String | 用户当前所在房间 | 24h |
| `device:{device_id}` | String | 设备到用户ID映射 | - |
| `room_codes` | Set | 已使用的房间码集合 | - |

---

## 核心业务流程

### 1. 用户认证流程
```
前端生成 device_id (UUID) → 存储到 localStorage
     ↓
POST /api/user/register { device_id }
     ↓
后端查找或创建用户 → 返回 JWT token
     ↓
前端存储 token → 后续请求带 Authorization header
```

### 2. 开房流程
```
用户点击「开房」→ 跳转 /room/create
     ↓
自动调用 POST /api/room/create
     ↓
生成4位唯一房间码 → 创建房间 → 房主自动加入
     ↓
跳转 /room/{code}?showQR=1 → 自动弹出邀请二维码
```

### 3. 记分流程
```
点击「输家」头像 → 弹出 ScoreTransferModal
     ↓
选择赢家 + 输入分数 (快捷: 1/2/3/5/10)
     ↓
POST /api/room/:code/score { loser_id, winner_id, amount }
     ↓
事务更新: 输家 score -= amount, 赢家 score += amount
     ↓
刷新成员列表和记录
```

### 4. 结算流程
```
房主点击「结算」→ 确认弹窗
     ↓
POST /api/room/:code/settle
     ↓
按分数排名 → 创建 game_history 记录
     ↓
房间状态 → settled, 成员 is_active → false
     ↓
清除 Redis 缓存 → 释放房间码
     ↓
显示结算结果 → 跳转首页
```

---

## 关键技术点

### 房间码生成
- 4位纯数字 (0-9)
- Redis Set 存储已使用码，避免碰撞
- 最多尝试100次生成
- 结算后释放码回池

### 防重复入房
- Redis 缓存用户当前房间
- CreateRoom 时检查缓存是否有效
- 若房间已关闭或用户非活跃成员，自动清理缓存

### 前端状态管理
- `userStore`: 用户信息、认证状态
- `roomStore`: 当前房间、转移记录、操作方法

---

## 启动命令

```bash
# 启动服务 (复用 divine 网络)
cd /root/test/sumscore
docker compose up -d

# 进入后端容器启动服务
docker exec -it sumscore-backend bash
cd /app && make dev

# 进入前端容器启动服务
docker exec -it sumscore-frontend bash
cd /app && npm run dev
```

访问: http://localhost:3001

---

## 产品设计历史

### v1.0 (2026-01-26) - 初始版本

#### 核心功能
- [x] 设备ID匿名认证 (无需注册登录)
- [x] 首次进入强制设置昵称
- [x] 一键开房 (自动生成4位房间码)
- [x] QR码邀请 + 手动输入房间码加入
- [x] 摄像头扫码加入 (html5-qrcode)
- [x] 点击输家头像记分
- [x] 分数转移记录 + 撤销功能
- [x] 房主结算 + 排名归档
- [x] 历史战绩查看

#### 设计决策

| 决策点 | 选择 | 理由 |
|--------|------|------|
| 认证方式 | 设备ID匿名 | 降低使用门槛，即开即用 |
| 房间码长度 | 4位数字 | 简短易记，10000种组合足够日常使用 |
| 房间名称 | 可选 | 简化开房流程，大多数场景无需命名 |
| 记分交互 | 点击输家触发 | 符合"谁输了记谁的分"的心智模型 |
| 快捷分数 | 1/2/3/5/10 | 覆盖常见麻将/扑克计分场景 |
| 数据刷新 | 5秒轮询 | 简单可靠，无需 WebSocket 复杂度 |

#### 简化项 (v1.0 暂不实现)
- [ ] 圈数统计 - 用户反馈暂不需要
- [ ] 房间名称必填 - 简化流程
- [ ] 多房间同时在线 - 一个用户只能在一个房间
- [ ] 房主转让 - 房主只能结算退出
- [ ] 实时推送 - 使用轮询替代 WebSocket

#### 已知限制
1. 用户同时只能在一个房间
2. 房主不能退出，只能结算
3. 结算后房间不可恢复
4. 无账号体系，换设备数据丢失

---

### 未来规划 (Backlog)

#### v1.1 - 体验优化
- [ ] WebSocket 实时推送
- [ ] 房主转让功能
- [ ] 房间内聊天/表情
- [ ] 深色模式

#### v1.2 - 数据增强
- [ ] 微信登录 (跨设备同步)
- [ ] 战绩统计 (胜率/总输赢)
- [ ] 好友系统
- [ ] 常用牌友快速邀请

#### v2.0 - 扩展场景
- [ ] 自定义计分规则
- [ ] 多种游戏模板 (麻将/斗地主/德州)
- [ ] 赛事模式 (多桌/淘汰赛)
