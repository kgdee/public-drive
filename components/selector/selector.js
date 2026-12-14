class MySelector extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/selector/selector.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.titleEl = this.querySelector(".title");
    this.itemsEl = this.querySelector(".items");

    this.update();
  }

  update() {
    this.name = this.getAttribute("name") || "Selector";
    this.items = this.getAttribute("items")?.split(" ") || [];

    this.updateUI();
  }

  updateUI() {
    this.titleEl.textContent = this.capitalize(this.name);

    this.itemsEl.innerHTML = this.items
      .map(
        (item) => `
        <div class="item${
          this.value === item ? " selected" : ""
        }" onclick="this.closest('my-selector').select('${item}')">
          <div class="radio"></div>
          ${this.capitalize(item)}
        </div>    
    `
      )
      .join("");
  }

  select(value) {
    this.value = value;

    this.updateUI();
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  get value() {
    return this.getAttribute("value") || this.items[0];
  }

  set value(value) {
    this.setAttribute("value", value);
  }

  static get observedAttributes() {
    return ["name", "items", "value"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-selector", MySelector);
