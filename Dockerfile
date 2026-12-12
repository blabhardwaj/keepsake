FROM node:24-bookworm-slim AS client
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --workspace client --include-workspace-root
COPY client client
RUN npm run build -w client

FROM node:24-bookworm-slim AS server
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev --workspace server \
  && cd node_modules/onnxruntime-node/bin/napi-v6 \
  && rm -rf darwin win32 \
  && find linux -mindepth 1 -maxdepth 1 ! -name "$(uname -m | sed 's/x86_64/x64/;s/aarch64/arm64/')" -exec rm -rf {} + \
  && rm -f linux/*/libonnxruntime_providers_cuda.so linux/*/libonnxruntime_providers_tensorrt.so \
  && rm -f /app/node_modules/onnxruntime-web/dist/*.wasm \
  && npm cache clean --force
COPY server/src server/src
RUN MONGODB_URI=mongodb://build/none GROQ_API_KEY=build GROQ_MODEL=build \
  CLIENT_ORIGIN=http://build EMBEDDINGS=on \
  node --input-type=module -e "const { warmModel } = await import('./server/src/services/embed.js'); await warmModel();"

FROM node:24-bookworm-slim
ENV NODE_ENV=production CLIENT_DIST=/app/client/dist PORT=5000 \
  NODE_OPTIONS=--max-old-space-size=256 UV_THREADPOOL_SIZE=2
WORKDIR /app
COPY --from=server /app/node_modules node_modules
COPY --from=server /app/server server
COPY --from=client /app/client/dist client/dist
COPY samples samples
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "server/src/server.js"]
