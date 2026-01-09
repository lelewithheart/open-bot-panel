FROM node:18-alpine

WORKDIR /app

# Copy everything
COPY . .

# Install dependencies only if package.json exists
RUN if [ -f package.json ]; then npm install --production; fi

CMD ["node", "index.js"]
