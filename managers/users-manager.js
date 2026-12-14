const UsersManager = () => {
  let currentAuthUser = null;
  let currentUser = null;

  function updateUI() {
    const userName = currentUser?.name || "Traveler";
    const avatarUrl = currentUser?.avatar || "";

    const avatarEls = document.querySelectorAll(".self-avatar");
    avatarEls?.forEach((el) => {
      el.name = userName;
      el.src = avatarUrl;
    });

    const usernameEls = document.querySelectorAll(".self-username");
    usernameEls?.forEach((el) => (el.textContent = userName));
  }

  async function handleCurrentUser(user) {
    currentAuthUser = user;
    console.log("currentAuthUser", currentAuthUser);

    if (currentAuthUser) await Firebase.syncCurrentUser();
    else currentUser = null;
  }

  function loadCurrentUser(onCurrentUserLoaded) {
    Firebase.loadUser(
      currentUser.id,
      (user) => {
        currentUser = user;
        onCurrentUserLoaded(user);
      },
      "currentUser"
    );
  }

  function validateUser() {
    if (!currentUser) {
      Toast.show("Please log in to continue.");
      return false;
    }

    return true;
  }

  async function logout() {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      await Firebase.logout();
      navigate();
    });
  }

  async function followUser(userId) {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      await Firebase.followUser(currentUser.id, userId);
    });
  }

  async function deleteAccount() {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    const confirmed = await ConfirmModal.confirmAction(
      `Delete account?`,
      "This action cannot be undone."
    );
    if (!confirmed) return;

    await withLoading(async () => {
      await Firebase.deleteUser(currentUser.id);
    });
  }

  function debug() {
    console.log("currentAuthUser", currentAuthUser);
    console.log("currentUser", currentUser);
  }

  debugActions.push(debug);

  return {
    get currentAuthUser() {
      return currentAuthUser;
    },

    set currentAuthUser(value) {
      currentAuthUser = value;
    },

    get currentUser() {
      return currentUser;
    },

    set currentUser(value) {
      currentUser = value;
    },

    updateUI,
    handleCurrentUser,
    loadCurrentUser,
    validateUser,
    logout,
    followUser,
  };
};
