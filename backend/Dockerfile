# 使用官方Node.js运行时作为基础镜像
FROM node:18-alpine

# 安装curl用于健康检查和构建依赖
RUN apk add --no-cache curl python3 python3-dev py3-setuptools make g++

# 设置工作目录
WORKDIR /app

# 安装依赖
COPY package*.json ./
RUN npm ci --only=production --no-optional

# 复制源代码
COPY . .

# 创建数据目录
RUN mkdir -p /app/data

# 设置权限
RUN chown -R node:node /app

# 切换到非root用户
USER node

# Rebuild sqlite3 for the container architecture as node user
RUN npm rebuild sqlite3 --build-from-source

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# 启动应用
CMD ["npm", "start"]