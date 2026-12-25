/* opens and closes the menu window */
(function () {
  const menu = document.querySelector('.menu'), btn = menu.querySelector('.menu-btn'), win = menu.querySelector('.menu-win');
  const set = open => { win.hidden = !open; btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
  btn.addEventListener('click', () => set(win.hidden));
  win.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) set(false); });
  menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !win.hidden) { set(false); btn.focus(); } });
  /* a click inside the embedded room does not reach this page, but it does take the focus */
  addEventListener('blur', () => set(false));
})();
