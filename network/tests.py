from django.test import TestCase, Client
from django.urls import reverse
from .models import User, Post

class NetworkTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.user1 = User.objects.create_user(username="user1", email="u1@example.com", password="pass123")
        self.user2 = User.objects.create_user(username="user2", email="u2@example.com", password="pass123")
        self.post = Post.objects.create(user=self.user1, content="Hello World!")

    def test_login(self):
        response = self.client.post(reverse("login"), {"username": "user1", "password": "pass123"})
        self.assertEqual(response.status_code, 302)  

    def test_create_post(self):
        self.client.login(username="user1", password="pass123")
        response = self.client.post(reverse("create_post"), {"content": "Test Post"})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Post.objects.count(), 2)

    def test_like_post(self):
        self.client.login(username="user2", password="pass123")
        response = self.client.put(reverse("toggle_like", args=[self.post.id]), content_type="application/json")
        self.assertJSONEqual(response.content, {"liked": True, "likes": 1})
