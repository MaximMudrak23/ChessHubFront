FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Reuse the generated Pages headers for the Nginx image.
RUN npm run build \
    && awk '/^  / { sep = index($0, ": "); printf "add_header %s \"%s\" always;\n", substr($0, 3, sep - 3), substr($0, sep + 2) }' dist/_headers > /app/security-headers.conf \
    && test -s /app/security-headers.conf \
    && mv dist/_headers /app/pages-headers

FROM nginx:1.30.9-alpine AS production

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/security-headers.conf /etc/nginx/security-headers.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
