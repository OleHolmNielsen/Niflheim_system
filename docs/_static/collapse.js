// Make the sections (h2) and subsections (h3) of a page collapsible.
// In a subsection marked with ".. rst-class:: collapse-all", also the h4 level.
// Sections marked with ".. rst-class:: start-open" are open from the start.
document.addEventListener('DOMContentLoaded', () => {
  const items = [];
  const main = '.rst-content [itemprop="articleBody"] > section > section';
  // The list is made before any element is moved
  document.querySelectorAll(`${main}, ${main} > section, ${main} > section.collapse-all > section`).forEach((sec) => {
    const heading = sec.querySelector(':scope > h2, :scope > h3, :scope > h4');
    if (!heading) return;
    const body = document.createElement('div');
    body.className = 'section-body';
    sec.classList.add('section-collapsible');
    while (heading.nextSibling) body.append(heading.nextSibling);
    sec.append(body);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'section-toggle';
    const label = [...heading.childNodes].filter((n) => !(n.classList && n.classList.contains('headerlink')));
    btn.append(...label);
    heading.prepend(btn);
    // ".. contents::" makes headings link back to the list: keep only the text
    btn.querySelectorAll('a').forEach((link) => link.replaceWith(...link.childNodes));
    const set = (open) => {
      // "until-found" lets the browser's Ctrl+F search collapsed text
      if (open) body.removeAttribute('hidden');
      else body.setAttribute('hidden', 'onbeforematch' in document.body ? 'until-found' : '');
      sec.classList.toggle('section-open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => set(body.hasAttribute('hidden')));
    body.addEventListener('beforematch', () => set(true));
    items.push({ sec, set });
    set(sec.classList.contains('start-open'));
  });
  if (!items.length) return;

  // Links to a collapsed section or subsection must open it first
  const reveal = (hash) => {
    let id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) { /* keep as is */ }
    const target = id && document.getElementById(id);
    const found = target ? items.filter((i) => i.sec.contains(target)) : [];
    if (!found.length) return;
    found.forEach((i) => i.set(true));
    target.scrollIntoView();
  };
  window.addEventListener('hashchange', () => reveal(location.hash));
  // Also when the same link is clicked again (no hashchange event)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (a && a.pathname === location.pathname && a.host === location.host) reveal(a.hash);
  });
  // Print everything
  window.addEventListener('beforeprint', () => items.forEach((i) => i.set(true)));

  const bar = document.createElement('p');
  [['Expand all', true], ['Collapse all', false]].forEach(([text, open]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'section-toggle-all';
    b.textContent = text;
    b.addEventListener('click', () => items.forEach((i) => i.set(open)));
    bar.append(b, ' ');
  });
  items[0].sec.before(bar);
  // Arriving from the search page: open the sections with highlighted matches
  // (Sphinx adds the highlighting slightly later than DOMContentLoaded)
  window.addEventListener('load', () => setTimeout(() => items.forEach((i) => {
    if (i.sec.querySelector('.highlighted')) i.set(true);
  }), 100));
  reveal(location.hash);
});
