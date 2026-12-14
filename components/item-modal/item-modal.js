const ItemModal = (() => {
  const element = document.querySelector(".post-modal");
  const postCard = element.querySelector("my-post-card");
  const commentsSection = element.querySelector("my-comments-section");

  let currentPost = null;

  async function open(postId) {
    if (!currentPost) {
      if (isLoading) return;
      loading(true);
      Firebase.loadPost(postId, onPostLoaded);
    }

    element.classList.toggle("hidden", false);
  }

  async function onPostLoaded(post) {
    if (!post) return;
    currentPost = post;

    postCard.setAttribute("post-id", currentPost.id);
    commentsSection.setAttribute("post-id", currentPost.id);

    loading(false);
  }

  function close() {
    element.classList.toggle("hidden", true);
  }

  return { open, close };
})();
