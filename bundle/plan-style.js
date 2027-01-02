/* Caminho da Palavra — escolha inicial da modalidade de leitura por perfil. */
(() => {
  'use strict';

  const APP_KEY = 'caminho-da-palavra-2027-v1';
  const MODE_KEY = APP_KEY + ':selected-mode';
  const MODES = [
    {
      id: 'sequential',
      number: '01',
      title: 'Do início ao fim',
      detail: 'Leia livro por livro, na ordem da Bíblia, de Gênesis até Apocalipse.',
      note: 'Uma trilha contínua, seguindo a sequência canônica católica.'
    },
    {
      id: 'interleaved',
      number: '02',
      title: 'Plano de 365 dias',
      detail: 'Avance em três trilhas: Antigo Testamento, Sabedoria e Novo Testamento.',
      note: 'Leituras diferentes se encontram ao longo de cada dia.'
    },
    {
      id: 'dynamic',
      number: '03',
      title: 'Leitura dinâmica',
      detail: 'Cinco capítulos nos dias úteis, três no sábado e dois no domingo.',
      note: 'Percorre os 1.334 capítulos e sinaliza as releituras ao final.'
    }
  ];

  let opened = false;

  function currentProfile() {
    return window.caminhoProfile?.getCurrent?.() || null;
  }

  function hasExistingProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(APP_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return false;
      return (Array.isArray(saved.completedChapters) && saved.completedChapters.length > 0)
        || (Array.isArray(saved.completedDays) && saved.completedDays.length > 0)
        || (saved.journals && typeof saved.journals === 'object' && Object.keys(saved.journals).length > 0);
    } catch {
      return false;
    }
  }

  function closePrompt() {
    const overlay = document.getElementById('cwpPlanStylePrompt');
    if (overlay) overlay.remove();
    opened = false;
  }

  function chooseMode(mode) {
    if (!MODES.some(item => item.id === mode)) return;
    localStorage.setItem(MODE_KEY, mode);
    closePrompt();
    window.location.reload();
  }

  function showPrompt() {
    if (opened || !currentProfile()) return;
    const profileOverlay = document.getElementById('cwpProfileOverlay');
    if (document.getElementById('cwpReminderPrompt') || (profileOverlay && !profileOverlay.hidden)) return;

    const savedMode = localStorage.getItem(MODE_KEY);
    if (MODES.some(item => item.id === savedMode)) return;

    // A versão anterior já usava a leitura sequencial como padrão.
    // Quem possui progresso sem uma modalidade explícita deve continuar sem interrupção.
    if (hasExistingProgress()) {
      localStorage.setItem(MODE_KEY, 'sequential');
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'cwpPlanStylePrompt';
    overlay.className = 'cwp-plan-style-overlay';
    overlay.innerHTML =
      '<section class="cwp-plan-style-dialog" role="dialog" aria-modal="true" aria-labelledby="cwpPlanStyleTitle" aria-describedby="cwpPlanStyleDescription">' +
        '<div class="cwp-plan-style-emblem" aria-hidden="true">✦</div>' +
        '<p class="cwp-plan-style-kicker">SUA CAMINHADA · SEU RITMO</p>' +
        '<h2 id="cwpPlanStyleTitle">Como você prefere percorrer a Bíblia?</h2>' +
        '<p class="cwp-plan-style-description" id="cwpPlanStyleDescription">Escolha a modalidade que combina com seu ritmo. Você poderá mudar depois, na área Plano.</p>' +
        '<div class="cwp-plan-style-options">' +
          MODES.map(item =>
            '<button type="button" class="cwp-plan-style-option" data-plan-style="' + item.id + '">' +
              '<span class="cwp-plan-style-number">' + item.number + '</span>' +
              '<strong>' + item.title + '</strong>' +
              '<span class="cwp-plan-style-detail">' + item.detail + '</span>' +
              '<span class="cwp-plan-style-note">' + item.note + '</span>' +
              '<span class="cwp-plan-style-select">Escolher esta modalidade <span aria-hidden="true">→</span></span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<button type="button" class="cwp-plan-style-later" id="cwpPlanStyleLater">Escolher depois</button>' +
        '<p class="cwp-plan-style-footnote">Sua escolha fica salva somente neste perfil e neste navegador.</p>' +
      '</section>';
    document.body.appendChild(overlay);
    opened = true;

    overlay.querySelectorAll('[data-plan-style]').forEach(button => {
      button.addEventListener('click', () => chooseMode(button.dataset.planStyle));
    });
    overlay.querySelector('#cwpPlanStyleLater').addEventListener('click', closePrompt);
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePrompt();
      }
    });
    window.setTimeout(() => overlay.querySelector('[data-plan-style="sequential"]')?.focus(), 70);
  }

  function schedulePrompt(delay = 420) {
    window.setTimeout(showPrompt, delay);
  }

  function init() {
    schedulePrompt(650);
    window.addEventListener('cwp:profile-ready', () => schedulePrompt(450));
    window.addEventListener('cwp:reminder-prompt-resolved', () => schedulePrompt(120));
    window.addEventListener('pageshow', () => schedulePrompt(350));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
