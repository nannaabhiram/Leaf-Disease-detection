FROM nginx:stable-alpine

LABEL org.opencontainers.image.title="Leaf Disease Detection" \
      org.opencontainers.image.description="Browser-based plant identification and crop disease screening" \
      org.opencontainers.image.source="https://github.com/nannaabhiram/Leaf-Disease-detection" \
      org.opencontainers.image.url="https://nannaabhiram.github.io/Leaf-Disease-detection/" \
      org.opencontainers.image.version="1.0.1"

COPY index.html app.js plant-models.js styles.css LICENSE MODEL-CREDITS /usr/share/nginx/html/
COPY models/ /usr/share/nginx/html/models/

EXPOSE 80
