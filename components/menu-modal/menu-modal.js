const MenuModal = (() => {
  const element = document.querySelector(".app > .menu-modal");

  updateUI();

  function updateUI() {
    const isHomePage = window.location.pathname.includes(
      "/pages/home/home.html"
    );

    element
      .querySelector(`[data-item-id="go-home"]`)
      .classList.toggle("hidden", isHomePage);

    element
      .querySelector(`[data-item-id="login"]`)
      .classList.toggle("hidden", UsersManager.currentUser);

    element
      .querySelector(`[data-item-id="darkTheme"]`)
      .classList.toggle("hidden", !UsersManager.currentUser);
  }

  function open() {
    element.classList.toggle("hidden", false);
  }

  function close() {
    element.classList.toggle("hidden", true);
  }

  return { open, close, updateUI };
})();
