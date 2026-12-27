from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from platform_admin.models import (
    PlatformSettings,
    ShopSubscription,
    SubscriptionPayment,
    SubscriptionPlan,
)
from platform_admin.subscriptions import (
    check_product_limit,
    ensure_default_plans,
    get_or_refresh_shop_subscription,
)
from products.models import Product
from shops.models import Shop

User = get_user_model()


class SubscriptionSystemTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        ensure_default_plans()
        self.admin = User.objects.create_superuser(
            username='subadmin',
            email='subadmin@example.com',
            password='AdminPassword123!',
        )
        self.free_plan = SubscriptionPlan.objects.get(code='free')
        self.basic_plan = SubscriptionPlan.objects.get(code='basic')
        self.premium_plan = SubscriptionPlan.objects.get(code='premium')

    def _register_payload(self, mobile, shop_mobile, plan_id=None, billing_cycle='monthly'):
        data = {
            'full_name': 'Owner Test',
            'mobile_number': mobile,
            'email': '',
            'password': 'StrongPassword!123',
            'confirm_password': 'StrongPassword!123',
            'shop_name': f'Shop {mobile[-4:]}',
            'shop_category': 'kirana_grocery',
            'shop_mobile_number': shop_mobile,
            'shop_address': 'Main Market Road, Pune',
            'city': 'Pune',
            'pin_code': '411001',
            'delivery_available': 'true',
            'pickup_available': 'true',
            'billing_cycle': billing_cycle,
        }
        if plan_id is not None:
            data['plan_id'] = plan_id
        return data

    def test_default_plans_seeded_and_public_endpoint(self):
        res = self.client.get('/api/platform-admin/subscriptions/public/')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data['subscriptions_enabled'])
        codes = {p['code'] for p in res.data['plans']}
        self.assertEqual(codes, {'free', 'basic', 'premium'})
        self.assertEqual(self.free_plan.max_products, 20)
        self.assertEqual(self.basic_plan.max_products, 100)
        self.assertIsNone(self.premium_plan.max_products)

    def test_free_registration_active_and_product_limit_enforced(self):
        reg = self.client.post(
            '/api/auth/register/',
            self._register_payload('9811111111', '9811111112', plan_id=self.free_plan.id),
            format='multipart',
        )
        self.assertEqual(reg.status_code, 201)
        shop = Shop.objects.get(pk=reg.data['shop']['id'])
        sub = ShopSubscription.objects.get(shop=shop)
        self.assertEqual(sub.status, 'active')
        self.assertEqual(sub.plan.code, 'free')

        # Create 20 products -> allowed; 21st -> blocked (403)
        for i in range(20):
            Product.objects.create(
                shop=shop, name=f'Item {i}', price=Decimal('10.00'), stock=5
            )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}")
        blocked = self.client.post(
            '/api/products/',
            {'name': 'Item 21', 'price': '10.00', 'stock': 5},
            format='json',
        )
        self.assertEqual(blocked.status_code, 403)

    def test_paid_registration_pending_and_admin_activation_and_expiry(self):
        reg = self.client.post(
            '/api/auth/register/',
            self._register_payload('9822222221', '9822222222', plan_id=self.basic_plan.id),
            format='multipart',
        )
        self.assertEqual(reg.status_code, 201)
        shop = Shop.objects.get(pk=reg.data['shop']['id'])
        sub = ShopSubscription.objects.get(shop=shop)
        self.assertEqual(sub.status, 'pending_payment')
        self.assertEqual(sub.plan.code, 'basic')
        self.assertTrue(
            SubscriptionPayment.objects.filter(
                subscription=sub, verification_status='pending_verification'
            ).exists()
        )

        # Admin manually verifies & activates Premium
        self.client.force_authenticate(user=self.admin)
        patch_res = self.client.patch(
            f'/api/platform-admin/shop-subscriptions/{shop.id}/',
            {
                'action': 'assign',
                'plan_id': self.premium_plan.id,
                'billing_cycle': 'monthly',
                'verify_payment': True,
                'transaction_reference': 'UTR999888',
            },
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.data['status'], 'active')
        self.assertEqual(patch_res.data['plan_details']['code'], 'premium')

        # Auto-expiry detection
        sub.refresh_from_db()
        sub.expiry_date = timezone.now() - timedelta(days=1)
        sub.save(update_fields=['expiry_date'])
        refreshed = get_or_refresh_shop_subscription(shop)
        self.assertEqual(refreshed.status, 'expired')

        # Expired blocks new product creation while preserving existing data
        allowed, _ = check_product_limit(shop)
        self.assertFalse(allowed)

    def test_global_disable_and_reenable_preserves_records(self):
        self.client.force_authenticate(user=self.admin)
        # Disable subscriptions globally
        off = self.client.patch(
            '/api/platform-admin/platform-settings/',
            {'subscriptions_enabled': False},
            format='json',
        )
        self.assertEqual(off.status_code, 200)
        self.assertFalse(off.data['subscriptions_enabled'])

        pub = self.client.get('/api/platform-admin/subscriptions/public/')
        self.assertFalse(pub.data['subscriptions_enabled'])
        self.assertEqual(pub.data['plans'], [])

        # Registration skips plan selection & creates NO misleading Free subscription
        anon = APIClient()
        reg = anon.post(
            '/api/auth/register/',
            self._register_payload('9833333331', '9833333332', plan_id=self.premium_plan.id),
            format='multipart',
        )
        self.assertEqual(reg.status_code, 201)
        shop = Shop.objects.get(pk=reg.data['shop']['id'])
        self.assertFalse(ShopSubscription.objects.filter(shop=shop).exists())

        # Product limits are NOT enforced when globally disabled (unlimited access)
        for i in range(25):
            Product.objects.create(
                shop=shop, name=f'Item {i}', price=Decimal('10.00'), stock=5
            )
        allowed, _ = check_product_limit(shop)
        self.assertTrue(allowed)

        # Re-enable restores normal subscription limits
        on = self.client.patch(
            '/api/platform-admin/platform-settings/',
            {'subscriptions_enabled': True},
            format='json',
        )
        self.assertEqual(on.status_code, 200)
        self.assertTrue(on.data['subscriptions_enabled'])
        allowed_after, _ = check_product_limit(shop)
        self.assertFalse(allowed_after)

        # Non-superuser cannot toggle global settings
        owner = User.objects.get(pk=reg.data['user']['id'])
        owner_client = APIClient()
        owner_client.force_authenticate(user=owner)
        self.assertEqual(
            owner_client.patch(
                '/api/platform-admin/platform-settings/',
                {'subscriptions_enabled': False},
                format='json',
            ).status_code,
            403,
        )

    def test_all_individual_plans_disabled_grants_free_access_and_notice(self):
        # Disable every individual plan while global toggle remains ON
        SubscriptionPlan.objects.update(is_active=False)

        pub = self.client.get('/api/platform-admin/subscriptions/public/')
        self.assertEqual(pub.status_code, 200)
        self.assertTrue(pub.data['subscriptions_enabled'])
        self.assertFalse(pub.data['has_available_plans'])
        self.assertEqual(pub.data['plans'], [])

        # New shop registers with unlimited access and NO misleading Free payment record
        reg = self.client.post(
            '/api/auth/register/',
            self._register_payload('9844444441', '9844444442', plan_id=self.basic_plan.id),
            format='multipart',
        )
        self.assertEqual(reg.status_code, 201)
        shop = Shop.objects.get(pk=reg.data['shop']['id'])
        self.assertFalse(ShopSubscription.objects.filter(shop=shop).exists())

        # Product creation is completely unlimited when all plans are disabled
        for i in range(25):
            Product.objects.create(
                shop=shop, name=f'Unlim {i}', price=Decimal('10.00'), stock=5
            )
        allowed, _ = check_product_limit(shop)
        self.assertTrue(allowed)

        # Owner My Subscription shows Subscription Not Required + Full Access – Unlimited
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}")
        my_sub = self.client.get('/api/platform-admin/my-subscription/')
        self.assertEqual(my_sub.status_code, 200)
        self.assertFalse(my_sub.data['subscription_required'])
        self.assertEqual(my_sub.data['access_status'], 'Full Access – Unlimited')
        self.assertEqual(my_sub.data['notice_title'], 'Subscription Not Required')
        self.assertEqual(
            my_sub.data['notice_message'],
            'The subscription system is currently disabled by the administrator. '
            'Your shop has full access to all features without any subscription '
            'limits or payment requirements.',
        )
        self.assertIsNone(my_sub.data['usage']['max_products'])
        self.assertIsNone(my_sub.data['usage']['max_orders'])
        self.assertEqual(my_sub.data['available_plans'], [])
        self.assertEqual(my_sub.data['payments'], [])
        self.assertEqual(my_sub.data['history'], [])

        # Attempting plan change returns 400 when no plans are available
        change = self.client.post(
            '/api/platform-admin/my-subscription/change/',
            {'plan_id': self.basic_plan.id, 'billing_cycle': 'monthly'},
            format='json',
        )
        self.assertEqual(change.status_code, 400)

        # Re-enabling plans restores normal selection and limits
        SubscriptionPlan.objects.update(is_active=True)
        my_sub_after = self.client.get('/api/platform-admin/my-subscription/')
        self.assertEqual(my_sub_after.status_code, 200)
        self.assertTrue(my_sub_after.data['subscription_required'])
        self.assertEqual(len(my_sub_after.data['available_plans']), 3)
