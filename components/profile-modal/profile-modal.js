const ProfileModal = (() => {
  const element = document.querySelector(".profile-modal");
  const avatarInput = element.querySelector(".avatar-input input");
  const avatarPreview = element.querySelector(".avatar-preview img");
  const nameInput = element.querySelector(".name-input input");
  const bioInput = element.querySelector(".bio-input textarea");

  async function updateUser() {
    await withLoading(async () => {
      const data = {
        ...currentUser,
        name: nameInput.value,
        avatar: avatarInput.files[0],
        bio: bioInput.value,
      };

      await Firebase.setUser(data);

      close();
    });
  }

  async function open() {
    const isUserValid = UsersManager.validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      avatarPreview.src =
        currentUser?.avatar || "/assets/images/default-avatar.jpg";
      nameInput.value = currentUser.name || "";
      bioInput.value = currentUser?.bio || "";

      element.classList.toggle("hidden", false);
    });
  }

  function close() {
    clear();
    element.classList.toggle("hidden", true);
  }

  function clear() {
    avatarInput.value = "";
    nameInput.value = "";
    bioInput.value = "";
  }

  function generateName() {
    const names = USERNAMES.filter((name) => name !== nameInput.value);
    nameInput.value = getRandomItem(names);
  }

  async function updateAvatarPreview() {
    avatarPreview.src = URL.createObjectURL(avatarInput.files[0]);
  }

  return { updateUser, open, close, generateName, updateAvatarPreview };
})();
