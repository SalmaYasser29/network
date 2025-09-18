# CS50 Web Programming: Network Project

A **Threads-like social network** built with **Python (Django), JavaScript, HTML, and CSS**, allowing users to make posts, follow others, like posts, and explore additional social networking features.

## Features

This project fulfills the core requirements of the CS50 Network specification:

- **User Authentication**
  - Register, login, and logout.
- **Create New Post**
  - Logged-in users can create text-based posts via a text area and submit button.
- **All Posts**
  - Display all posts from all users in reverse chronological order.
  - Pagination: 10 posts per page with Previous/Next buttons.
- **Profile Page**
  - Displays a user’s posts in reverse chronological order.
  - Shows number of followers and following.
  - Follow/Unfollow functionality for other users.
- **Following Feed**
  - Displays posts only from users the current user follows.
- **Edit Post**
  - Users can edit their own posts asynchronously (without page reload) using JavaScript.
- **Like / Unlike Posts**
  - Users can toggle likes asynchronously, with dynamic like count updates.

---

## Additional Features (Beyond Requirements)

To enhance the social experience, the following features were added:

1. **User Search**
   - Search bar allows users to search for other users by username.
   - Results show a list of matching users with clickable profiles.

2. **Clickable Followers / Following**
   - On profile pages, clicking the followers or following count opens a list of users.
   - Allows users to view and navigate to any follower or followed user.

3. **Media Uploads**
   - Users can attach **images or videos** to their posts.
   - Supports preview before posting and displays media inline in posts.

4. **Comments**
   - Users can comment on any post.
   - Comments display below each post in chronological order.
   - Users can edit or delete their own comments.

5. **Delete Posts**
    - Users can delete their own posts.

---

## Installation

1. **Clone the repository**
    ```bash
    git clone https://github.com/YOUR_USERNAME/network.git
    cd network
2. **Create a virtual environment and activate**
    python3 -m venv venv
    source venv/bin/activate  # Windows: venv\Scripts\activate
3. **Install dependencies**
    pip install -r requirements.txt
4. **Run migrations**
    python manage.py makemigrations
    python manage.py migrate
5. **Create a superuser (optional)**
    python manage.py createsuperuser
6. **Run the development server**
    python manage.py runserver

    Visit http://127.0.0.1:8000 in your browser.

## Usage

    Navigate to All Posts to see posts from all users.

    Create a post using the New Post box at the top of the page.

    Click a username to view their profile.

    Follow or unfollow users using the Follow/Unfollow button.

    Like posts or unlike them dynamically.

    Edit your own posts by clicking Edit.

    Comment on any post.

    Upload images or videos when creating a new post.

    Search for users using the search bar.

    Click follower/following counts to see the list of users.


## Project Structure
project4/
│
├── media/
│   └── posts
│       ├──images
│       └──videos
│
├── project4/                
│   ├── settings.py
│   ├── urls.py
│   └── ...
│
├── network/            
│   ├── models.py           
│   ├── views.py           
│   ├── urls.py
│   ├── migrations/
│   ├── templates/
│   └── static/
│
├── manage.py
├── requirements.txt
└── README.md


## Video demo 
    <https://youtu.be/lCrY90R__DA>