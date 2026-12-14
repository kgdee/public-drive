class MyItemCard extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/item-card/item-card.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.iconEl = this.querySelector(".icon");
    this.nameEl = this.querySelector(".name");

    this.update();
  }

  async update() {
    const itemId = this.getAttribute("item-id");
    if (!itemId) return;

    this.item = await ItemsManager.getItem(itemId);
    if (!this.item) return;

    this.element.classList.add(this.item.type);
    this.iconEl.src = this.getIcon();
    this.nameEl.textContent = this.item.name;
  }

  getIcon() {
    const fileType = this.item.fileType;

    if (fileType.startsWith("image/")) return this.item.file;
    if (fileType.startsWith("audio/")) return "/assets/images/file-audio.png";
    if (fileType.startsWith("video/")) return "/assets/images/file-video.png";
    if (fileType.startsWith("text/html"))
      return "/assets/images/file-internet.png";
    if (fileType.startsWith("text/")) return "/assets/images/file-text.png";
    if (isArchive(fileType)) return "/assets/images/file-zip.png";

    return `/assets/images/${file.type}.png`;
  }

  static get observedAttributes() {
    return ["item-id"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-item-card", MyItemCard);
