FROM node:22.21.1

# Establecer directorio de trabajo
WORKDIR /app

# Copiar archivos de dependencias
COPY package.json package-lock.json ./

# Instalar solo dependencias de producción
RUN npm ci --only=production

# Copiar el resto del código
COPY . .

# Exponer puerto del backend
EXPOSE 3000

# Iniciar el servidor
CMD ["node", "server.js"]
