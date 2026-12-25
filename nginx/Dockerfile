FROM nginxinc/nginx-unprivileged:stable-alpine
# Lets the config use the DNS server of the network it runs in, such as Docker's or a cluster's.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 WEB_UPSTREAM=web:3000
COPY templates/ /etc/nginx/templates/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --start-interval=2s \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/nginx-health"]
