class MyCommentsSection extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch(
      "/components/comments-section/comments-section.html"
    ).then((r) => r.text());
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.commentList = this.querySelector(".comment-list");
    this.textInput = this.querySelector(".comment-input textarea");

    this.update();
  }

  update() {
    this.postId = this.getAttribute("post-id");
    if (!this.postId) return;

    Firebase.loadComments(this.postId, (comments) =>
      this.renderComments(comments)
    );
  }

  renderComments(comments) {
    this.commentList.innerHTML =
      comments
        .map(
          (comment) => `
            <div class="item" data-id="${comment.id}">
              <my-avatar name="${comment.authorName}" src="${
            comment.avatar || ""
          }"></my-avatar>

              <div class="content">
                <div class="title">${escapeHTML(
                  comment.authorName
                )} <span>${formatTime(comment.timestamp)}</span></div>
                <p class="text">${escapeHTML(comment.text)}</p>
                <div class="actions">
                  <button class="like-btn" onclick="this.closest('my-comments-section').reactComment('${
                    comment.id
                  }', 'like')">
                    <i class="bi bi-hand-thumbs-up"></i>
                    <span>${comment.reactions?.like || 0}</span>
                  </button>
                  <button class="dislike-btn" onclick="this.closest('my-comments-section').reactComment('${
                    comment.id
                  }', 'dislike')">
                    <i class="bi bi-hand-thumbs-down"></i>
                    <span>${comment.reactions?.dislike || 0}</span>
                  </button>
                </div>
              </div>
            </div>
          `
        )
        .join("") || `<div class="message">No comments</div>`;
  }

  async commentPost() {
    const isUserValid = UsersManager.validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      const data = { text: this.textInput.value };
      await Firebase.commentPost(this.postId, data);
      this.textInput.value = "";
    });
  }

  async reactComment(commentId, reactType) {
    const isUserValid = UsersManager.validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      await Firebase.reactComment(commentId, reactType);
    });
  }

  static get observedAttributes() {
    return ["post-id"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-comments-section", MyCommentsSection);
