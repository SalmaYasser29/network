// ---------------- CSRF Helper ----------------
function getCookie(name) {
  let cookieValue = null;
  if (document.cookie && document.cookie !== "") {
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.startsWith(name + "=")) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
}
const csrftoken = getCookie("csrftoken");

// ---------------- Small Utils ----------------
function escapeHtml(unsafe) {
  return unsafe
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------------- Prepend Post Helper ----------------
function prependPostToDOM(post) {
  const container = document.querySelector("#posts-container");
  if (!container) return;

  const el = document.createElement("div");
  el.className = "card mb-3";
  el.setAttribute("data-post-id", post.id);

  el.innerHTML = `
    <div class="card-body">
      <h5><a href="/profile/${post.username}">${post.username}</a></h5>
      <p class="post-content" id="post-content-${post.id}">${escapeHtml(post.content)}</p>

      <div class="post-media">
        ${post.image_url ? `<img src="${post.image_url}" class="img-fluid mt-2" style="max-width:300px; max-height:300px;">` : ""}
        ${post.video_url ? `<video src="${post.video_url}" class="img-fluid mt-2" controls style="max-width:300px;"></video>` : ""}
      </div>

      <p><small class="text-muted">${post.timestamp}</small></p>
      <p>
        ❤️ <span id="likes-count-${post.id}">${post.likes}</span>
        <button class="btn btn-sm btn-outline-danger like-btn" data-post-id="${post.id}">
          ${post.liked ? "Unlike" : "Like"}
        </button>
        ${post.is_owner ? `<button class="btn btn-sm btn-outline-secondary edit-btn" data-post-id="${post.id}">Edit</button>` : ""}
        ${post.is_owner ? `<button class="btn btn-sm btn-outline-danger delete-btn" data-post-id="${post.id}">Delete</button>` : ""}
      </p>

      <div class="comments-container" id="comments-${post.id}">
        ${post.comments?.map(c => `
          <p><strong>${c.username}:</strong> ${escapeHtml(c.content)} <small>${c.timestamp}</small></p>
        `).join("") ?? ""}
      </div>

      ${post.is_authenticated ? `
      <div class="add-comment">
        <input type="text" class="form-control mb-2 comment-input"
               placeholder="Write a comment..." data-post-id="${post.id}">
        <button class="btn btn-sm btn-primary add-comment-btn" data-post-id="${post.id}">Comment</button>
      </div>` : ""}
    </div>
  `;

  container.prepend(el);
}

// ---------------- Event Delegation ----------------
document.addEventListener("click", (ev) => {
  const t = ev.target;

  if (t.matches(".like-btn")) toggleLike(t.dataset.postId, t);
  else if (t.matches(".edit-btn")) enterEditMode(t.dataset.postId);
  else if (t.matches(".save-edit-btn")) saveEdit(t.dataset.postId);
  else if (t.matches(".cancel-edit-btn")) cancelEdit(t.dataset.postId);
  else if (t.matches("#follow-btn")) toggleFollow(t.dataset.username, t);
  else if (t.matches(".delete-btn")) deletePost(t.dataset.postId, t);
  else if (t.matches(".add-comment-btn")) addComment(t.dataset.postId);
});

// ---------------- Add Comment ----------------
function addComment(postId) {
  const input = document.querySelector(`.comment-input[data-post-id="${postId}"]`);
  if (!input) return;

  const content = input.value.trim();
  if (!content) return;

  fetch(`/posts/${postId}/comment/`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "X-CSRFToken": csrftoken,
      "X-Requested-With": "XMLHttpRequest"
    },
    body: new URLSearchParams({ content }),
  })
    .then(r => r.json())
    .then(data => {
      if (data.comment) {
        const container = document.querySelector(`#comments-${postId}`);
        if (container) {
          const p = document.createElement("p");
          p.innerHTML = `<strong>${data.comment.user}:</strong> ${escapeHtml(data.comment.content)} 
                         <small class="text-muted">${data.comment.timestamp}</small>`;
          container.appendChild(p);
        }
        input.value = "";
      }
    })
    .catch(err => console.error("addComment error:", err));
}

// ---------------- Create Post ----------------
document.addEventListener("submit", (ev) => {
  const form = ev.target;
  if (!form || form.id !== "new-post-form") return;
  ev.preventDefault();

  const content = document.querySelector("#new-post-content").value.trim();
  const image = document.querySelector("#post-image").files[0];
  const video = document.querySelector("#post-video").files[0];

  const previewContainer = document.querySelector("#media-preview");
  if (previewContainer) previewContainer.innerHTML = "";

  const formData = new FormData();
  formData.append("content", content);
  if (image) formData.append("image", image);
  if (video) formData.append("video", video);

  fetch("/create_post", {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-CSRFToken": csrftoken },
    body: formData,
  })
    .then(r => r.json())
    .then(data => {
      if (data.post) prependPostToDOM(data.post);
      form.reset();
      if (previewContainer) previewContainer.innerHTML = "";
    })
    .catch(err => console.error("create_post error:", err));
});

// ---------------- Like/Unlike ----------------
function toggleLike(postId, buttonEl) {
  fetch(`/posts/${postId}/like`, {
    method: "PUT",
    credentials: "same-origin",
    headers: { "X-CSRFToken": csrftoken }
  })
    .then(r => r.json())
    .then(data => {
      const likes = data.likes_count ?? data.likes ?? 0;
      const liked = data.liked ?? false;

      const countEl = document.querySelector(`#likes-count-${postId}`);
      if (countEl) countEl.innerText = likes;

      if (buttonEl) buttonEl.innerText = liked ? "Unlike" : "Like";
    })
    .catch(err => console.error("toggleLike fetch error:", err));
}

// ---------------- Edit Flow ----------------
function enterEditMode(postId) {
  const postCard = document.querySelector(`[data-post-id="${postId}"]`);
  if (!postCard) return;

  const contentEl = postCard.querySelector(".post-content");
  if (!contentEl) return;

  postCard.dataset.originalContent = contentEl.innerText;

  contentEl.outerHTML = `
    <div class="edit-container">
      <textarea class="form-control edit-textarea" id="edit-area-${postId}">${postCard.dataset.originalContent}</textarea>
      <button class="btn btn-sm btn-success save-edit-btn" data-post-id="${postId}">Save</button>
      <button class="btn btn-sm btn-secondary cancel-edit-btn" data-post-id="${postId}">Cancel</button>
    </div>
  `;
}

function saveEdit(postId) {
  const postCard = document.querySelector(`[data-post-id="${postId}"]`);
  if (!postCard) return;

  const textarea = postCard.querySelector(`#edit-area-${postId}`);
  if (!textarea) return;

  const newContent = textarea.value.trim();
  if (!newContent) return;

  fetch(`/posts/${postId}`, {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": csrftoken
    },
    body: JSON.stringify({ content: newContent })
  })
    .then(r => r.json())
    .then(data => {
      const editContainer = postCard.querySelector(".edit-container");
      if (editContainer) {
        editContainer.outerHTML = `<p class="post-content">${escapeHtml(data.post?.content ?? newContent)}</p>`;
      }
      delete postCard.dataset.originalContent;
    })
    .catch(err => console.error("saveEdit error:", err));
}

function cancelEdit(postId) {
  const postCard = document.querySelector(`[data-post-id="${postId}"]`);
  if (!postCard) return;

  const original = postCard.dataset.originalContent ?? "";
  const editContainer = postCard.querySelector(".edit-container");

  if (editContainer) {
    editContainer.outerHTML = `<p class="post-content">${escapeHtml(original)}</p>`;
  }
  delete postCard.dataset.originalContent;
}

// ---------------- Follow/Unfollow ----------------
function toggleFollow(username, btn) {
  fetch(`/profile/${username}/follow`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-CSRFToken": csrftoken }
  })
    .then(r => r.json())
    .then(data => {
      if (btn) {
        btn.innerText = data.action === "followed" ? "Unfollow" : "Follow";
        btn.className = data.action === "followed" ? "btn btn-danger" : "btn btn-success";
      }

      const followersSpan = document.querySelector("#followers-count");
      if (followersSpan) followersSpan.innerText = data.followers_count;

      const followingSpan = document.querySelector("#following-count");
      if (followingSpan) followingSpan.innerText = data.following_count;
    })
    .catch(err => console.error("toggleFollow error:", err));
}

// ---------------- Delete Post ----------------
function deletePost(postId) {
  if (!confirm("Are you sure you want to delete this post?")) return;

  fetch(`/posts/${postId}/`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-CSRFToken": csrftoken }
  })
    .then(r => r.json())
    .then(data => {
      const postCard = document.querySelector(`[data-post-id="${postId}"]`);
      if (postCard) postCard.remove();
    })
    .catch(err => console.error("deletePost error:", err));
}

// ---------------- Media Upload Menu ----------------
document.addEventListener("DOMContentLoaded", () => {
  const uploadBtn = document.getElementById("upload-btn");
  const uploadMenu = document.getElementById("upload-menu");
  const choosePhoto = document.getElementById("choose-photo");
  const chooseVideo = document.getElementById("choose-video");
  const imageInput = document.getElementById("post-image");
  const videoInput = document.getElementById("post-video");
  const preview = document.getElementById("media-preview");

  function clearPreview() {
    if (preview) preview.innerHTML = "";
  }

  function closeMenu() {
    if (uploadMenu) {
      uploadMenu.classList.remove("show");
      uploadMenu.setAttribute("aria-hidden", "true");
    }
  }

  function openMenu() {
    if (uploadMenu) {
      uploadMenu.classList.add("show");
      uploadMenu.setAttribute("aria-hidden", "false");
    }
  }

  uploadBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (uploadMenu.classList.contains("show")) closeMenu();
    else openMenu();
  });

  document.addEventListener("click", (e) => {
    if (!uploadMenu) return;
    if (!uploadMenu.contains(e.target) && e.target !== uploadBtn) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  choosePhoto?.addEventListener("click", (e) => {
    e.preventDefault();
    closeMenu();
    imageInput?.click();
  });

  chooseVideo?.addEventListener("click", (e) => {
    e.preventDefault();
    closeMenu();
    videoInput?.click();
  });

  imageInput?.addEventListener("change", () => {
    clearPreview();
    const file = imageInput.files[0];
    if (!file) return;

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.style.width = "300px";
    img.style.height = "300px";
    img.style.objectFit = "cover";
    img.className = "img-fluid mb-2";
    preview.appendChild(img);

    if (videoInput) videoInput.value = "";
  });

  videoInput?.addEventListener("change", () => {
    clearPreview();
    const file = videoInput.files[0];
    if (!file) return;

    const video = document.createElement("video");
    video.controls = true;
    video.width = 300;
    video.height = 300;
    video.className = "mb-2";
    video.src = URL.createObjectURL(file);
    preview.appendChild(video);

    if (imageInput) imageInput.value = "";
  });
});

// ---------------- Dropdown Menu ----------------
document.addEventListener("DOMContentLoaded", () => {
  const dropdownToggle = document.querySelector(".dropdown-toggle");
  const dropdownMenu = document.querySelector(".dropdown-menu");

  if (dropdownToggle && dropdownMenu) {
    dropdownToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdownMenu.classList.toggle("show");
    });

    document.addEventListener("click", () => {
      dropdownMenu.classList.remove("show");
    });
  }
});

// ------------------ Search-------------------
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".follow-btn").forEach(button => {
        button.addEventListener("click", () => {
            const username = button.dataset.username;

            fetch(`/profile/${username}/follow`, {
                method: "PUT",
                headers: {
                    "X-CSRFToken": csrftoken,
                },
            })
            .then(res => res.json())
            .then(data => {
                button.innerText = data.action === "followed" ? "Unfollow" : "Follow";
                button.className = data.action === "followed" ? "btn btn-sm btn-danger follow-btn" : "btn btn-sm btn-success follow-btn";
            });
        });
    });
});
