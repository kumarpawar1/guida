FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node server.mjs package.json ./
RUN mkdir -p /data && chown node:node /data && chmod 700 /data
USER node
ENV GUIDA_SYNC_DB=/data/study.sqlite GUIDA_SYNC_HOST=0.0.0.0 PORT=8787
EXPOSE 8787
CMD ["node","server.mjs"]
