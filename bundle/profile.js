/* Caminho da Palavra — perfis locais por nome, sem conta ou senha. */
(() => {
  'use strict';
  const APP_KEY = 'caminho-da-palavra-2027-v1';
  const PROFILE_LIST_KEY = 'cwp:profiles:v1';
  const ACTIVE_PROFILE_KEY = 'cwp:active-profile:v1';
  const LEGACY_IMPORT_KEY = 'cwp:legacy-imported:v1';
  const nativeGet = Storage.prototype.getItem;
  const nativeSet = Storage.prototype.setItem;
  const nativeRemove = Storage.prototype.removeItem;
  const rawGet = key => nativeGet.call(localStorage, key);
  const rawSet = (key, value) => nativeSet.call(localStorage, key, value);
  const rawRemove = key => nativeRemove.call(localStorage, key);
  const cleanName = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 48);
  const normalizeName = value => cleanName(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  const readProfiles = () => {
    try {
      const data = JSON.parse(rawGet(PROFILE_LIST_KEY) || '[]');
      return Array.isArray(data) ? data.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' && cleanName(item.name)) : [];
    } catch { return []; }
  };
  const writeProfiles = list => rawSet(PROFILE_LIST_KEY, JSON.stringify(list.slice(0, 30)));
  let profiles = readProfiles();
  let activeId = rawGet(ACTIVE_PROFILE_KEY);
  let activeProfile = profiles.find(item => item.id === activeId) || null;
  if (!activeProfile) { activeId = null; rawRemove(ACTIVE_PROFILE_KEY); }
  const profileStorageKey = id => APP_KEY + ':profile:' + encodeURIComponent(id);
  const mapKey = key => {
    if (!activeId) return key;
    if (key === APP_KEY) return profileStorageKey(activeId);
    if (key.startsWith(APP_KEY + ':')) return profileStorageKey(activeId) + key.slice(APP_KEY.length);
    return key;
  };

  Storage.prototype.getItem = function(key) { return nativeGet.call(this, mapKey(String(key))); };
  Storage.prototype.setItem = function(key, value) { return nativeSet.call(this, mapKey(String(key)), value); };
  Storage.prototype.removeItem = function(key) { return nativeRemove.call(this, mapKey(String(key))); };

  function migrateLegacyState(profile) {
    if (rawGet(LEGACY_IMPORT_KEY) === 'done' || profiles.length > 1) return;
    const legacy = rawGet(APP_KEY);
    const destination = profileStorageKey(profile.id);
    if (legacy && !rawGet(destination)) rawSet(destination, legacy);
    rawSet(LEGACY_IMPORT_KEY, 'done');
  }
  function saveAndOpen(profile) {
    activeId = profile.id;
    activeProfile = profile;
    profile.lastUsedAt = Date.now();
    profiles = [profile].concat(profiles.filter(item => item.id !== profile.id))
      .sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
    writeProfiles(profiles);
    rawSet(ACTIVE_PROFILE_KEY, profile.id);
    migrateLegacyState(profile);
    window.location.reload();
  }
  function makeId() {
    try { return crypto.randomUUID(); }
    catch { return 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  }
  function createDialog() {
    if (document.getElementById('cwpProfileOverlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'cwpProfileOverlay';
    overlay.className = 'cwp-profile-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="cwp-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="cwpProfileTitle">' +
      '<div class="cwp-profile-emblem" aria-hidden="true">✦</div>' +
      '<p class="cwp-profile-kicker">CAMINHO DA PALAVRA</p>' +
      '<h2 id="cwpProfileTitle">Quem está lendo?</h2>' +
      '<p class="cwp-profile-subtitle">Seu progresso fica salvo neste navegador.</p>' +
      '<div id="cwpProfileChoices" class="cwp-profile-choices"></div>' +
      '<form id="cwpProfileForm" class="cwp-profile-form"><label for="cwpProfileName">Seu nome</label>' +
      '<div class="cwp-profile-entry"><input id="cwpProfileName" name="name" maxlength="48" autocomplete="nickname" placeholder="Digite seu nome" required>' +
      '<button type="submit">Continuar</button></div>' +
      '<p class="cwp-profile-note">Sem senha: quem escolher o mesmo nome neste aparelho poderá abrir este perfil.</p></form>' +
      '<button type="button" id="cwpProfileCancel" class="cwp-profile-cancel" hidden>Voltar</button></section>';
    document.body.appendChild(overlay);
    const form = overlay.querySelector('#cwpProfileForm');
    const input = overlay.querySelector('#cwpProfileName');
    const choices = overlay.querySelector('#cwpProfileChoices');
    const cancel = overlay.querySelector('#cwpProfileCancel');
    function renderChoices() {
      choices.replaceChildren();
      profiles.forEach(profile => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cwp-profile-choice';
        button.textContent = profile.name;
        button.addEventListener('click', () => saveAndOpen(profile));
        choices.appendChild(button);
      });
    }
    function open() {
      renderChoices();
      overlay.hidden = false;
      cancel.hidden = !activeProfile;
      input.value = '';
      window.setTimeout(() => input.focus(), 30);
    }
    function close() { if (activeProfile) overlay.hidden = true; }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = cleanName(input.value);
      if (!name) { input.focus(); return; }
      const existing = profiles.find(item => normalizeName(item.name) === normalizeName(name));
      if (existing) { saveAndOpen(existing); return; }
      saveAndOpen({ id: makeId(), name, createdAt: Date.now(), lastUsedAt: Date.now() });
    });
    cancel.addEventListener('click', close);
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    });
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.id = 'cwpProfileChip';
    chip.className = 'cwp-profile-chip';
    chip.addEventListener('click', open);
    document.body.appendChild(chip);
    window.caminhoProfile = { open, getCurrent: () => activeProfile ? { id: activeProfile.id, name: activeProfile.name } : null };
    if (activeProfile) {
      chip.innerHTML = '<span aria-hidden="true">◉</span><span>' + escapeHtml(activeProfile.name) + '</span><span class="cwp-profile-change">Trocar</span>';
      chip.setAttribute('aria-label', 'Perfil atual: ' + activeProfile.name + '. Trocar perfil.');
    } else {
      chip.hidden = true;
      open();
    }
    window.dispatchEvent(new CustomEvent('cwp:profile-ready'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createDialog, { once: true });
  else createDialog();
})();