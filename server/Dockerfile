FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY server/market.py server/oal.py /app/server/
COPY site/ /app/site/
RUN mkdir -m 700 /var/lib/oal && chown 10001:10001 /var/lib/oal
USER 10001:10001
VOLUME ["/var/lib/oal"]
EXPOSE 8080
CMD ["python", "server/oal.py", "--db", "/var/lib/oal/market.sqlite3", "serve", "--host", "0.0.0.0"]
