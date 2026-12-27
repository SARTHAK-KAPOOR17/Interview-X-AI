# syntax=docker/dockerfile:1
# A Java with only what javac and a solution need. The full one is ten times larger.
FROM node:26-alpine AS java
RUN apk add --no-cache openjdk21-jdk openjdk21-jmods binutils \
  && $(dirname $(readlink -f $(which javac)))/jlink --add-modules java.base,jdk.compiler --strip-debug --no-header-files --no-man-pages --generate-cds-archive --output /opt/java

FROM node:26-alpine
RUN apk add --no-cache tini g++ python3 \
  && header=$(find /usr/include/c++ -path '*bits/stdc++.h' | head -1) \
  && mkdir -p /opt/headers/bits && cp "$header" /opt/headers/bits/stdc++.h \
  && g++ -std=gnu++20 -O1 -w -static /opt/headers/bits/stdc++.h -o /opt/headers/bits/stdc++.h.gch
COPY --from=java /opt/java /opt/java
ENV PATH=/opt/java/bin:$PATH
WORKDIR /app
COPY server.mjs gateway.mjs ./
EXPOSE 2358
# It starts as root to give every program a user of its own. compose.yaml takes all other rights away.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=2s CMD wget -qO- http://127.0.0.1:2358/health || exit 1
# tini clears up programs whose parent has gone. Without it they would use up the process limit.
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.mjs"]
