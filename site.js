'use strict';

const modes = document.querySelectorAll('[data-mode]');
const swatches = document.querySelector('#swatches');
const discord = document.querySelector('#discord');
const toast = document.querySelector('#toast');
const manual = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const isMaterial = () => root.dataset.ui === 'mat';
const icon = name => '#' + (isMaterial() ? 'md-' : '') + name;
const get = id => document.getElementById(id);
let loadingMaterial = false;
let feedbackTimer;

// Minimal uses native buttons. Only load Material Web when Material is used.
function useMaterialWeb() {
  if (!isMaterial() || loadingMaterial) return;
  loadingMaterial = true;
  const bundle = document.createElement('script');
  bundle.src = 'material.js';
  bundle.onload = () => {
    for (const element of document.querySelectorAll('.tile, [data-mode], [data-color]')) {
      element.append(document.createElement('md-ripple'), document.createElement('md-focus-ring'));
    }
    updateControls();
  };
  document.head.append(bundle);
}

// Retain working native controls while the Material components load.
function control(id, tag) {
  const old = get(id);
  const desired = isMaterial() && customElements.get(tag) ? tag : 'button';
  if (old.localName === desired) return old;
  const replacement = document.createElement(desired);
  // Material Web delegates aria attributes to the button inside its shadow root.
  for (const attr of old.attributes) {
    const name = attr.name.replace(/^data-aria-/, 'aria-');
    replacement.setAttribute(name,attr.value);
  }
  replacement.append(...old.childNodes);
  if (id === 'share') replacement.querySelector('svg').slot = desired === 'button' ? '' : 'icon';
  const restoreFocus = document.activeElement === old;
  old.replaceWith(replacement);
  if (restoreFocus) replacement.focus({preventScroll:true});
  return replacement;
}

let disposeGlass;
let glassVersion = 0;
async function useGlass() {
  const version = ++glassVersion;
  disposeGlass?.();
  disposeGlass = null;
  if (root.dataset.ui !== 'glass') return;
  try {
    const {mountGlass} = await import('./glass.js');
    if (version === glassVersion) disposeGlass = mountGlass();
  } catch (error) {
    console.warn('Using frosted CSS controls',error);
  }
}

function updateControls() {
  useGlass();
  useMaterialWeb();
  const theme = control('theme','md-filled-tonal-icon-button');
  const share = control('share','md-filled-button');
  control('colors','md-filled-tonal-icon-button');
  for (const button of modes) {
    button.setAttribute('aria-pressed', button.dataset.mode === root.dataset.ui);
  }
  for (const button of swatches.children) {
    button.setAttribute('aria-pressed', button.dataset.color === root.dataset.palette);
  }
  for (const arrow of document.querySelectorAll('a .action use')) arrow.setAttribute('href',icon('arrow'));
  share.querySelector('use').setAttribute('href',icon('link'));
  discord.querySelector('.action use').setAttribute('href',icon('copy'));
  const dark = root.dataset.theme === 'dark';
  theme.querySelector('use').setAttribute('href',icon(dark ? 'sun' : 'moon'));
  theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  theme.setAttribute('aria-label',theme.title);
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

function setPicker(open) {
  swatches.hidden = !open;
  get('colors').setAttribute('aria-expanded',open);
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !swatches.hidden) {
    setPicker(false);
    get('colors').focus();
  }
});
document.addEventListener('focusin',event => {
  if (!event.target.closest('.picker')) setPicker(false);
});
document.addEventListener('click',event => {
  const target = event.target;
  if (!target.closest('.picker')) setPicker(false);
  const swatch = target.closest('[data-color]');
  if (target.closest('#colors')) {
    setPicker(swatches.hidden);
  } else if (swatch) {
    root.dataset.palette = swatch.dataset.color;
    preference('palette',swatch.dataset.color);
    updateControls();
    setPicker(false);
    get('colors').focus({preventScroll:true});
  } else if (target.closest('#theme')) {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    preference(themeKey(),root.dataset.theme);
    updateControls();
  } else if (target.closest('#share')) {
    copyText(get('share'),new URL('.',location.href).href,'Profile link copied');
  }
});
for (const button of modes) {
  button.addEventListener('click', () => {
    const mode = button.dataset.mode;
    if (mode === root.dataset.ui) return;
    const change = () => {
      root.dataset.ui = mode;
      applyTheme();
      preference('ui', mode);
      updateControls();
    };
    if (!reduced.matches && document.startViewTransition) document.startViewTransition(change);
    else change();
  });
}
systemDark.addEventListener('change', () => {
  if (root.dataset.ui !== 'glass' && !preference('theme')) {
    applyTheme();
    updateControls();
  }
});

async function copyText(button,text,message) {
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
  action.setAttribute('href',icon(button === discord ? 'check' : 'copy'));
  get('share').querySelector('use').setAttribute('href',icon(button === discord ? 'link' : 'check'));
  toast.textContent = message;
  toast.classList.add('visible');
  feedbackTimer = setTimeout(() => {
    toast.classList.remove('visible');
    action.setAttribute('href',icon('copy'));
    get('share').querySelector('use').setAttribute('href',icon('link'));
  }, 2200);
}
const handle = discord.querySelector('.handle').textContent;
discord.title = 'Copy ' + handle;
discord.addEventListener('click', () => copyText(discord,handle,'Copied ' + handle));
get('share').title = 'Copy profile link';
updateControls();
