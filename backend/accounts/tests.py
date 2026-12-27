from io import BytesIO
import secrets
import tempfile
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from orders.models import Order
from shops.models import Shop
from .models import OwnerProfile

User = get_user_model()
TEMP_MEDIA_ROOT = tempfile.mkdtemp()


def make_password():
    return f'Test!{secrets.token_urlsafe(12)}9a'


def make_png_file(name='logo.png', size=(64, 64)):
    buf = BytesIO()
    img = Image.new('RGB', size, color=(10, 158, 71))
    img.save(buf, format='PNG')
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type='image/png')


@override_settings(MEDIA_ROOT=TEMP_MEDIA_ROOT)
class AuthApiTests(APITestCase):
    def setUp(self):
        self.login_url = '/api/auth/login/'
        self.me_url = '/api/auth/me/'
        self.register_url = '/api/auth/register/'

        self.password = make_password()
        self.user = User.objects.create_user(
            username='owner_demo',
            email='owner@example.com',
            password=self.password,
            first_name='Ramesh',
            last_name='Patil',
        )
        self.profile = OwnerProfile.objects.create(
            user=self.user,
            mobile_number='919876543210',
        )
        self.shop = Shop.objects.create(
            owner=self.user,
            name='Patil Kirana',
            slug='patil-kirana',
            shop_category='kirana_grocery',
            whatsapp_number='919123456789',
            address='Main Market Road, Pune',
            city='Pune',
            pin_code='411001',
            is_open=True,
        )

    def _base_register_payload(self, **overrides):
        pw = make_password()
        payload = {
            'full_name': 'Suresh Kulkarni',
            'mobile_number': '9822001122',
            'email': '',
            'password': pw,
            'confirm_password': pw,
            'shop_name': 'Kulkarni Fresh Mart',
            'shop_category': 'kirana_grocery',
            'shop_mobile_number': '9822001133',
            'shop_address': 'Station Road, Nashik',
            'city': 'Nashik',
            'pin_code': '422001',
            'upi_id': '',
            'delivery_available': 'false',
            'pickup_available': 'true',
            'gst_number': '',
        }
        payload.update(overrides)
        return payload

    # --- Login & Me tests ---
    def test_login_with_username(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': 'owner_demo', 'password': self.password},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn('access', resp.data)
        self.assertIn('refresh', resp.data)
        self.assertEqual(resp.data['user']['username'], 'owner_demo')
        self.assertEqual(resp.data['shop']['name'], 'Patil Kirana')

    def test_login_with_email(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': 'OWNER@example.com', 'password': self.password},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn('access', resp.data)

    def test_login_with_shop_mobile(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': '+91 91234-56789', 'password': self.password},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn('access', resp.data)

    def test_login_with_personal_mobile(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': '9876543210', 'password': self.password},
            format='json',
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn('access', resp.data)

    def test_login_wrong_password_returns_401(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': 'owner_demo', 'password': make_password()},
            format='json',
        )
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(
            resp.data['detail'], 'Invalid email/mobile number or password.'
        )

    def test_login_missing_fields_returns_400(self):
        resp = self.client.post(
            self.login_url,
            {'identifier': '', 'password': ''},
            format='json',
        )
        self.assertEqual(resp.status_code, 400)

    def test_me_without_token_returns_401(self):
        resp = self.client.get(self.me_url)
        self.assertEqual(resp.status_code, 401)

    def test_me_with_token_returns_user_and_shop(self):
        login_resp = self.client.post(
            self.login_url,
            {'identifier': 'owner_demo', 'password': self.password},
            format='json',
        )
        access = login_resp.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        resp = self.client.get(self.me_url)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data['user']['username'], 'owner_demo')
        self.assertEqual(resp.data['shop']['slug'], 'patil-kirana')

    # --- Register tests ---
    def test_register_success_without_email_or_logo(self):
        payload = self._base_register_payload()
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 201)
        self.assertIn('access', resp.data)
        self.assertIn('refresh', resp.data)
        self.assertIsNone(resp.data['shop']['logo_url'])
        self.assertEqual(resp.data['user']['mobile_number'], '919822001122')
        self.assertEqual(resp.data['shop']['shop_mobile_number'], '919822001133')

    def test_register_success_with_email_and_png_logo(self):
        payload = self._base_register_payload(
            email='NEWOWNER@example.com',
            mobile_number='9822002211',
            shop_mobile_number='9822002212',
            shop_logo=make_png_file('shop.png'),
        )
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.data['user']['email'], 'newowner@example.com')
        self.assertIsNotNone(resp.data['shop']['logo_url'])

    def test_register_same_personal_and_shop_mobile_allowed(self):
        payload = self._base_register_payload(
            mobile_number='9822003344',
            shop_mobile_number='9822003344',
        )
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.data['user']['mobile_number'], '919822003344')
        self.assertEqual(resp.data['shop']['shop_mobile_number'], '919822003344')

    def test_register_duplicate_personal_mobile_returns_400(self):
        payload = self._base_register_payload(mobile_number='9876543210')
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('mobile_number', resp.data)

    def test_register_duplicate_shop_mobile_returns_400(self):
        payload = self._base_register_payload(shop_mobile_number='9123456789')
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('shop_mobile_number', resp.data)

    def test_register_duplicate_email_returns_400(self):
        payload = self._base_register_payload(email='OWNER@example.com')
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('email', resp.data)

    def test_register_password_mismatch_and_weak_password_return_400(self):
        mismatch = self._base_register_payload(confirm_password=make_password())
        resp1 = self.client.post(self.register_url, mismatch, format='multipart')
        self.assertEqual(resp1.status_code, 400)
        self.assertIn('confirm_password', resp1.data)

        weak = self._base_register_payload(
            mobile_number='9822004455',
            shop_mobile_number='9822004456',
            password='123',
            confirm_password='123',
        )
        resp2 = self.client.post(self.register_url, weak, format='multipart')
        self.assertEqual(resp2.status_code, 400)
        self.assertIn('password', resp2.data)

    def test_register_invalid_mobiles_pin_and_gst_return_400(self):
        payload = self._base_register_payload(
            mobile_number='12345',
            shop_mobile_number='5555555555',
            pin_code='012345',
            gst_number='INVALIDGST',
        )
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('mobile_number', resp.data)
        self.assertIn('shop_mobile_number', resp.data)
        self.assertIn('pin_code', resp.data)
        self.assertIn('gst_number', resp.data)

    def test_register_delivery_and_pickup_both_false_returns_400(self):
        payload = self._base_register_payload(
            delivery_available='false',
            pickup_available='false',
        )
        resp = self.client.post(self.register_url, payload, format='multipart')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('delivery_available', resp.data)

    def test_register_invalid_logo_and_oversized_logo_return_400(self):
        svg = SimpleUploadedFile(
            'bad.svg', b'<svg></svg>', content_type='image/svg+xml'
        )
        resp1 = self.client.post(
            self.register_url,
            self._base_register_payload(shop_logo=svg),
            format='multipart',
        )
        self.assertEqual(resp1.status_code, 400)
        self.assertIn('shop_logo', resp1.data)

        big = SimpleUploadedFile(
            'huge.png',
            b'0' * (2 * 1024 * 1024 + 10),
            content_type='image/png',
        )
        resp2 = self.client.post(
            self.register_url,
            self._base_register_payload(
                mobile_number='9822005566',
                shop_mobile_number='9822005567',
                shop_logo=big,
            ),
            format='multipart',
        )
        self.assertEqual(resp2.status_code, 400)
        self.assertIn('shop_logo', resp2.data)

    def test_register_same_shop_name_gets_unique_slugs(self):
        resp1 = self.client.post(
            self.register_url,
            self._base_register_payload(
                mobile_number='9822006611',
                shop_mobile_number='9822006612',
                shop_name='Patil Kirana',
            ),
            format='multipart',
        )
        self.assertEqual(resp1.status_code, 201)
        self.assertEqual(resp1.data['shop']['slug'], 'patil-kirana-2')

    def test_new_owner_can_login_with_personal_and_shop_mobile(self):
        pw = make_password()
        reg_resp = self.client.post(
            self.register_url,
            self._base_register_payload(
                mobile_number='9822007711',
                shop_mobile_number='9822007722',
                password=pw,
                confirm_password=pw,
            ),
            format='multipart',
        )
        self.assertEqual(reg_resp.status_code, 201)

        login1 = self.client.post(
            self.login_url,
            {'identifier': '9822007711', 'password': pw},
            format='json',
        )
        self.assertEqual(login1.status_code, 200)

        login2 = self.client.post(
            self.login_url,
            {'identifier': '+91 9822007722', 'password': pw},
            format='json',
        )
        self.assertEqual(login2.status_code, 200)

    def test_dashboard_summary_real_data_and_shop_isolation(self):
        other_user = User.objects.create_user(
            username='other_owner',
            email='other@example.com',
            password=make_password(),
        )
        other_shop = Shop.objects.create(
            owner=other_user,
            name='Other Shop',
            slug='other-shop',
            whatsapp_number='919000000099',
            address='Other Street',
            is_open=True,
        )

        # Own shop: 1 paid order, 1 pending verification UPI order, 1 cancelled order
        Order.objects.create(
            shop=self.shop,
            customer_name='Asha',
            total_amount=300,
            payment_method='upi',
            payment_status='paid',
            order_status='completed',
        )
        Order.objects.create(
            shop=self.shop,
            customer_name='Vikram',
            total_amount=200,
            payment_method='upi',
            payment_status='pending_verification',
            order_status='new',
        )
        Order.objects.create(
            shop=self.shop,
            customer_name='Cancelled Buyer',
            total_amount=999,
            payment_method='cash',
            payment_status='pending',
            order_status='cancelled',
        )
        # Other shop order must NOT appear in self.shop dashboard
        Order.objects.create(
            shop=other_shop,
            customer_name='Stranger',
            total_amount=5000,
            payment_method='cash',
            payment_status='paid',
            order_status='completed',
        )

        self.client.force_authenticate(user=self.user)
        resp = self.client.get('/api/auth/dashboard/')
        self.assertEqual(resp.status_code, 200)
        stats = resp.data['stats']
        self.assertEqual(stats['today_orders'], 2)
        self.assertEqual(stats['today_sales'], 300.0)
        self.assertEqual(stats['pending_payments'], 200.0)
        self.assertEqual(stats['pending_orders_count'], 1)
        self.assertEqual(stats['week_total_sales'], 300.0)
        self.assertEqual(len(resp.data['sales_overview']), 7)
        self.assertEqual(resp.data['sales_overview'][-1]['amount'], 300.0)
        self.assertEqual(len(resp.data['recent_orders']), 3)
        self.assertNotIn(
            'Stranger', [o['customer_name'] for o in resp.data['recent_orders']]
        )

    def test_common_login_returns_role_for_owner_and_superadmin(self):
        owner_login = self.client.post(
            self.login_url,
            {'identifier': 'owner_demo', 'password': self.password},
            format='json',
        )
        self.assertEqual(owner_login.status_code, 200)
        self.assertEqual(owner_login.data['user']['role'], 'SHOP_OWNER')
        self.assertFalse(owner_login.data['user']['is_superuser'])

        owner_token = owner_login.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {owner_token}')
        self.assertEqual(
            self.client.get('/api/platform-admin/dashboard/').status_code, 403
        )

        admin_pw = make_password()
        User.objects.create_superuser(
            username='admin_common',
            email='admin_common@example.com',
            password=admin_pw,
        )
        self.client.credentials()
        admin_login = self.client.post(
            self.login_url,
            {'identifier': 'admin_common@example.com', 'password': admin_pw},
            format='json',
        )
        self.assertEqual(admin_login.status_code, 200)
        self.assertEqual(admin_login.data['user']['role'], 'SUPER_ADMIN')
        self.assertTrue(admin_login.data['user']['is_superuser'])
