FROM node:24-alpine

WORKDIR /app

COPY package.json ./
COPY db.js seed.js server.js ./
COPY public ./public

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "server.js"]
