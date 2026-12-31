(() => {
  const TIMES = ["12:50", "16:00", "18:00", "20:00", "21:00", "21:30"];
  const STORAGE_KEY = "cwp:daily-reminders:v1";
  const messages = [
    "Uma pausa para a Palavra. Reserve alguns minutos para Deus.",
    "Seu encontro com a Bíblia ainda espera por você. Um capítulo de cada vez.",
    "Respire, silencie o coração e retome sua caminhada com a Palavra.",
    "Antes de terminar o dia, encontre um momento para a leitura e a oração.",
    "Que a Palavra ilumine suas escolhas. Você ainda pode fazer sua leitura de hoje.",
    "Encerre o dia na presença de Deus. Um pequeno passo também é constância."
  ];
  const readState = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"enabled":false,"last":""}'); }
    catch { return { enabled: false, last: "" }; }
  };
  let state = readState();
  let lastCheck = "";
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const permissionLabel = () => {
    if (!("Notification" in window)) return "Este navegador não oferece notificações.";
    if (Notification.permission === "denied") return "Notificações bloqueadas no navegador. Altere a permissão nas configurações do site.";
    if (!state.enabled) return "Ative os lembretes e permita as notificações para receber os avisos.";
    return "Lembretes ativados neste aparelho enquanto o site estiver aberto.";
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
    if (list) list.innerHTML = TIMES.map(time => '<span class="reminder-time">' + time + '</span>').join("");
  }
  async function enable() {
    if (!("Notification" in window)) { updateUI(); return; }
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission === "granted") {
      state.enabled = !state.enabled;
      state.last = "";
      save();
      if (state.enabled) notify("Lembretes ativados", "Você receberá lembretes nos seis horários escolhidos enquanto o Caminho da Palavra estiver aberto.");
    } else {
      state.enabled = false;
      save();
    }
    updateUI();
  }
  async function notify(title, body) {
    const options = { body, icon: "./assets/icon-192.png", badge: "./assets/icon-192.png", tag: "cwp-reading-reminder", renotify: false, data: { url: "./index.html" } };
    try {
      const registration = await navigator.serviceWorker?.ready;
      if (registration?.showNotification) await registration.showNotification(title, options);
      else new Notification(title, options);
    } catch {
      try { new Notification(title, options); } catch {}
    }
  }
  function checkTime() {
    if (!state.enabled || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    if (!TIMES.includes(time)) return;
    const date = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
    const key = date + "@" + time;
    if (state.last === key || lastCheck === key) return;
    state.last = key;
    lastCheck = key;
    save();
    notify("Caminho da Palavra", messages[TIMES.indexOf(time)]);
  }
  function init() {
    const button = document.getElementById("reminderEnable");
    if (button) button.addEventListener("click", enable);
    updateUI();
    checkTime();
    setInterval(checkTime, 15000);
    document.addEventListener("visibilitychange", checkTime);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();