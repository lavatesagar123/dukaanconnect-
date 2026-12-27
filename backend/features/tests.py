from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from features.models import FeatureRequest, FeatureStatusHistory, FeatureVote
from platform_admin.models import AdminAuditLog
from shops.models import Shop

User = get_user_model()


class FeatureRequestSystemTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            username='featadmin',
            email='featadmin@example.com',
            password='AdminPassword123!',
        )
        self.owner1 = User.objects.create_user(
            username='featowner1',
            email='featowner1@example.com',
            password='OwnerPassword123!',
        )
        self.owner2 = User.objects.create_user(
            username='featowner2',
            email='featowner2@example.com',
            password='OwnerPassword123!',
        )
        self.shop1 = Shop.objects.create(
            owner=self.owner1,
            name='Secret Shop Name',
            slug='secret-shop-name',
            whatsapp_number='919876543210',
            address='Main Road, Pune',
            is_published=True,
        )

    def test_full_feature_request_approval_privacy_and_voting_flow(self):
        # Owner 1 submits a request
        self.client.force_authenticate(user=self.owner1)
        create_res = self.client.post(
            '/api/features/',
            {
                'title': 'Bulk Price Update',
                'category': 'products',
                'description': 'Allow updating prices of multiple products at once.',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, 201)
        feat_id = create_res.data['id']
        self.assertEqual(create_res.data['status'], 'pending_review')
        self.assertFalse(create_res.data['is_public'])

        # Owner 1 cannot access admin endpoint -> 403
        self.assertEqual(self.client.get('/api/features/admin/').status_code, 403)

        # Owner 2 cannot see unapproved request on community board or in /mine/
        self.client.force_authenticate(user=self.owner2)
        self.assertEqual(len(self.client.get('/api/features/mine/').data), 0)
        self.assertEqual(len(self.client.get('/api/features/community/').data), 0)

        # Voting on unapproved request is blocked
        self.assertEqual(
            self.client.post(f'/api/features/{feat_id}/vote/').status_code, 400
        )

        # Super Admin approves & publishes to community board with response
        self.client.force_authenticate(user=self.admin)
        admin_list = self.client.get('/api/features/admin/')
        self.assertEqual(admin_list.status_code, 200)
        self.assertEqual(admin_list.data[0]['shop_name'], 'Secret Shop Name')

        patch_res = self.client.patch(
            f'/api/features/admin/{feat_id}/',
            {
                'status': 'planned',
                'is_public': True,
                'admin_response': 'Great idea! Planned for next release.',
            },
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.data['status'], 'planned')
        self.assertTrue(patch_res.data['is_public'])
        self.assertTrue(
            FeatureStatusHistory.objects.filter(
                feature_request_id=feat_id, new_status='planned'
            ).exists()
        )
        self.assertTrue(
            AdminAuditLog.objects.filter(action='update_feature_request').exists()
        )

        # Owner 2 sees it on community board WITHOUT private submitter details
        self.client.force_authenticate(user=self.owner2)
        comm = self.client.get('/api/features/community/?sort=popular')
        self.assertEqual(comm.status_code, 200)
        self.assertEqual(len(comm.data), 1)
        item = comm.data[0]
        self.assertNotIn('shop_name', item)
        self.assertNotIn('owner_name', item)
        self.assertNotIn('owner_email', item)

        # Upvote twice -> still only 1 vote in DB (no duplicates)
        v1 = self.client.post(f'/api/features/{feat_id}/vote/')
        v2 = self.client.post(f'/api/features/{feat_id}/vote/')
        self.assertEqual(v1.status_code, 200)
        self.assertEqual(v2.status_code, 200)
        self.assertEqual(v2.data['vote_count'], 1)
        self.assertTrue(v2.data['has_voted'])
        self.assertEqual(FeatureVote.objects.count(), 1)

        # Remove vote
        v_del = self.client.delete(f'/api/features/{feat_id}/vote/')
        self.assertEqual(v_del.status_code, 200)
        self.assertEqual(v_del.data['vote_count'], 0)
        self.assertFalse(v_del.data['has_voted'])
