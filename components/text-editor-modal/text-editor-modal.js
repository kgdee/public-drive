const TextEditorModal = (() => {
  const element = document.querySelector(".text-editor-modal");
  const titleEl = element.querySelector(".modal-title");
  const nameInput = element.querySelector(".name-input");
  const iconInput = element.querySelector(".icon-input input");
  const iconPreview = element.querySelector(".icon-input img");
  const contentInput = element.querySelector(".content-input");
  const submitBtn = element.querySelector(".submit-btn");
  const deleteBtn = element.querySelector(".delete-btn");

  let currentItem = null;

  iconInput.oninput = (event) => {
    const file = event.target.files[0];
    iconPreview.src = URL.createObjectURL(file);
  };

  submitBtn.onclick = handleSubmit;
  deleteBtn.onclick = handleDelete;

  function openCreate() {
    update();
    open();
  }

  function openUpdate(itemId) {
    const item = getItem(itemId);
    currentItem = { ...item, name: removeExtension(item.name) };
    update();
    open();
  }

  function update() {
    iconInput.value = "";
    iconPreview.src = currentItem?.icon || `/assets/images/file-text.png`;
    titleEl.textContent = currentItem
      ? `Edit ${currentItem.name}`
      : `Create new text`;
    nameInput.value = currentItem?.name || generateItemName(`New text`, ".txt");
    contentInput.value = currentItem?.content || "";

    submitBtn.innerHTML = currentItem ? `Update` : `Create`;
    deleteBtn.classList.toggle("hidden", !currentItem);
  }

  async function handleSubmit() {
    const file = createTextFile(nameInput.value, contentInput.value)

    const fileData = { id: itemData.id, file: file, parentId: currentPage.currentFolder.id, icon: icon }
    await Firebase.setFile(fileData)

    close();
  }

  function createTextFile(name, content) {
    return new File([content], `${name}.txt`, { type: "text/plain" });
  }

  async function handleDelete() {
    await deleteItem(currentItem.id);
    close();
  }

  function open() {
    element.classList.toggle("hidden", false);
  }

  function close() {
    element.classList.toggle("hidden", true);
    currentItem = null;
  }

  function listenText() {
    const text = contentInput.value.trim();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  }

  async function copyText() {
    await navigator.clipboard.writeText(contentInput.value);
    Toast.show("Text copied successfully!");
  }

  return { openCreate, openUpdate, close, listenText, copyText };
})();
