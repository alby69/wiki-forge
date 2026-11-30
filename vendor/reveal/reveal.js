(function () {
  function renderMarkdown(text) {
    const lines = text.replace(/\r/g, '').split('\n');
    const html = [];
    let listOpen = false;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line === '---') {
        if (listOpen) { html.push('</ul>'); listOpen = false; }
        html.push('<section class="slide"></section>');
        continue;
      }
      if (/^### /.test(line)) { if (listOpen) { html.push('</ul>'); listOpen = false; } html.push('<h3>' + line.slice(4) + '</h3>'); continue; }
      if (/^## /.test(line)) { if (listOpen) { html.push('</ul>'); listOpen = false; } html.push('<h2>' + line.slice(3) + '</h2>'); continue; }
      if (/^# /.test(line)) { if (listOpen) { html.push('</ul>'); listOpen = false; } html.push('<h1>' + line.slice(2) + '</h1>'); continue; }
      if (/^- /.test(line)) { if (!listOpen) { html.push('<ul>'); listOpen = true; } html.push('<li>' + line.slice(2) + '</li>'); continue; }
      if (listOpen) { html.push('</ul>'); listOpen = false; }
      html.push('<p>' + line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') + '</p>');
    }
    if (listOpen) html.push('</ul>');
    return html.join('');
  }

  function init() {
    const root = document.querySelector('.reveal');
    const container = root && root.querySelector('.slides');
    if (!root || !container) return;
    const source = container.querySelector('textarea[data-template]');
    if (source) container.innerHTML = renderMarkdown(source.value);
    const slides = Array.from(container.querySelectorAll('section'));
    if (!slides.length) return;
    let index = 0;
    const nav = document.createElement('div');
    nav.className = 'nav';
    root.appendChild(nav);
    function show() {
      slides.forEach((slide, i) => slide.classList.toggle('visible', i === index));
      nav.textContent = (index + 1) + ' / ' + slides.length + '  ← →';
    }
    document.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'PageDown') { index = Math.min(slides.length - 1, index + 1); show(); }
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') { index = Math.max(0, index - 1); show(); }
    });
    show();
  }

  window.Reveal = { initialize: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
