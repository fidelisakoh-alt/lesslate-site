'use strict';
// Everything works without this file. It only tidies the small-screen menu,
// adds the copy button on Support and marks the current section in page guides.
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
if (header && toggle && nav) {
  toggle.hidden = false;
  header.classList.add('nav-ready');
  const setOpen = open => {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', () => setOpen(false));
}

const address = document.querySelector('#support-email-address');
const copyButton = document.querySelector('#copy-support-email');
const copyStatus = document.querySelector('#support-copy-status');
if (address && copyButton && copyStatus) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      copyStatus.textContent = 'Email address copied.';
      copyButton.textContent = 'Copied';
    } catch {
      copyStatus.textContent = 'Could not copy automatically. Select the address shown above to copy it.';
    }
  });
}

const guideLinks = [...document.querySelectorAll('.document-layout aside a[href^="#"]')];
if (guideLinks.length && 'IntersectionObserver' in window) {
  const byId = new Map(guideLinks.map(link => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver(entries => {
    const current = entries.find(entry => entry.isIntersecting);
    if (!current) return;
    guideLinks.forEach(link => link.removeAttribute('aria-current'));
    byId.get(current.target.id)?.setAttribute('aria-current', 'location');
  }, { rootMargin: '-18% 0px -72% 0px' });
  document.querySelectorAll('.document-body section[id]').forEach(section => observer.observe(section));
}
