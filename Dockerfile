FROM node:24-slim
WORKDIR /app
COPY index.html server.cjs physics.cjs three.cjs package.json ./
RUN mkdir /data && chown node:node /data
ENV DB_PATH=/data/blitz.sqlite PORT=8080
USER node
EXPOSE 8080
CMD ["node","server.cjs"]
