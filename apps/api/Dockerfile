FROM node:26.15.0-slim AS base
RUN npm i -g pnpm@11.29.0
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/tsconfig/package.json packages/tsconfig/
COPY packages/ai/package.json packages/ai/
COPY packages/contracts/package.json packages/contracts/
COPY packages/env/package.json packages/env/
COPY packages/physics/package.json packages/physics/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter @gravitum/api...

FROM base AS runner
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /app/packages/ai/node_modules ./packages/ai/node_modules
COPY --from=deps /app/packages/contracts/node_modules ./packages/contracts/node_modules
COPY --from=deps /app/packages/env/node_modules ./packages/env/node_modules
COPY package.json ./
COPY packages/ai ./packages/ai
COPY packages/contracts ./packages/contracts
COPY packages/env ./packages/env
COPY packages/physics ./packages/physics
COPY apps/api ./apps/api
USER node
EXPOSE 8787
CMD ["node", "apps/api/src/server.ts"]