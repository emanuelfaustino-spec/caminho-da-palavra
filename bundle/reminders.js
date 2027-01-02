(() => {
  'use strict';

  const TIMES = ["06:00", "13:00", "16:00", "18:00", "20:00", "21:00", "21:30"];
  const STORAGE_KEY = "cwp:daily-reminders:v1";
  const DEFAULT_STATE = { enabled: false, last: "", permissionPromptResolved: false };
  const messages = [
    "Comece o dia com a Palavra. Antes da correria, reserve um instante para Deus.",
    "Uma pausa para a Palavra. Seu encontro com Deus também cabe no meio do dia.",
    "Seu encontro com a Bíblia ainda espera por você. Um capítulo de cada vez.",
    "Respire, silencie o coração e retome sua caminhada com a Palavra.",
    "Antes de terminar o dia, encontre um momento para a leitura e a oração.",
    "Que a Palavra ilumine suas escolhas. Você ainda pode fazer sua leitura de hoje.",
    "Encerre o dia na presença de Deus. Um pequeno passo também é constância."
  ];

  const readState = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return { ...DEFAULT_STATE };
      const restored = { ...DEFAULT_STATE, ...saved };
      // Versões anteriores não guardavam se o convite inicial já havia sido resolvido.
      if (typeof saved.permissionPromptResolved !== "boolean") {
        restored.permissionPromptResolved = saved.enabled === true;
      }
      return restored;
    } catch {
      return { ...DEFAULT_STATE };
    }
  };

  let state = readState();
  let lastCheck = "";
  let promptOpen = false;

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { /* O site continua utilizável mesmo sem armazenamento disponível. */ }
  };

  const currentProfile = () => window.caminhoProfile?.getCurrent?.() || null;

  const permissionLabel = () => {
    if (!("Notification" in window)) return "Este navegador não oferece notificações.";
    if (Notification.permission === "denied") return "Notificações bloqueadas no navegador. Altere a permissão nas configurações do site.";
    if (Notification.permission !== "granted") return "Ative os lembretes para receber os convites diários neste aparelho.";
    if (!state.enabled) return "Ative os lembretes para receber os convites diários neste aparelho.";
    return "Lembretes ativados. Os horários são verificados enquanto o site permanece aberto.";
  };

  function updateUI() {
    const button = document.getElementById("reminderEnable");
    const status = document.getElementById("reminderStatus");
    if (!button || !status) return;
    const granted = "Notification" in window && Notification.permission === "granted";
    button.textContent = state.enabled && granted ? "Desativar lembretes" : "Ativar notificações";
    button.setAttribute("aria-pressed", String(Boolean(state.enabled && granted)));
    status.textContent = permissionLabel();
    const list = document.getElementById("reminderTimes");
    if (list) {
      list.replaceChildren(...TIMES.map(time => {
        const item = document.createElement("span");
        item.className = "reminder-time";
        item.textContent = time;
        return item;
      }));
    }
  }

  async function notify(title, body) {
    const options = {
      body,
      icon: "./assets/icon-192.png",
      badge: "./assets/icon-192.png",
      tag: "cwp-reading-reminder",
      renotify: false,
      data: { url: "./index.html" }
    };
    try {
      const registration = await navigator.serviceWorker?.ready;
      if (registration?.showNotification) await registration.showNotification(title, options);
      else new Notification(title, options);
    } catch {
      try { new Notification(title, options); } catch {}
    }
  }

  async function requestPermissionAndActivate() {
    if (!("Notification" in window)) {
      state.permissionPromptResolved = true;
      save();
      updateUI();
      return;
    }
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    state.permissionPromptResolved = true;
    if (permission === "granted") {
      state.enabled = true;
      state.last = "";
      save();
      updateUI();
      notify("Caminho da Palavra", "Lembretes ativados. Que a Palavra acompanhe seus passos ao longo do dia.");
    } else {
      state.enabled = false;
      save();
      updateUI();
    }
  }

  function closePermissionPrompt() {
    const overlay = document.getElementById("cwpReminderPrompt");
    if (overlay) overlay.remove();
    promptOpen = false;
    window.dispatchEvent(new CustomEvent('cwp:reminder-prompt-resolved'));
  }

  function showPermissionPrompt() {
    if (promptOpen || !currentProfile() || !("Notification" in window)) return;
    if (Notification.permission === "denied" || state.permissionPromptResolved) return;

    const overlay = document.createElement("div");
    overlay.id = "cwpReminderPrompt";
    overlay.className = "cwp-reminder-overlay";
    overlay.innerHTML =
      '<section class="cwp-reminder-dialog" role="dialog" aria-modal="true" aria-labelledby="cwpReminderTitle">' +
        '<div class="cwp-reminder-ornament" aria-hidden="true"><span>✦</span></div>' +
        '<p class="cwp-reminder-kicker">UM CONVITE PARA CAMINHAR COM DEUS</p>' +
        '<h2 id="cwpReminderTitle">Que a Palavra encontre espaço no seu dia.</h2>' +
        '<p class="cwp-reminder-description" id="cwpReminderDescription">Podemos lembrar você, com delicadeza, de reservar alguns minutos para a leitura e a oração.</p>' +
        '<div class="cwp-reminder-schedule" aria-label="Horários dos lembretes">' +
          '<span>06:00</span><span>13:00</span><span>16:00</span><span>18:00</span><span>20:00</span><span>21:00</span><span>21:30</span>' +
        '</div>' +
        '<button type="button" class="cwp-reminder-accept" id="cwpReminderAccept">Ativar meus lembretes <span aria-hidden="true">→</span></button>' +
        '<button type="button" class="cwp-reminder-later" id="cwpReminderLater">Agora não</button>' +
        '<p class="cwp-reminder-footnote">Você pode alterar essa escolha depois, na área de lembretes do site.</p>' +
      '</section>';
    document.body.appendChild(overlay);

    const profile = currentProfile();
    const firstName = profile?.name?.trim().split(/\s+/)[0];
    const description = overlay.querySelector("#cwpReminderDescription");
    if (Notification.permission === "granted") {
      description.textContent = firstName
        ? firstName + ", o Chrome já permite notificações neste aparelho. Quer reativar seus lembretes?"
        : "O Chrome já permite notificações neste aparelho. Quer reativar seus lembretes?";
    } else if (firstName) {
      description.textContent = firstName + ", podemos lembrar você, com delicadeza, de reservar alguns minutos para a leitura e a oração.";
    }

    overlay.querySelector("#cwpReminderAccept").addEventListener("click", async () => {
      const button = overlay.querySelector("#cwpReminderAccept");
      button.disabled = true;
      button.textContent = "Solicitando permissão…";
      try {
        await requestPermissionAndActivate();
      } finally {
        closePermissionPrompt();
      }
    });
    overlay.querySelector("#cwpReminderLater").addEventListener("click", () => {
      state.permissionPromptResolved = true;
      save();
      closePermissionPrompt();
    });
    promptOpen = true;
    window.setTimeout(() => overlay.querySelector("#cwpReminderAccept")?.focus(), 80);
  }

  async function enableFromCard() {
    if (!("Notification" in window)) {
      updateUI();
      return;
    }
    if (state.enabled && Notification.permission === "granted") {
      state.enabled = false;
      save();
      updateUI();
      return;
    }
    if (Notification.permission === "default") {
      await requestPermissionAndActivate();
      return;
    }
    if (Notification.permission === "granted") {
      state.enabled = true;
      state.permissionPromptResolved = true;
      state.last = "";
      save();
      updateUI();
      notify("Caminho da Palavra", "Os seus lembretes estão ativos novamente.");
      return;
    }
    updateUI();
  }

  function checkTime() {
    if (!state.enabled || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    if (!TIMES.includes(time)) return;
    const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const key = date + "@" + time;
    if (state.last === key || lastCheck === key) return;
    state.last = key;
    lastCheck = key;
    save();
    notify("Caminho da Palavra", messages[TIMES.indexOf(time)]);
  }

  function init() {
    const button = document.getElementById("reminderEnable");
    if (button) button.addEventListener("click", enableFromCard);
    updateUI();
    checkTime();
    window.setInterval(checkTime, 15000);
    document.addEventListener("visibilitychange", checkTime);
    // O perfil é carregado no <head>; a oferta só aparece depois que a pessoa informa o nome.
    window.setTimeout(showPermissionPrompt, 280);
    window.addEventListener("cwp:profile-ready", () => window.setTimeout(showPermissionPrompt, 120));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
