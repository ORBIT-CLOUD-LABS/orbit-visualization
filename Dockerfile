# syntax=docker/dockerfile:1

# 정적 파일을 빌드해 nginx로 내보낸다. 운영은 orbit-server와 같은 이름(campaign.orbit-labs.space)에서
# `/`는 이 이미지가, `/api`는 서버가 받으므로 API 주소는 경로만 넣는다. → docs/deploy.md
FROM node:24-alpine3.24@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS build
WORKDIR /app

# package.json의 packageManager(pnpm) 버전을 그대로 쓴다
RUN corepack enable

# 의존성 레이어를 캐시하기 위해 lock 파일을 먼저 복사
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY . .

# VITE_* 는 빌드 결과(브라우저 코드)에 그대로 들어간다. 비밀값을 넣지 않는다
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_MAP_TILE_URL=$VITE_MAP_TILE_URL
RUN pnpm build

# root가 아닌 사용자(101)로 8080에서 받는 nginx
FROM nginxinc/nginx-unprivileged:1.30.6-alpine3.24@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
