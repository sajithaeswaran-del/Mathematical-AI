FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package.json ./
RUN npm install --omit=dev

# Copy source
COPY src/ ./src/

# Storage directory for generated PDFs / DOCXs / recordings
RUN mkdir -p storage/documents

EXPOSE 4000

CMD ["node", "src/server.js"]
