import multiprocessing

# Server socket
bind = '0.0.0.0:8000'
backlog = 2048

# Workers
workers = multiprocessing.cpu_count() * 2 + 1
worker_class = 'sync'
worker_connections = 1000
timeout = 30
keepalive = 5
max_requests = 1000
max_requests_jitter = 100

# Logging
accesslog = 'logs/gunicorn_access.log'
errorlog = 'logs/gunicorn_error.log'
loglevel = 'info'
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s'

# Process naming
proc_name = 'arcade_gunicorn'

# Server mechanics
preload_app = True
daemon = False
pidfile = 'gunicorn.pid'

# SSL (configure paths if terminating SSL at gunicorn)
# keyfile = '/etc/ssl/private/server.key'
# certfile = '/etc/ssl/certs/server.crt'
