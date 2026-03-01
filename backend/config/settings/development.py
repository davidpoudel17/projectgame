from .base import *

DEBUG = True

INSTALLED_APPS += ['django.contrib.admin']

EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

LOGGING['loggers']['django']['level'] = 'DEBUG'
