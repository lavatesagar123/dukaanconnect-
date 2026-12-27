import io
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.test import TestCase
from PIL import Image
from rest_framework.test import APIClient

from products.image_search import ImageSearchError, _validate_safe_https_url
from products.models import Product
from shops.models import Shop

User = get_user_model()


def make_test_png_bytes():
    buf = io.BytesIO()
    img = Image.new('RGB', (16, 16), color=(15, 107, 67))
    img.save(buf, format='PNG')
    return buf.getvalue()


class ProductImageSearchTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='shopowner',
            email='shopowner@example.com',
            password='TestPassword123!',
        )
        self.shop = Shop.objects.create(
            owner=self.user,
            name='Test Kirana',
            slug='test-kirana',
            whatsapp_number='919876543210',
            address='Main Road, Pune',
            is_published=True,
        )

    def test_image_search_requires_auth(self):
        res = self.client.get('/api/products/image-search/', {'q': 'rice'})
        self.assertEqual(res.status_code, 401)

    def test_image_search_validates_query_length(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.get('/api/products/image-search/', {'q': 'a'})
        self.assertEqual(res.status_code, 400)

    @patch('products.image_search._fetch_json')
    def test_image_search_returns_openverse_results(self, mock_fetch):
        mock_fetch.return_value = {
            'results': [
                {
                    'id': '123',
                    'title': 'Basmati Rice',
                    'thumbnail': 'https://upload.wikimedia.org/thumb.jpg',
                    'url': 'https://upload.wikimedia.org/rice.jpg',
                    'creator': 'Test Author',
                    'license': 'by-sa',
                    'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/',
                    'source': 'wikimedia',
                    'foreign_landing_url': 'https://commons.wikimedia.org/wiki/File:Rice.jpg',
                }
            ]
        }
        self.client.force_authenticate(user=self.user)
        res = self.client.get('/api/products/image-search/', {'q': 'basmati rice'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['provider'], 'openverse')
        self.assertEqual(len(res.data['results']), 1)
        self.assertEqual(res.data['results'][0]['license'], 'BY-SA')
        self.assertEqual(res.data['results'][0]['creator'], 'Test Author')

    def test_ssrf_blocks_http_and_localhost(self):
        with self.assertRaises(ImageSearchError):
            _validate_safe_https_url('http://example.com/image.png')
        with self.assertRaises(ImageSearchError):
            _validate_safe_https_url('https://localhost/image.png')

    @patch('products.serializers.download_verified_image')
    def test_create_product_with_remote_image_url(self, mock_download):
        mock_download.return_value = ContentFile(
            make_test_png_bytes(), name='online_test.png'
        )
        self.client.force_authenticate(user=self.user)
        res = self.client.post(
            '/api/products/',
            {
                'name': 'Online Rice',
                'price': '80.00',
                'stock': 10,
                'unit': 'kg',
                'is_active': True,
                'remote_image_url': 'https://images.pexels.com/photos/123/rice.png',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        product = Product.objects.get(pk=res.data['id'])
        self.assertTrue(bool(product.image))
        self.assertIn('online_test', product.image.name)
        product.image.delete(save=False)
