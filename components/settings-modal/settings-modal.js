const SettingsModal = (() => {
  const element = document.querySelector(".settings-modal");

  function open() {
    const isUserValid = UsersManager.validateUser();
    if (!isUserValid) return;

    element.classList.toggle("hidden", false);
  }

  function close() {
    element.classList.toggle("hidden", true);
  }

  return { open, close };
})();
