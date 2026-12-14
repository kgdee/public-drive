class MyAvatar extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/avatar/avatar.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.image = this.querySelector(".image");
    this.fallback = this.querySelector(".fallback");

    this.update();
  }

  update() {
    const size = this.getAttribute("size") || 40;

    this.fallback.textContent = this.name.at(0);

    if (this.src) {
      this.image.src = this.src;

      this.image.onload = () => {
        this.element.classList.add("has-image");
      };
    } else {
      this.element.classList.remove("has-image");
      this.image.removeAttribute("src");
    }

    this.element.style.width = `${size}px`;
    this.element.style.fontSize = `${size * 0.5}px`;
  }

  get name() {
    return this.getAttribute("name") || "";
  }

  set name(value) {
    this.setAttribute("name", value);
  }

  get src() {
    return this.getAttribute("src");
  }

  set src(value) {
    this.setAttribute("src", value);
  }

  static get observedAttributes() {
    return ["name", "src", "status", "size"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-avatar", MyAvatar);
