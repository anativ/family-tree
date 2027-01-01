(() => {
  const online = document.getElementById('online'), address = online.dataset.address;
  if (address) {
    document.getElementById('address').textContent = address;
    online.querySelector('.ready').hidden = false;
    online.querySelector('.waiting').remove();
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    const label = button.textContent;
    let timer;
    button.onclick = async () => {
      const code = document.getElementById(button.dataset.copy);
      let text = 'הועתק';
      try { await navigator.clipboard.writeText(code.textContent); } catch {
        getSelection().selectAllChildren(code);   // בלי הרשאה להעתיק, מסמנים את הטקסט
        text = 'הטקסט מסומן';
      }
      button.textContent = document.getElementById('copied').textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => button.textContent = label, 2500);
    };
  }
})();
