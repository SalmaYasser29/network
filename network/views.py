import json
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.core.paginator import Paginator
from django.http import HttpResponseRedirect, JsonResponse
from django.shortcuts import get_object_or_404, render
from django.urls import reverse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt

from .models import Post, User, Comment
from PIL import Image
from io import BytesIO
from django.core.files.base import ContentFile

POSTS_PER_PAGE = 10


def login_view(request):
    if request.method == "POST":
        username = request.POST["username"]
        password = request.POST["password"]
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return HttpResponseRedirect(reverse("index"))
        else:
            return render(request, "network/login.html", {
                "message": "Invalid username or password."
            })
    return render(request, "network/login.html")


def logout_view(request):
    logout(request)
    return HttpResponseRedirect(reverse("index"))


def register(request):
    if request.method == "POST":
        username = request.POST["username"]
        email = request.POST["email"]

        password = request.POST["password"]
        confirmation = request.POST["confirmation"]
        if password != confirmation:
            return render(request, "network/register.html", {
                "message": "Passwords must match."
            })

        try:
            user = User.objects.create_user(username, email, password)
            user.save()
        except Exception:
            return render(request, "network/register.html", {
                "message": "Username already taken."
            })
        login(request, user)
        return HttpResponseRedirect(reverse("index"))
    return render(request, "network/register.html")


@login_required
def index(request):
    """All posts page (paginated)."""
    posts = Post.objects.all().order_by("-timestamp")
    paginator = Paginator(posts, POSTS_PER_PAGE)
    page_number = request.GET.get("page")
    page_obj = paginator.get_page(page_number)

    return render(request, "network/index.html", {
        "page_obj": page_obj
    })


@login_required
@require_http_methods(["POST"])
def new_post(request):
    """Create a new post via AJAX."""
    try:
        data = json.loads(request.body)
        content = data.get("content", "").strip()
    except Exception:
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not content:
        return JsonResponse({"error": "Post content cannot be empty."}, status=400)

    post = Post.objects.create(user=request.user, content=content)
    return JsonResponse({
        "message": "Post created.",
        "post": post.serialize(current_user=request.user)
    }, status=201)


@login_required
@require_http_methods(["PUT"])
def edit_post(request, post_id):
    """Edit a post (only by owner)."""
    post = get_object_or_404(Post, pk=post_id)

    if post.user != request.user:
        return JsonResponse({"error": "You are not allowed to edit this post."}, status=403)

    try:
        data = json.loads(request.body)
        content = data.get("content", "").strip()
    except Exception:
        return JsonResponse({"error": "Invalid JSON."}, status=400)

    if not content:
        return JsonResponse({"error": "Post content cannot be empty."}, status=400)

    post.content = content
    post.save()
    return JsonResponse({
        "message": "Post updated.",
        "content": post.content,     
        "post_id": post.id
    }, status=200)



@login_required
@require_http_methods(["PUT"])
def toggle_like(request, post_id):
    """Like or unlike a post."""
    post = get_object_or_404(Post, pk=post_id)

    if request.user in post.likes.all():
        post.likes.remove(request.user)
        liked = False
    else:
        post.likes.add(request.user)
        liked = True

    return JsonResponse({
        "likes": post.likes.count(),
        "liked": liked
    })

@login_required
def profile(request, username):
    """User profile page with posts & follow stats."""
    profile_user = get_object_or_404(User, username=username)

    posts = profile_user.posts.all().order_by("-timestamp")
    paginator = Paginator(posts, POSTS_PER_PAGE)
    page_number = request.GET.get("page")
    page_obj = paginator.get_page(page_number)

    followers_count = profile_user.followers.count()
    following_count = profile_user.following.count()

    is_following = False
    if request.user.is_authenticated:
        is_following = request.user.following.filter(pk=profile_user.pk).exists()

    return render(request, "network/profile.html", {
        "profile_user": profile_user,
        "page_obj": page_obj,
        "followers_count": followers_count,
        "following_count": following_count,
        "is_following": is_following
    })


@login_required
def toggle_follow(request, username):
    if request.method == "PUT" or request.method == "POST":  # accept both
        target_user = User.objects.get(username=username)
        current_user = request.user

        if current_user in target_user.followers.all():
            # Unfollow
            target_user.followers.remove(current_user)
            action = "unfollowed"
        else:
            # Follow
            target_user.followers.add(current_user)
            action = "followed"

        return JsonResponse({
            "action": action,
            "followers_count": target_user.followers.count(),
            "following_count": current_user.following.count()
        })
    return JsonResponse({"error": "PUT or POST request required."}, status=400)


@login_required
def following_feed(request):
    followed_users = request.user.following.all()
    posts = Post.objects.filter(user__in=followed_users).order_by("-timestamp")

    paginator = Paginator(posts, POSTS_PER_PAGE)
    page_number = request.GET.get("page")
    page_obj = paginator.get_page(page_number)

    return render(request, "network/following.html", {
        "page_obj": page_obj
    })

@login_required
def posts_api(request):
    """Return paginated posts in JSON (for AJAX pagination)."""
    page_number = request.GET.get("page")
    posts = Post.objects.all().order_by("-timestamp")
    paginator = Paginator(posts, POSTS_PER_PAGE)
    page_obj = paginator.get_page(page_number)

    posts_data = [p.serialize(
        current_user=request.user if request.user.is_authenticated else None
    ) for p in page_obj]

    return JsonResponse({
        "posts": posts_data,
        "page": page_obj.number,
        "num_pages": paginator.num_pages,
        "has_next": page_obj.has_next(),
        "has_previous": page_obj.has_previous(),
    })


@login_required
def following(request):
    followed_users = request.user.following.all()
    posts = Post.objects.filter(user__in=followed_users).order_by("-timestamp")

    paginator = Paginator(posts, 10)
    page_number = request.GET.get("page")
    page_obj = paginator.get_page(page_number)

    return render(request, "network/following.html", {
        "page_obj": page_obj
    })



@login_required
@require_http_methods(["POST"])
def create_post(request):
    content = request.POST.get("content", "").strip()
    image = request.FILES.get("image")
    video = request.FILES.get("video")

    if not content and not image and not video:
        return JsonResponse({"error": "Post cannot be empty."}, status=400)

    if image:
        img = Image.open(image)
        img = img.convert("RGB")  
        img = img.resize((300, 300))  
        buffer = BytesIO()
        img.save(buffer, format="JPEG")
        image = ContentFile(buffer.getvalue(), name=image.name)

    post = Post.objects.create(
        user=request.user,
        content=content,
        image=image,
        video=video
    )

    return JsonResponse({
        "message": "Post created.",
        "post": post.serialize(current_user=request.user)
    }, status=201)

@login_required
@require_http_methods(["PUT", "DELETE"])
def post_detail(request, post_id):
    """Edit or delete a post (owner only)."""
    post = get_object_or_404(Post, pk=post_id)

    if post.user != request.user:
        return JsonResponse({"error": "You cannot modify this post."}, status=403)

    if request.method == "PUT":
        try:
            data = json.loads(request.body)
            content = data.get("content", "").strip()
        except Exception:
            return JsonResponse({"error": "Invalid JSON."}, status=400)

        if not content:
            return JsonResponse({"error": "Post content cannot be empty."}, status=400)

        post.content = content
        post.save()
        return JsonResponse({"message": "Post updated.", "post": post.serialize(current_user=request.user)}, status=200)

    elif request.method == "DELETE":
        post.delete()
        return JsonResponse({"message": "Post deleted."}, status=200)

@login_required
def search_users(request):
    query = request.GET.get("q", "")
    results = []

    if query:
        results = User.objects.filter(username__icontains=query).exclude(id=request.user.id)

    return render(request, "network/search.html", {
        "query": query,
        "results": results
    })

@login_required
def followers_list(request, username):
    user_obj = get_object_or_404(User, username=username)
    followers = user_obj.followers.all()
    return render(request, "network/follow_list.html", {
        "title": f"{user_obj.username}'s Followers",
        "users": followers
    })

@login_required
def following_list(request, username):
    user_obj = get_object_or_404(User, username=username)
    following = user_obj.following.all()
    return render(request, "network/follow_list.html", {
        "title": f"{user_obj.username} is Following",
        "users": following
    })


@login_required
@require_http_methods(["PUT"])
def like_post(request, post_id):
    import json

    try:
        post = Post.objects.get(id=post_id)
    except Post.DoesNotExist:
        return JsonResponse({"error": "Post not found."}, status=404)

    try:
        data = json.loads(request.body.decode("utf-8"))
    except json.JSONDecodeError:
        data = {}

    user = request.user

    if user in post.likes.all():
        post.likes.remove(user)
        liked = False
    else:
        post.likes.add(user)
        liked = True

    return JsonResponse({
        "liked": liked,
        "likes_count": post.likes.count()
    })


@login_required
@require_http_methods(["POST"])
def add_comment(request, post_id):
    content = request.POST.get("content", "").strip()
    if not content:
        return JsonResponse({"error": "Comment cannot be empty."}, status=400)

    post = get_object_or_404(Post, id=post_id)
    comment = Comment.objects.create(user=request.user, post=post, content=content)

    return JsonResponse({
        "message": "Comment added.",
        "comment": {
            "id": comment.id,
            "user": comment.user.username,
            "content": comment.content,
            "timestamp": comment.timestamp.strftime("%Y-%m-%d %H:%M")
        }
    }, status=201)