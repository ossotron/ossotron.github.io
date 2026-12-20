'use strict';

const modes = document.querySelectorAll('[data-mode]');
const swatches = document.querySelector('#swatches');
const colors = document.querySelector('#colors');
const theme = document.querySelector('#theme');
const discord = document.querySelector('#discord');
const share = document.querySelector('#share');
const toast = document.querySelector('#toast');
const manual = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function updateControls() {
  for (const button of modes) {
    button.setAttribute('aria-pressed', button.dataset.mode === root.dataset.ui);
  }
  for (const button of swatches.children) {
    button.setAttribute('aria-pressed', button.dataset.color === root.dataset.palette);
  }
  const dark = root.dataset.theme === 'dark';
  theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  theme.setAttribute('aria-label', theme.title);
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).backgroundColor;
}

function setPicker(open) {
  swatches.hidden = !open;
  colors.setAttribute('aria-expanded', open);
}

colors.addEventListener('click', () => setPicker(swatches.hidden));
for (const button of swatches.children) {
  button.addEventListener('click', () => {
    root.dataset.palette = button.dataset.color;
    preference('palette', button.dataset.color);
    updateControls();
    setPicker(false);
    colors.focus({preventScroll:true});
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !swatches.hidden) {
    setPicker(false);
    colors.focus();
  }
});
for (const type of ['focusin','click']) {
  document.addEventListener(type, event => {
    if (!event.target.closest('.picker')) setPicker(false);
  });
}
for (const button of modes) {
  button.addEventListener('click', () => {
    const mode = button.dataset.mode;
    if (mode === root.dataset.ui) return;
    const change = () => {
      root.dataset.ui = mode;
      preference('ui', mode);
      updateControls();
    };
    if (!reduced.matches && document.startViewTransition) document.startViewTransition(change);
    else change();
  });
}
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  preference('theme', root.dataset.theme);
  updateControls();
});
systemDark.addEventListener('change', () => {
  if (!preference('theme')) {
    root.dataset.theme = systemDark.matches ? 'dark' : 'light';
    updateControls();
  }
});
updateControls();

let feedbackTimer;
async function copyText(button, text, message) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = manual.querySelector('input');
    field.value = text;
    manual.showModal();
    field.focus();
    field.select();
    return;
  }
  clearTimeout(feedbackTimer);
  const action = discord.querySelector('.action use');
  const link = share.querySelector('use');
  action.setAttribute('href', button === discord ? '#check' : '#copy');
  link.setAttribute('href', button === share ? '#check' : '#link');
  toast.textContent = message;
  toast.classList.add('visible');
  feedbackTimer = setTimeout(() => {
    toast.classList.remove('visible');
    action.setAttribute('href','#copy');
    link.setAttribute('href','#link');
  }, 2100);
}
const handle = discord.querySelector('.handle').textContent;
discord.title = 'Copy ' + handle;
discord.addEventListener('click', () => copyText(discord, handle, 'Copied ' + handle));
share.title = 'Copy profile link';
share.addEventListener('click', () => copyText(share, new URL('.', location.href).href, 'Profile link copied'));

for (const tile of document.querySelectorAll('.tile')) {
  tile.addEventListener('pointerdown', event => {
    if (root.dataset.ui === 'min' || reduced.matches || event.button !== 0) return;
    const box = tile.getBoundingClientRect();
    const radius = Math.hypot(box.width,box.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = 2 * radius + 'px';
    ripple.style.left = event.clientX - box.left - radius + 'px';
    ripple.style.top = event.clientY - box.top - radius + 'px';
    tile.append(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}
