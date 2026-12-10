# Caddy met de DuckDNS DNS-plugin, zodat we Let's Encrypt-certificaten kunnen
# ophalen via de DNS-01-challenge. DNS-01 heeft GEEN poort 80 nodig (die is op
# de gedeelde VPS van tennis-bot), in tegenstelling tot de HTTP-01-challenge.
FROM caddy:2-builder AS builder
RUN xcaddy build --with github.com/caddy-dns/duckdns

FROM caddy:2
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
# Onze eigen Caddyfile meebakken; anders draait de container met de default
# Caddyfile uit de image (file_server op :80) en krijg je geen HTTPS.
COPY Caddyfile /etc/caddy/Caddyfile
