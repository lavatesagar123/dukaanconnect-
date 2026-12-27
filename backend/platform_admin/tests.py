from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import OwnerProfile
from orders.models import Order
from platform_admin.management.commands.seed_super_admin import (
    ensure_super_admin_from_settings,
)
from platform_admin.models import AdminAuditLog
from shops.models import Shop

User = get_user_model()


class SuperAdminPanelTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_password = 'AdminPassword123!'
        self.owner_password = 'OwnerPassword123!'
        self.admin = User.objects.create_superuser(
            username='superadmin',
            email='admin@dukaan.test',
            password=self.admin_password,
        )
        self.owner = User.objects.create_user(
            username='shopowner1',
            email='owner1@dukaan.test',
            password=self.owner_password,
        )
        self.shop = Shop.objects.create(
            owner=self.owner,
            name='Alpha Kirana',
            slug='alpha-kirana',
            whatsapp_number='919876543210',
            address='Main Road, Pune',
            is_published=True,
            approval_status='approved',
        )
        Order.objects.create(
            shop=self.shop,
            customer_name='Riya',
            total_amount=500,
            payment_method='upi',
            payment_status='paid',
            order_status='completed',
        )

    def test_unauthenticated_blocked(self):
        res = self.client.get('/api/platform-admin/dashboard/')
        self.assertEqual(res.status_code, 401)

    def test_regular_owner_forbidden_on_login_and_endpoints(self):
        login_res = self.client.post(
            '/api/platform-admin/auth/login/',
            {'identifier': 'shopowner1', 'password': self.owner_password},
            format='json',
        )
        self.assertEqual(login_res.status_code, 403)

        self.client.force_authenticate(user=self.owner)
        for path in [
            '/api/platform-admin/dashboard/',
            '/api/platform-admin/shops/',
            '/api/platform-admin/owners/',
            '/api/platform-admin/categories/',
            '/api/platform-admin/subscriptions/',
            '/api/platform-admin/audit-logs/',
        ]:
            self.assertEqual(self.client.get(path).status_code, 403)

    def test_superadmin_login_dashboard_shop_suspend_and_audit(self):
        login_res = self.client.post(
            '/api/platform-admin/auth/login/',
            {'identifier': 'superadmin', 'password': self.admin_password},
            format='json',
        )
        self.assertEqual(login_res.status_code, 200)
        token = login_res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        dash = self.client.get('/api/platform-admin/dashboard/')
        self.assertEqual(dash.status_code, 200)
        self.assertEqual(dash.data['stats']['total_shops'], 1)
        self.assertEqual(dash.data['stats']['active_shops'], 1)
        self.assertEqual(dash.data['stats']['registered_owners'], 1)
        self.assertNotIn('total_orders', dash.data['stats'])
        self.assertNotIn('total_sales', dash.data['stats'])
        self.assertNotIn('pending_payments', dash.data['stats'])
        self.assertNotIn('recent_orders', dash.data)

        # Removed endpoints return 404
        self.assertEqual(self.client.get('/api/platform-admin/orders/').status_code, 404)
        self.assertEqual(self.client.get('/api/platform-admin/reports/').status_code, 404)

        shops_res = self.client.get('/api/platform-admin/shops/')
        self.assertEqual(shops_res.status_code, 200)
        for shop_row in shops_res.data:
            self.assertNotIn('order_count', shop_row)

        # Suspend shop -> public store returns 404
        suspend = self.client.patch(
            f'/api/platform-admin/shops/{self.shop.id}/',
            {'approval_status': 'suspended'},
            format='json',
        )
        self.assertEqual(suspend.status_code, 200)
        self.assertEqual(suspend.data['approval_status'], 'suspended')

        anon = APIClient()
        pub_res = anon.get(f'/api/shops/public/{self.shop.slug}/')
        self.assertEqual(pub_res.status_code, 404)

        # Create category and subscription plan
        cat_res = self.client.post(
            '/api/platform-admin/categories/',
            {'name': 'Organic Store'},
            format='json',
        )
        self.assertEqual(cat_res.status_code, 201)

        plan_res = self.client.post(
            '/api/platform-admin/subscriptions/',
            {'name': 'Starter', 'monthly_price': '199.00', 'max_products': 50},
            format='json',
        )
        self.assertEqual(plan_res.status_code, 201)

        # Audit logs recorded
        self.assertTrue(
            AdminAuditLog.objects.filter(action='update_shop_status').exists()
        )
        self.assertTrue(
            AdminAuditLog.objects.filter(action='create_category').exists()
        )
        self.assertTrue(
            AdminAuditLog.objects.filter(action='create_plan').exists()
        )

    @override_settings(
        SUPER_ADMIN_USERNAME='seedadmin',
        SUPER_ADMIN_EMAIL='seedadmin@example.com',
        SUPER_ADMIN_PASSWORD='InitialSeedPassword!1',
        SUPER_ADMIN_MOBILE='9999999998',
    )
    def test_seed_super_admin_idempotent_no_overwrite_and_login(self):
        user1, status1 = ensure_super_admin_from_settings()
        self.assertEqual(status1, 'created')
        self.assertTrue(user1.is_superuser)
        self.assertNotEqual(user1.password, 'InitialSeedPassword!1')
        self.assertTrue(user1.check_password('InitialSeedPassword!1'))
        self.assertTrue(
            OwnerProfile.objects.filter(
                user=user1, mobile_number='919999999998'
            ).exists()
        )

        # Second run with a different password must NOT duplicate or overwrite
        with override_settings(SUPER_ADMIN_PASSWORD='ChangedPassword!2'):
            user2, status2 = ensure_super_admin_from_settings()
        self.assertEqual(status2, 'already_exists')
        self.assertEqual(user1.pk, user2.pk)
        user2.refresh_from_db()
        self.assertTrue(user2.check_password('InitialSeedPassword!1'))
        self.assertFalse(user2.check_password('ChangedPassword!2'))

        # Login with email and mobile both succeed and return SUPER_ADMIN role
        res_email = self.client.post(
            '/api/platform-admin/auth/login/',
            {'identifier': 'seedadmin@example.com', 'password': 'InitialSeedPassword!1'},
            format='json',
        )
        self.assertEqual(res_email.status_code, 200)
        self.assertEqual(res_email.data['admin']['role'], 'SUPER_ADMIN')

        res_mobile = self.client.post(
            '/api/platform-admin/auth/login/',
            {'identifier': '9999999998', 'password': 'InitialSeedPassword!1'},
            format='json',
        )
        self.assertEqual(res_mobile.status_code, 200)
        self.assertEqual(res_mobile.data['admin']['role'], 'SUPER_ADMIN')
