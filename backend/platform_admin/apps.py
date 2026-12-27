import sys
from django.apps import AppConfig
from django.db.models.signals import post_migrate


def _auto_seed_super_admin(sender, **kwargs):
    if 'test' in sys.argv:
        return
    from django.db.utils import OperationalError, ProgrammingError
    from .management.commands.seed_super_admin import ensure_super_admin_from_settings

    try:
        ensure_super_admin_from_settings()
    except (OperationalError, ProgrammingError):
        pass


class PlatformAdminConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'platform_admin'

    def ready(self):
        post_migrate.connect(_auto_seed_super_admin, sender=self)
