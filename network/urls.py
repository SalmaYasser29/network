from django.urls import path
from . import views
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("", views.index, name="index"),
    path('accounts/login/', views.login_view, name='login'),
    path("login", views.login_view, name="login"),
    path("logout", views.logout_view, name="logout"),
    path("register", views.register, name="register"),
    path("posts", views.new_post, name="new_post"),
    path("create_post", views.create_post, name="create_post"), 
    path("posts/<int:post_id>", views.edit_post, name="edit_post"),
    path("posts/<int:post_id>/like", views.toggle_like, name="toggle_like"),
    path("post/<int:post_id>/like/", views.like_post, name="like_post"),
    path('posts/<int:post_id>/', views.post_detail, name='post_detail'),
    path("posts/<int:post_id>/comment/", views.add_comment, name="add_comment"),
    path("profile/<str:username>", views.profile, name="profile"),
    path("profile/<str:username>/follow", views.toggle_follow, name="toggle_follow"),
    path("profile/<str:username>/followers", views.followers_list, name="followers_list"),
    path("profile/<str:username>/following", views.following_list, name="following_list"),
    path("following", views.following, name="following"),
    path("search", views.search_users, name="search_users"),
] 


if settings.DEBUG:  
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)