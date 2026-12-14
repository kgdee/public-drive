const ItemEditorModal = (() => {
  const element = document.querySelector(".item-editor-modal");
  const titleEl = element.querySelector(".modal-title");
  const submitBtn = element.querySelector(".submit-btn");
  const nameInput = element.querySelector(".name-input input");

  let currentItem = null;

  async function open(itemId) {
    clear();
    if (itemId) {
      currentItem = await getItem(itemId);
      titleEl.textContent = `Edit folder`;
      submitBtn.innerHTML = `Edit`;
      fill();
    } else {
      titleEl.textContent = `Create folder`;
      submitBtn.innerHTML = `Create`;
    }
    element.classList.toggle("hidden", false);
  }

  function close() {
    clear();
    element.classList.toggle("hidden", true);
  }

  async function handleSubmit() {
    await withLoading(async () => {
      const data = { name: nameInput.value };
      await Firebase.setPost(data);
      close();
    });
  }

  function fill() {
    nameInput.value = currentItem.title;
  }

  function clear() {
    currentItem = null;
    nameInput.value = "";
  }

  return { open, close, handleSubmit };
})();
