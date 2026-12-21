FROM python:3.13.17-alpine

RUN pip install --no-cache-dir 'radicale[bcrypt]==3.8.3' \
    && mkdir -p /etc/radicale /var/lib/radicale

COPY config /etc/radicale/config
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENV RADICALE_CONFIG=/etc/radicale/config
EXPOSE 5232

ENTRYPOINT ["/entrypoint.sh"]
