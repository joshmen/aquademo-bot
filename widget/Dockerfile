# Widget (Next.js) - modo dev para el stack standalone (contexto = ./widget)
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
# NEXT_PUBLIC_CHATBOT_URL se inyecta por env en docker-compose
CMD ["npm", "run", "dev"]
