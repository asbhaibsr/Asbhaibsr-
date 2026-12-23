# Copyright by - @asbhaibsr · All rights reserved.
# Bina likhit permission copy / use / bechna mana hai — LICENSE dekho.
# Repo / code chahiye to Telegram par baat karein: https://t.me/asbhaibsr
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 8000
CMD ["node", "server.js"]
