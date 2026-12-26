import logging
import time
import urllib.error

from django.core.management.base import BaseCommand
from django.db import OperationalError, close_old_connections
from django.db.models import F

from core.autotranslate import run
from core.models import TranslationJob

log = logging.getLogger(__name__)
MAX_ATTEMPTS = 5


class Command(BaseCommand):
    help = "Переводит записи из очереди автоперевода"

    def add_arguments(self, parser):
        parser.add_argument("--once", action="store_true", help="Обработать очередь и выйти")

    def handle(self, once=False, **_):
        while True:
            pause = 2
            try:
                close_old_connections()
                job = TranslationJob.objects.filter(attempts__lt=MAX_ATTEMPTS).order_by("attempts", "updated_at").first()
                if job:
                    pause = self.process(job)
                elif once:
                    return
            except OperationalError as e:
                log.error("База недоступна: %s", e)
                pause = 10
            if once and pause:
                return
            time.sleep(pause)

    def process(self, job):
        try:
            run(job)
            return 0
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if not isinstance(e, urllib.error.HTTPError):
                log.warning("Переводчик недоступен, повторю позже: %s", e)
                return 10
            error = e
        except OperationalError:
            raise
        except Exception as e:  # одна плохая запись не должна останавливать очередь
            error = e
        log.error("Не удалось перевести %s %s: %r", job.model, job.object_id, error)
        TranslationJob.objects.filter(pk=job.pk).update(attempts=F("attempts") + 1)
        return 5
