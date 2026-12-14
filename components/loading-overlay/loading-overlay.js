const LoadingOverlay = (() => {
  const element = document.querySelector(".loading-overlay");

  toggle(isLoading);

  function toggle(force) {
    const shouldHide = force !== undefined ? !force : undefined;
    element.classList.toggle("hidden", shouldHide);
  }

  return { toggle };
})();
