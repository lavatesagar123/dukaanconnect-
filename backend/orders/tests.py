from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from orders.models import Order
from products.models import Product
from shops.models import Shop

User = get_user_model()


class PublicCartCheckoutTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner1 = User.objects.create_user(
            username='owner1',
            email='owner1@example.com',
            password='TestPassword123!',
        )
        self.owner2 = User.objects.create_user(
            username='owner2',
            email='owner2@example.com',
            password='TestPassword123!',
        )
        self.shop1 = Shop.objects.create(
            owner=self.owner1,
            name='Fresh Kirana',
            slug='fresh-kirana',
            whatsapp_number='919876543210',
            address='Main Road, Pune',
            upi_id='freshkirana@upi',
            delivery_available=True,
            pickup_available=True,
            is_published=True,
        )
        self.shop2 = Shop.objects.create(
            owner=self.owner2,
            name='Hidden Store',
            slug='hidden-store',
            whatsapp_number='919876543211',
            address='Station Road, Mumbai',
            delivery_available=False,
            pickup_available=True,
            is_published=False,
        )
        self.product1 = Product.objects.create(
            shop=self.shop1,
            name='Rice 1kg',
            price=Decimal('60.00'),
            stock=5,
            unit='kg',
            is_active=True,
        )
        self.inactive_product = Product.objects.create(
            shop=self.shop1,
            name='Old Sugar',
            price=Decimal('45.00'),
            stock=10,
            unit='kg',
            is_active=False,
        )
        self.other_shop_product = Product.objects.create(
            shop=self.shop2,
            name='Other Shop Oil',
            price=Decimal('150.00'),
            stock=10,
            unit='ltr',
            is_active=True,
        )
        self.token = 'test_cart_token_123456'

    def test_unpublished_shop_rejected(self):
        res = self.client.get(
            f'/api/orders/public/{self.shop2.slug}/cart/',
            {'cart_token': self.token},
        )
        self.assertEqual(res.status_code, 404)

    def test_add_update_remove_and_checkout_flow(self):
        # Add inactive product -> 404
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {
                'cart_token': self.token,
                'product_id': self.inactive_product.id,
                'quantity': 1,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 404)

        # Add product belonging to another shop -> 404
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {
                'cart_token': self.token,
                'product_id': self.other_shop_product.id,
                'quantity': 1,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 404)

        # Add valid product
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {
                'cart_token': self.token,
                'product_id': self.product1.id,
                'quantity': 2,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['item_count'], 2)
        self.assertEqual(Decimal(str(res.data['total_amount'])), Decimal('120.00'))
        item_id = res.data['items'][0]['id']

        # Exceed stock -> 400
        res = self.client.patch(
            f'/api/orders/public/{self.shop1.slug}/cart/items/{item_id}/',
            {'cart_token': self.token, 'quantity': 99},
            format='json',
        )
        self.assertEqual(res.status_code, 400)

        # Update quantity to 3
        res = self.client.patch(
            f'/api/orders/public/{self.shop1.slug}/cart/items/{item_id}/',
            {'cart_token': self.token, 'quantity': 3},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Decimal(str(res.data['subtotal_amount'])), Decimal('180.00'))

        # Delivery without address -> 400
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Amit',
                'customer_phone': '9876543210',
                'fulfillment_type': 'delivery',
                'customer_address': '',
                'payment_method': 'upi',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 400)

        # More than 10 digits -> 400
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Amit',
                'customer_phone': '919876543210',
                'fulfillment_type': 'pickup',
                'payment_method': 'cash',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 400)

        # Valid UPI checkout (must stay payment_status='pending_verification')
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Amit Sharma',
                'customer_phone': '9876543210',
                'fulfillment_type': 'delivery',
                'customer_address': 'Flat 101, Green Park, Pune',
                'payment_method': 'upi',
                'upi_reference': 'UTR123456789',
                'payment_status': 'paid',  # Must be ignored
                'notes': 'Call on arrival',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        order_data = res.data['order']
        self.assertEqual(order_data['payment_status'], 'pending_verification')
        self.assertEqual(order_data['upi_reference'], 'UTR123456789')
        self.assertEqual(order_data['order_status'], 'new')
        self.assertEqual(order_data['fulfillment_type'], 'delivery')
        self.assertEqual(Decimal(str(order_data['total_amount'])), Decimal('180.00'))
        self.assertEqual(
            res.data['shop']['whatsapp_number'], self.shop1.whatsapp_number
        )

        # Stock decremented
        self.product1.refresh_from_db()
        self.assertEqual(self.product1.stock, 2)

        # Cart cleared
        cart_res = self.client.get(
            f'/api/orders/public/{self.shop1.slug}/cart/',
            {'cart_token': self.token},
        )
        self.assertEqual(cart_res.status_code, 200)
        self.assertEqual(cart_res.data['item_count'], 0)
        self.assertEqual(Order.objects.count(), 1)

    def test_cart_isolated_by_shop(self):
        shop3 = Shop.objects.create(
            owner=self.owner2,
            name='Second Kirana',
            slug='second-kirana',
            whatsapp_number='919876543212',
            address='Market Road, Pune',
            is_published=True,
        )
        self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {
                'cart_token': self.token,
                'product_id': self.product1.id,
                'quantity': 1,
            },
            format='json',
        )
        res = self.client.get(
            f'/api/orders/public/{shop3.slug}/cart/',
            {'cart_token': self.token},
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['item_count'], 0)

    def test_delivery_charge_threshold_and_pickup_zero(self):
        self.shop1.delivery_charge = Decimal('40.00')
        self.shop1.free_delivery_threshold = Decimal('200.00')
        self.shop1.save()

        # 1. Home delivery below threshold (subtotal 120 < 200) -> charge 40, total 160
        # Even if client tries to tamper with delivery_charge/total_amount
        self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {'cart_token': self.token, 'product_id': self.product1.id, 'quantity': 2},
            format='json',
        )
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Rahul',
                'customer_phone': '9876543210',
                'fulfillment_type': 'delivery',
                'customer_address': '12 MG Road, Pune',
                'payment_method': 'cash',
                'delivery_charge': '0.00',
                'total_amount': '1.00',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Decimal(str(res.data['order']['subtotal_amount'])), Decimal('120.00'))
        self.assertEqual(Decimal(str(res.data['order']['delivery_charge'])), Decimal('40.00'))
        self.assertEqual(Decimal(str(res.data['order']['total_amount'])), Decimal('160.00'))

        # 2. Store pickup -> always 0 delivery charge
        self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {'cart_token': self.token, 'product_id': self.product1.id, 'quantity': 1},
            format='json',
        )
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Rahul',
                'customer_phone': '9876543210',
                'fulfillment_type': 'pickup',
                'payment_method': 'cash',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Decimal(str(res.data['order']['delivery_charge'])), Decimal('0.00'))
        self.assertEqual(Decimal(str(res.data['order']['total_amount'])), Decimal('60.00'))

        # 3. Home delivery at/above threshold (subtotal 240 >= 200) -> free delivery
        self.product1.stock = 10
        self.product1.save()
        self.client.post(
            f'/api/orders/public/{self.shop1.slug}/cart/items/',
            {'cart_token': self.token, 'product_id': self.product1.id, 'quantity': 4},
            format='json',
        )
        res = self.client.post(
            f'/api/orders/public/{self.shop1.slug}/checkout/',
            {
                'cart_token': self.token,
                'customer_name': 'Sneha',
                'customer_phone': '9876543210',
                'fulfillment_type': 'delivery',
                'customer_address': '45 FC Road, Pune',
                'payment_method': 'upi',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Decimal(str(res.data['order']['subtotal_amount'])), Decimal('240.00'))
        self.assertEqual(Decimal(str(res.data['order']['delivery_charge'])), Decimal('0.00'))
        self.assertEqual(Decimal(str(res.data['order']['total_amount'])), Decimal('240.00'))

        # Verify owner payment summary & confirmation flow
        upi_order_id = res.data['order']['id']
        self.client.force_authenticate(user=self.owner1)
        summary = self.client.get('/api/orders/payments/')
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(Decimal(str(summary.data['total_collected'])), Decimal('0.00'))
        self.assertEqual(Decimal(str(summary.data['pending_payments'])), Decimal('460.00'))

        confirm = self.client.patch(
            f'/api/orders/{upi_order_id}/',
            {'payment_status': 'paid'},
            format='json',
        )
        self.assertEqual(confirm.status_code, 200)
        self.assertEqual(confirm.data['payment_status'], 'paid')

        summary_after = self.client.get('/api/orders/payments/')
        self.assertEqual(Decimal(str(summary_after.data['total_collected'])), Decimal('240.00'))
        self.assertEqual(Decimal(str(summary_after.data['pending_payments'])), Decimal('220.00'))
