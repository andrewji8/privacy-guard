const KEY = 'cjkFontGuardEnabled';
const toggle = document.getElementById('toggle');
const status = document.getElementById('status');

const render = (on) => {
  toggle.checked = on;
  document.body.classList.toggle('off', !on);
  status.textContent = on
    ? '已开启:canvas 宽度探测将得到"未安装"的一致结果'
    : '已关闭:页面可正常探测本机字体';
};

chrome.storage.local.get(KEY).then(({ [KEY]: v }) => render(v !== false));
toggle.addEventListener('change', () => chrome.storage.local.set({ [KEY]: toggle.checked }));
