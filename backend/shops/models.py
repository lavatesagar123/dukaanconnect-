from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Shop(models.Model):
    CATEGORY_CHOICES = [
        ('kirana_grocery', 'Kirana / Grocery'),
        ('home_food', 'Home Food'),
        ('fish_seller', 'Fish Seller'),
        ('vegetable_seller', 'Vegetable Seller'),
        ('bakery', 'Bakery'),
        ('dairy', 'Dairy'),
        ('meat_seller', 'Meat Seller'),
        ('general_store', 'General Store'),
        ('other', 'Other'),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='shops',
    )
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=170, unique=True)
    shop_category = models.CharField(
        max_length=40,
        choices=CATEGORY_CHOICES,
        default='other',
    )
    whatsapp_number = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True)
    address = models.TextField()
    city = models.CharField(max_length=100, blank=True)
    pin_code = models.CharField(max_length=6, blank=True)
    logo = models.ImageField(upload_to='shop_logos/', blank=True, null=True)
    upi_qr_code = models.ImageField(upload_to='shop_qr/', blank=True, null=True)
    upi_id = models.CharField(max_length=100, blank=True)
    delivery_available = models.BooleanField(default=False)
    pickup_available = models.BooleanField(default=True)
    delivery_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    free_delivery_threshold = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    APPROVAL_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('suspended', 'Suspended'),
    ]

    gst_number = models.CharField(max_length=15, blank=True)
    is_open = models.BooleanField(default=True)
    is_published = models.BooleanField(default=True)
    approval_status = models.CharField(
        max_length=20,
        choices=APPROVAL_STATUS_CHOICES,
        default='approved',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name) or 'shop'
            slug = base_slug
            counter = 2
            while Shop.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f'{base_slug}-{counter}'
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
