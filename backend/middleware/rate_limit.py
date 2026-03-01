import logging
import time

request_logger = logging.getLogger('apps.accounts')


class RequestLoggingMiddleware:
    """Logs all incoming API requests."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.time()
        response = self.get_response(request)
        duration = (time.time() - start_time) * 1000

        if request.path.startswith('/api/'):
            request_logger.debug(
                f'{request.method} {request.path} {response.status_code} {duration:.2f}ms'
            )

        return response
