const ProfilePage = (() => {
  const profileBanner = document.querySelector(".profile-banner");
  const profileCard = document.querySelector(".profile-card");
  const postsGrid = document.querySelector(".posts-grid");
  const msgOverlay = document.querySelector(".msg-overlay");

  let targetUser = null;
  let isOwner = false;

  async function init() {
    await checkUrl();
  }

  async function checkUrl() {
    const userId = urlParams.get("user_id");

    if (userId) {
      const user = await Firebase.getUser(userId);
      if (!user) {
        msgOverlay.classList.toggle("hidden", false);
        return;
      }

      Firebase.loadUser(user.id, onUserLoaded);
    } else {
      navigate("home");
    }
  }

  function onUserLoaded(user) {
    targetUser = user;
    isOwner = currentUser?.id === user.id;

    Firebase.loadPosts(targetUser.id, onPostsLoaded);
    window.updateUI();
    updateUI();
  }

  async function updateUserBanner(file) {
    const isUserValid = UsersManager.validateUser();
    if (!isUserValid) return;

    if (!file) return;

    await withLoading(async () => {
      const data = { ...currentUser, banner: file };
      await Firebase.setUser(data);
    });
  }

  function onPostsLoaded(posts) {
    currentPosts = posts;
    renderPosts();
  }

  function renderPosts(posts) {
    posts = posts || currentPosts;
    postsGrid.innerHTML =
      posts
        .map((post) => `<my-post-card post-id="${post.id}"></my-post-card>`)
        .join("") || `<div class="message">No characters</div>`;
  }

  async function updateUI() {
    if (targetUser) {
      const isUserFollowed =
        currentUser && targetUser
          ? await Firebase.isUserFollowed(currentUser.id, targetUser.id)
          : false;

      profileBanner.innerHTML = `
      <img src="${
        getFreshUrl(targetUser.banner) || "/assets/images/post-image.png"
      }" />
      <label class="banner-input circle-btn${isOwner ? "" : " hidden"}">
        <i class="bi bi-pencil"></i>
        <input type="file" accept="image/*" onchange="ProfilePage.updateUserBanner(this.files[0])" hidden />
      </label>
    `;

      profileCard.innerHTML = `
      <div class="details">
        <my-avatar name="${targetUser.name}" src="${
        targetUser.avatar || ""
      }" size="80"></my-avatar>

        <div class="info">
          <div class="name ${targetUser.role || ""}">${escapeHTML(
        targetUser.name
      )}</div>
          <div class="subtitle">${formatQuantity(
            targetUser?.followerCount || 0,
            "follower"
          )}</div>
          <p class="bio">${escapeHTML(targetUser?.bio) || "No bio"}</p>
        </div>
      </div>

      <div class="actions">
        <button class="button${isOwner ? " hidden" : ""}">Message</button>
        <button class="button follow-btn${
          isOwner ? " hidden" : ""
        }" onclick="UsersManager.followUser('${targetUser.id}')">
        ${isUserFollowed ? "Unfollow" : "Follow"}</button>
        <button class="button${!isOwner ? " hidden" : ""}">Add to story</button>
        <button class="button${
          !isOwner ? " hidden" : ""
        }" onclick="ProfileModal.open()">Edit profile</button>
        <button class="button${
          !isOwner ? " hidden" : ""
        }"><i class="bi bi-chevron-up"></i></button>
      </div>
    `;
    }
  }

  return { init, updateUI, updateUserBanner };
})();

currentPage = ProfilePage;
