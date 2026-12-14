class MyModal extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const [html, css] = await Promise.all([
        fetch("/components/modal/modal.html").then((r) => r.text()),
        fetch("/components/modal/modal.css").then((r) => r.text()),
      ]);

      this.innerHTML = html;

      if (!document.querySelector("#modal-styles")) {
        const style = document.createElement("style");
        style.id = "modal-styles";
        style.textContent = css;
        document.head.appendChild(style);
      }

      this.modal = this.querySelector(".modal");

      this.querySelector(".modal-title").textContent =
        this.getAttribute("title") || "Modal";

      this.dispatchEvent(new CustomEvent("modal-ready"));
    } catch (error) {
      this.initialized = false;
      console.error(error);
    }
  }

  open() {
    this.modal?.classList.add("active");
  }

  close() {
    this.modal?.classList.remove("active");
  }

  get isOpen() {
    return this.modal?.classList.contains("active") ?? false;
  }
}

customElements.define("my-modal", MyModal);
