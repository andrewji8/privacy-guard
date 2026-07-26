const KEY = 'cjkFontGuardEnabled';
const notify = (on) =>
  window.dispatchEvent(new CustomEvent('__cjkFontGuardSet', { detail: on }));

chrome.storage.local.get(KEY).then(({ [KEY]: v }) => notify(v !== false));

chrome.storage.onChanged.addListener((changes) => {
  if (KEY in changes) notify(changes[KEY].newValue !== false);
});
