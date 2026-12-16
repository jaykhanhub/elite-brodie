(() => {
  const copy = document.querySelector('#copy');
  const label = copy.querySelector('span');
  const watch = document.querySelector('#watch');
  const video = document.querySelector('video');
  let reset;
  copy.hidden = location.protocol === 'file:';
  copy.addEventListener('click', async () => {
    const address = new URL('./', location.href).href;
    try {
      await navigator.clipboard.writeText(address);
      clearTimeout(reset);
      label.textContent = 'Copied';
      copy.classList.add('copied');
      reset = setTimeout(() => {
        label.textContent = 'Copy link';
        copy.classList.remove('copied');
      }, 2200);
    } catch {
      window.prompt('Copy this link', address);
    }
  });
  function showPoster() {
    watch.hidden = false;
    video.hidden = true;
  }
  video.addEventListener('ended', showPoster);
  video.addEventListener('error', showPoster);
  watch.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (!video.src) video.src = watch.href;
    watch.hidden = true;
    video.hidden = false;
    video.focus({preventScroll:true});
    video.play().catch(() => {
      if (video.error) {
        showPoster();
        location.assign(watch.href);
      }
    });
  });
})();
