from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import OwnerProfile
from accounts.utils import normalize_indian_mobile

User = get_user_model()


def ensure_super_admin_from_settings():
    """
    Idempotently create the initial Super Admin account from backend/.env settings.
    Never overwrites an existing admin password or creates duplicates.
    Returns (user_or_none, status_message).
    """
    email = (getattr(settings, 'SUPER_ADMIN_EMAIL', '') or '').strip().lower()
    password = getattr(settings, 'SUPER_ADMIN_PASSWORD', '') or ''
    raw_mobile = (getattr(settings, 'SUPER_ADMIN_MOBILE', '') or '').strip()
    username = (getattr(settings, 'SUPER_ADMIN_USERNAME', '') or 'superadmin').strip()

    if not email or not password:
        return None, 'skipped_missing_env'

    normalized_mobile = normalize_indian_mobile(raw_mobile) if raw_mobile else ''

    existing = None
    if email:
        existing = User.objects.filter(email__iexact=email).first()
    if not existing and username:
        existing = User.objects.filter(username__iexact=username).first()
    if not existing and normalized_mobile:
        profile = (
            OwnerProfile.objects.select_related('user')
            .filter(mobile_number=normalized_mobile)
            .first()
        )
        if profile:
            existing = profile.user

    if existing:
        updated_fields = []
        if not existing.is_superuser:
            existing.is_superuser = True
            updated_fields.append('is_superuser')
        if not existing.is_staff:
            existing.is_staff = True
            updated_fields.append('is_staff')
        if updated_fields:
            existing.save(update_fields=updated_fields)
        if normalized_mobile and not OwnerProfile.objects.filter(user=existing).exists():
            if not OwnerProfile.objects.filter(mobile_number=normalized_mobile).exists():
                OwnerProfile.objects.create(
                    user=existing, mobile_number=normalized_mobile
                )
        return existing, 'already_exists'

    with transaction.atomic():
        user = User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            first_name='Super',
            last_name='Admin',
        )
        if normalized_mobile:
            OwnerProfile.objects.create(
                user=user,
                mobile_number=normalized_mobile,
            )

    return user, 'created'


class Command(BaseCommand):
    help = 'Create the initial Super Admin account from backend/.env if missing.'

    def handle(self, *args, **options):
        user, status = ensure_super_admin_from_settings()
        if status == 'skipped_missing_env':
            self.stdout.write(
                self.style.WARNING(
                    'Skipped Super Admin seeding: SUPER_ADMIN_EMAIL or '
                    'SUPER_ADMIN_PASSWORD is not set in backend/.env.'
                )
            )
            return
        if status == 'already_exists':
            self.stdout.write(
                self.style.SUCCESS(
                    f'Super Admin already exists ({user.email or user.username}). '
                    'Password was NOT overwritten.'
                )
            )
            return
        self.stdout.write(
            self.style.SUCCESS(
                f'Created Super Admin account ({user.email}) with role SUPER_ADMIN.'
            )
        )
