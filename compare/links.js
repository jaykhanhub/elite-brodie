(() => {
  if(document.getElementById('leagueHome'))return;
  const nav = document.querySelector('.compareNav');
  const card = document.getElementById('card');
  const container = card || document.getElementById('profile');
  const link = nav.cloneNode(true);
  link.className = 'comparePlayer';
  if (!card) document.querySelector('.sharePerson').before(link);

  function syncPlayer(){
    const number = card
      ? card.querySelector('.jersey')?.textContent.slice(1)
      : document.querySelector('#roster [aria-pressed="true"]')?.dataset.n;
    if (!number) return;
    const name = container.querySelector('#playerName, .nameBand h2').textContent;
    link.href = nav.href + '#' + nav.dataset.team + '-' + number;
    link.setAttribute('aria-label', 'Compare ' + name + ' with another player');
    if (card) card.querySelector('.cardTabs').append(link);
  }

  // Both reports replace the player's markup when a picker or shared link changes.
  new MutationObserver(syncPlayer).observe(container, {childList: true});
  syncPlayer();
})();
