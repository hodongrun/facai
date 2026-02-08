.PHONY: dev stop logs db-init backend frontend

# 启动开发环境
dev:
	docker-compose up -d

# 停止服务
stop:
	docker-compose down

# 查看日志
logs:
	docker-compose logs -f

# 初始化数据库（首次运行，需要先启动 divine 的 postgres）
db-init:
	docker exec -it divine-postgres psql -U divine -c "CREATE DATABASE sumscore;" || true
	docker exec -it divine-postgres psql -U divine -c "GRANT ALL PRIVILEGES ON DATABASE sumscore TO divine;"

# 后端日志
logs-backend:
	docker-compose logs -f backend

# 前端日志
logs-frontend:
	docker-compose logs -f frontend

# 重建后端
rebuild-backend:
	docker-compose up -d --build backend

# 重建前端
rebuild-frontend:
	docker-compose up -d --build frontend

# 本地开发 - 后端
dev-backend:
	cd backend && go run ./cmd/api

# 本地开发 - 前端
dev-frontend:
	cd frontend && npm run dev
