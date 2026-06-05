FROM 172.21.138.103/funaistudio/base-node:latest-curl1

WORKDIR /app

# 接收构建参数（默认走配置的 npm registry，Runner 可通过 --build-arg 覆盖）
ARG NPM_REGISTRY=https://registry.npmmirror.com

# 复制 package.json 和 lockfile（支持 monorepo：复制所有 package.json）
COPY package*.json ./

# 创建 .npmrc（使用构建参数配置 registry）
# 注意：不使用 COPY .npmrc* ./ 因为 podman/buildah 在文件不存在时会报错
RUN echo "registry=${NPM_REGISTRY}" > .npmrc

# 复制源代码（monorepo 需要先复制完整结构再安装依赖）
COPY . .

# 安装依赖（优先使用 npm ci，如果没有 lockfile 则使用 npm install）
# 对于 monorepo/workspaces，npm install 会自动安装所有 workspace 依赖
RUN npm ci 2>/dev/null || npm install

# 构建：同时兼容单包项目和 npm workspaces/monorepo
# --if-present：没有 build 脚本时静默跳过（exit 0），有脚本但失败时报错（exit non-zero）
# 关键：只在检测到 package.json.workspaces 时才执行 workspace build，不使用 || true 掩盖真实构建失败
RUN npm run build --if-present && \
    if node -e "const pkg=require('./package.json'); const ws=Array.isArray(pkg.workspaces)?pkg.workspaces:(pkg.workspaces&&Array.isArray(pkg.workspaces.packages)?pkg.workspaces.packages:[]); process.exit(ws.length ? 0 : 1)"; then \
      npm run build --workspaces --if-present; \
    else \
      echo 'No workspaces found, skipping workspace build'; \
    fi

ENV PORT=3000
ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm","run","start"]
