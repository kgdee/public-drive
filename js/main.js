const urlParams = new URLSearchParams(window.location.search);
let isLoading = false;
let currentPage = null;
let isPageInitialized = false;
let debugActions = [];

document.addEventListener("DOMContentLoaded", async () => {
  SettingsManager.updateUI();

  loading(true);

  await ComponentsHandler.loadTemplates();
  await ComponentsHandler.loadResources();

  await Firebase.init(onAuthStateChanged);
  Supabase.init();
});

async function onAuthStateChanged(user) {
  UsersManager.handleCurrentUser(user);

  const isPassed = protectPage();
  if (!isPassed) return;

  if (currentPage) {
    if (!isPageInitialized) {
      await currentPage.init?.();
      isPageInitialized = true;
    }

    updateUI();
  }

  if (currentUser) UsersManager.loadCurrentUser(updateUI);

  loading(false);
}

function updateUI() {
  currentPage?.updateUI?.();
}

function navigate(name, urlParams = "") {
  if (!name) {
    window.location.href = "/";
    return;
  }
  const targetPath = `/pages/${name}/${name}.html`;
  window.location.href = `${targetPath}${urlParams ? `?${urlParams}` : ""}`;
}

function protectPage() {
  const currentPath = window.location.pathname;
  const publicPages = ["home", "chat", "profile"];
  const isPublicPage = publicPages.some((item) =>
    window.location.pathname.includes(`pages/${item}/${item}.html`)
  );

  // If the user is logged in, do nothing—let them stay anywhere.
  // If they are NOT logged in and NOT on a public page, redirect to login.
  if (!currentAuthUser && !isPublicPage) {
    goToAuthHub();
    return false;
  }
  return true;
}

function loading(state = true) {
  isLoading = state;

  if (typeof LoadingOverlay !== "undefined") LoadingOverlay.toggle(state);
}

async function withLoading(action) {
  if (isLoading) return;

  try {
    loading(true);

    return await action();
  } catch (error) {
    handleError(error);
  } finally {
    loading(false);
  }
}

function generateUserName(userId) {
  return `${getRandomItem(USERNAMES)}_${userId.slice(0, 4)}`;
}

function goToAuthHub() {
  window.location.href = `http://kgdee-auth-hub.netlify.app/pages/login/login.html?redirect=${encodeURIComponent(
    window.location.href
  )}`;
}

function goToProfilePage(userId) {
  userId = userId || currentUser?.id;

  if (userId) navigate("profile", `user_id=${userId}`);
  else goToAuthHub();
}

function debug() {
  debugActions.forEach((action) => action());
}

const keyActions = {
  Space: debug,
  KeyF: toggleFullscreen,
};

document.addEventListener("keydown", (event) => {
  const action = keyActions[event.code];
  const isFocus = document.activeElement.matches("input, textarea");

  if (action && !isFocus) {
    event.preventDefault();
    action();
  }
});
