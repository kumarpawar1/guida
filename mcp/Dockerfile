FROM node:24-bookworm-slim
WORKDIR /opt/guida
COPY dist/ dist/
COPY data/ data/
COPY ui/ ui/
COPY skills/ skills/
COPY LICENSE README.md ./
COPY notices/ notices/
ENV NODE_ENV=production GUIDA_BIND=0.0.0.0 PORT=8787
USER node
EXPOSE 8787
CMD ["node","dist/server.cjs","--http"]
