(() => {
  if(document.getElementById('leagueHome'))return;
  const menu = document.querySelector('.teams');
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('.clubList a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
})();
