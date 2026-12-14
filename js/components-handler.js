const ComponentsHandler = (() => {
  async function loadTemplate(id) {
    const element = document.querySelector(`[data-component-id="${id}"]`);
    const htmlText = await fetchText(`/components/${id}/${id}.html`);
    const newElement = createElement(htmlText);
    element.replaceWith(newElement);
    return newElement;
  }

  function loadHeadEls(id) {
    const basePath = `/components/${id}/${id}`;

    return new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = `${basePath}.css`;

      const js = document.createElement("script");
      js.src = `${basePath}.js`;

      js.onload = () => resolve();
      js.onerror = () => reject(new Error(`Failed to load component: ${id}`));

      document.head.appendChild(css);
      document.head.appendChild(js);
    });
  }

  async function loadTemplates() {
    const els = document.querySelectorAll(`[data-component-id]`);
    const ids = Array.from(els).map((el) =>
      el.getAttribute("data-component-id")
    );

    for (const id of ids) {
      const el = await loadTemplate(id);

      el.setAttribute("data-component-id", id);
    }
  }

  async function loadResources() {
    const ids = document.body.getAttribute("data-components")?.split(" ") || [];

    for (const id of ids) {
      await loadHeadEls(id);

      const el = document.querySelector(`[data-component-id="${id}"]`);
      if (el) el.removeAttribute("data-component-id");
    }
  }

  return { loadTemplates, loadResources };
})();
