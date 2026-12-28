/* Prime Auto Care wash-finish preview: lightweight, accessible and independent of WebGL. */
(() => {
  const panel = document.querySelector('[data-pac-wash-preview]');
  if (!panel) return;
  const title = panel.querySelector('#pac-wash-title');
  const description = panel.querySelector('#pac-wash-description');
  const details = panel.querySelector('#pac-wash-details');
  const note = panel.querySelector('#pac-wash-result-note');
  const book = panel.querySelector('#pac-wash-book');
  const visualLabel = panel.querySelector('#pac-wash-visual-label');
  const choices = {
    regular: {
      name: 'Professional Car Washing',
      description: 'A practical refresh for everyday dust and road grime, leaving the exterior looking clean and cared for.',
      details: ['Exterior wash and rinse', 'Everyday dirt and surface dust removed', 'A clean, fresh finish for regular upkeep'],
      note: 'Best for routine maintenance between deeper cleans.',
      service: 'Regular Wash',
      visual: 'PROFESSIONAL CAR WASHING'
    },
    foam: {
      name: 'Premium Foam Wash',
      description: 'A rich foam wash that covers the vehicle before rinsing, helping lift everyday grime from the exterior.',
      details: ['Rich foam coverage', 'Gentle wash and thorough rinse', 'A refreshed exterior finish'],
      note: 'A good choice when the vehicle needs more than a quick everyday wash.',
      service: 'Foam Wash',
      visual: 'PREMIUM FOAM WASH'
    },
    wax: {
      name: 'Wax & Shine Treatment',
      description: 'Add a gloss-focused finishing step for a richer-looking shine after the vehicle has been cleaned.',
      details: ['Vehicle cleaning followed by a finishing step', 'Gloss-focused appearance', 'A brighter, polished-looking finish'],
      note: 'Ask the team to confirm suitability and the current rate for your vehicle.',
      service: 'Wax & Shine',
      visual: 'WAX & SHINE TREATMENT'
    }
  };
  const buttons = Array.from(panel.querySelectorAll('[data-pac-finish]'));
  const select = key => {
    const item = choices[key] || choices.regular;
    panel.dataset.finish = key in choices ? key : 'regular';
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pacFinish === panel.dataset.finish)));
    if (title) title.textContent = item.name;
    if (description) description.textContent = item.description;
    if (details) {
      details.replaceChildren(...item.details.map(text => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }));
    }
    if (note) note.textContent = item.note;
    if (visualLabel) visualLabel.textContent = item.visual;
    if (book) {
      book.href = './booking/?service=' + encodeURIComponent(item.service);
      book.textContent = 'Book ' + item.name;
      book.setAttribute('aria-label', 'Book ' + item.name);
    }
  };
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.pacFinish)));
  select(panel.dataset.finish || 'regular');
})();