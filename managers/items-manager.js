const ItemsManager = (() => {
  let currentItems = [];

  let currentFolder = ROOT_FOLDER;
  let selectedItemId = null;

  async function loadItems(onItemsLoaded) {
    await Firebase.loadItems(null, (items) => {
      currentItems = items;
      onItemsLoaded(items);
    });
  }

  async function getItem(itemId) {
    const item =
      currentItems.filter((item) => item.id === itemId)[0] ||
      (await Firebase.getItem(itemId));
    return structuredClone(item);
  }

  function getItemName(baseName, extension = "") {
    let count = 1;
    let name;
    do {
      name = `${baseName}${count > 1 ? ` (${count})` : ""}`;
      count++;
    } while (currentItems.some((item) => item.name === `${name}${extension}`));
    return name;
  }

  async function openFolder(folderId) {
    deselectItems();
    loading(0);
    currentFolder = await getFolder(folderId);
    loading(50);
    listFiles(folderId, setItems);

    renderBreadcrumbs();

    loading(100);
    setTimeout(() => loading(null), 500);
  }

  async function uploadFile(file) {
    await withLoading(async () => {
      const fileData = { file: file, parentId: currentFolder.id };
      await Firebase.setFile(fileData);
    });
  }

  async function uploadFiles(files) {
    if (!files || files.length <= 0) return;

    files = Array.from(files);

    for (let i = 0; i < files.length; i++) {
      await uploadFile(files[i]);
    }
  }

  async function deleteSelectedItem() {
    if (!selectedItemId) return;

    await withLoading(async () => {
      const isDeleted = await deleteItem(selectedItemId);
      if (!isDeleted) return;
      selectedItemId = null;
    });
  }

  async function deleteItem(itemId) {
    const item = await getItem(itemId);
    if (!item) return false;

    const confirmed = await ConfirmModal.confirmAction(
      `Delete "${item.name}"?`,
      "This action cannot be undone."
    );
    if (!confirmed) return false;

    if (item.type === "file") {
      deleteFile(item.id);
    } else {
      deleteFolder(item.id);
    }

    return true;
  }

  async function downloadItem(itemId) {
    const item = await getItem(itemId);
    if (!item) return;
    if (item.type !== "file") return;

    download(item.url, item.name);
  }

  debugActions.push(() => {
    console.log("currentFolder", currentFolder);
    console.log("currentItems", currentItems);
  });

  return {
    get currentItems() {
      return currentItems;
    },

    set currentItems(value) {
      currentItems = value;
    },

    get currentFolder() {
      return currentFolder;
    },

    set currentFolder(value) {
      currentFolder = value;
    },

    get selectedItemId() {
      return selectedItemId;
    },

    set selectedItemId(value) {
      selectedItemId = value;
    },

    loadItems,
    getItem,
    getItemName,
    openFolder,
    uploadFiles,
    deleteSelectedItem,
    downloadItem,
  };
})();
