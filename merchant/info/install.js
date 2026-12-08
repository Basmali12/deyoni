'use strict';

const installButton = document.querySelector('#install');
const installHelp = document.querySelector('#install-help');
let installPrompt;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});

window.addEventListener('appinstalled', () => {
  installPrompt = undefined;
  installButton.hidden = true;
});

if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
  installButton.hidden = true;
}

installButton.addEventListener('click', async () => {
  if (!installPrompt) {
    installHelp.showModal();
    return;
  }
  const prompt = installPrompt;
  installPrompt = undefined;
  try {
    await prompt.prompt();
  } catch {
    installHelp.showModal();
  }
});

if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.register('../customer-sw.js').catch(() => {});
}
