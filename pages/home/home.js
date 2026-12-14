const HomePage = (() => {
  const breadcrumbs = document.querySelector(".breadcrumbs");
  const itemsGrid = document.querySelector(".items-grid");

  async function init() {
    ItemsManager.loadItems(renderItems);

    await checkUrl();

    updateUI();
  }

  async function checkUrl() {
    const itemId = urlParams.get("item_id");
    if (!itemId) return;

    const item = await getItem(itemId);
    if (!item) return;

    const source = urlParams.get("source");
    if (currentUser && source === "share")
      await Firebase.countItemShare(item.id);

    await ItemModal.open(item.id);

    // Immediately reset address bar back to base URL without reloading
    window.history.replaceState({}, "", window.location.pathname);
  }

  function renderItems(items) {
    itemsGrid.innerHTML =
      items.map((item) => `<my-item-card item-id="${item.id}" />`).join("") ||
      `<div class="message">No items</div>`;
  }

  function updateUI() {
    UsersManager.updateUI();
    SettingsManager.updateUI();

    MenuModal.updateUI();

    renderBreadcrumbs();
  }

  async function renderBreadcrumbs() {
    const currentFolder = ItemsManager.currentFolder;
    const currentPath = currentFolder.path;

    const folders = [ROOT_FOLDER];

    for (const folderId of currentFolder.path) {
      const folder = await Firebase.getFolder(folderId);
      folders.push(folder);
    }

    breadcrumbs.innerHTML = folders
      .map(
        (folder) =>
          `<div class="item" onclick="openFolder(${folder.id})">${folder.name}</div>`
      )
      .join("");

    breadcrumbs.scrollLeft = breadcrumbs.scrollWidth;
  }

  return { init, updateUI };
})();

currentPage = HomePage;
