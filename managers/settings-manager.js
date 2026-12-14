const SettingsManager = (() => {
  let currentSettings = load("currentSettings", {
    privateAccount: false,
    notifications: true,
    dataSaver: false,
    darkTheme: false,
  });

  function updateUI() {
    const settingEls = document.querySelectorAll(`[data-setting-id]`);
    settingEls.forEach((el) => {
      const settingId = el.dataset.settingId;
      const setting = currentSettings[settingId];

      if (typeof setting === "boolean") {
        const checkbox = el.querySelector("input");
        if (checkbox) checkbox.checked = setting;
      } else {
        const select = el.querySelector("select");
        if (select) select.value = setting;
      }

      const descEl = el.querySelector(".desc");
      if (descEl) descEl.textContent = setting ? "Enabled" : "Disabled";
    });

    applyTheme();
  }

  function applyTheme() {
    document.body.classList.toggle("dark-theme", currentSettings.darkTheme);
  }

  function setSetting(id, value) {
    currentSettings[id] = value;
    save("currentSettings", currentSettings);
    updateUI();
  }

  function toggleSetting(id, force) {
    currentSettings[id] = force !== undefined ? force : !currentSettings[id];
    save("currentSettings", currentSettings);
    updateUI();
  }

  return {
    get currentSettings() {
      return currentSettings;
    },

    set currentSettings(value) {
      currentSettings = value;
    },

    updateUI,
    setSetting,
    toggleSetting,
  };
})();
