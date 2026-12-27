(() => {
  'use strict';
  const collections = {
    'academic-portfolio': { label: 'Academic Portfolio · 课程作品', short: 'Academic', symbol: '✳' },
    engineering: { label: 'Engineering & Technology · 工程与技术', short: 'Engineering', symbol: '◇' },
    literature: { label: 'Literature · 文学馆', short: 'Literature', symbol: '❦' },
    playground: { label: 'Playground · 在线体验', short: 'Playground', symbol: '⌘' },
    archive: { label: 'Archive · 档案馆', short: 'Archive', symbol: '◎' }
  };
  function readCatalogue(root) {
    return [...root.querySelectorAll('[data-catalogue-content] article[id]')].map((article, ordinal) => {
      const fields = new Map([...article.querySelectorAll('dt')].map(term => [term.textContent.split('·')[0].trim(), term.nextElementSibling]));
      const text = key => fields.get(key)?.textContent.trim() || '';
      const group = article.closest('section[id]').id;
      const source = fields.get('Source')?.querySelector('a[href]');
      return {
        id: article.id,
        title: article.querySelector('h3').textContent.trim(),
        group, ordinal, article,
        collection: collections[group],
        category: text('Category'),
        description: text('Description'),
        date: text('Date'),
        status: text('Status'),
        slot: !article.hasAttribute('data-exhibit'),
        source: source && /^https?:\/\//.test(source.getAttribute('href')) ? { href: source.getAttribute('href'), label: source.textContent.trim() } : null
      };
    });
  }
  window.RaineyMuseum = { collections, readCatalogue, clamp: (value, min, max) => Math.max(min, Math.min(max, value)) };
})();
