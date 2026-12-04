(() => {
  'use strict';

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => !reducedMotion.matches && root.dataset.input !== 'keyboard';
  const hero = document.querySelector('.hero');
  let finishTyping = () => {};
  const stopAnimations = () => {
    finishTyping();
    hero?.classList.remove('hero--entering');
    document.getAnimations().forEach((animation) => animation.cancel());
  };
  if (canAnimate()) {
    hero?.classList.add('hero--entering');
    window.setTimeout(() => hero?.classList.remove('hero--entering'), 500);
  }

  document.addEventListener('pointerdown', () => { root.dataset.input = 'pointer'; }, { passive: true });
  document.addEventListener('keydown', () => {
    root.dataset.input = 'keyboard';
    stopAnimations();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stopAnimations();
  });

  // Буквы занимают своё место заранее, поэтому при печати строки не прыгают.
  function typeTitle(title) {
    const lines = [...title.children];
    title.setAttribute('aria-label', lines.map((line) => line.textContent).join(' '));
    const characters = [];
    lines.forEach((line, lineIndex) => {
      line.setAttribute('aria-hidden', 'true');
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      let firstInLine = true;
      nodes.forEach((node) => {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).filter(Boolean).forEach((word) => {
          if (/^\s+$/.test(word)) {
            fragment.append(document.createTextNode(word));
            return;
          }
          const wordElement = document.createElement('span');
          wordElement.className = 'typing-word';
          [...word].forEach((letter) => {
            const character = document.createElement('span');
            character.className = 'typing-char';
            character.textContent = letter;
            wordElement.append(character);
            characters.push({ element: character, newLine: firstInLine && lineIndex > 0 });
            firstInLine = false;
          });
          fragment.append(wordElement);
        });
        node.replaceWith(fragment);
      });
    });

    title.classList.add('hero__title--typing');
    let position = 0;
    let timer;
    let finished = false;
    let cursor;
    const finish = () => {
      finished = true;
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
      cursor?.classList.remove('typing-char--cursor');
      title.classList.remove('hero__title--typing');
    };
    const next = () => {
      if (finished) return;
      cursor?.classList.remove('typing-char--cursor');
      cursor = characters[position].element;
      cursor.classList.add('is-typed', 'typing-char--cursor');
      position += 1;
      if (position === characters.length) {
        timer = window.setTimeout(finish, 500);
        return;
      }
      const nextCharacter = characters[position];
      const pause = nextCharacter.newLine ? 180 : nextCharacter.element.parentElement !== cursor.parentElement ? 80 : 32 + (position % 4) * 5;
      timer = window.setTimeout(next, pause);
    };
    const fallback = window.setTimeout(finish, 5000);
    timer = window.setTimeout(next, 180);
    return finish;
  }

  const title = document.querySelector('.hero__title');
  if (title && canAnimate()) finishTyping = typeTitle(title);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishTyping();
  });

  if ('IntersectionObserver' in window) {
    const nav = document.querySelector('.nav');
    const sentinel = document.createElement('span');
    sentinel.className = 'nav-sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    document.body.prepend(sentinel);
    const navObserver = new IntersectionObserver(([entry]) => {
      nav?.classList.toggle('is-stuck', !entry.isIntersecting);
      if (entry.isIntersecting) navLinks.forEach((link) => link.removeAttribute('aria-current'));
    });
    navObserver.observe(sentinel);

    const navLinks = [...document.querySelectorAll('.nav__links a[href^="#"]')];
    const sections = navLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);
    const sectionObserver = new IntersectionObserver((entries) => {
      const current = entries.find((entry) => entry.isIntersecting);
      if (!current) return;
      navLinks.forEach((link) => {
        if (link.hash === `#${current.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-18% 0px -62% 0px' });
    sections.forEach((section) => sectionObserver.observe(section));

    const revealObserver = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      visible.forEach((entry, index) => {
        revealObserver.unobserve(entry.target);
        if (!canAnimate() || !entry.target.animate) return;
        entry.target.animate([
          { opacity: 0.35, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 280, delay: Math.min(index, 2) * 45, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    document.querySelectorAll('.now, .section-head, .product, .subsection-head, .data-project, .service, .collaboration, .work-card, .review-case, .other-work > li, .talk, .contact__inner').forEach((element) => revealObserver.observe(element));
  }

  // Нативный details управляет состоянием. Анимируем только содержимое при открытии мышью.
  document.querySelectorAll('details').forEach((details) => {
    const summary = details.querySelector('summary');
    const content = details.querySelector('.disclosure__body, nav');
    let pointerOpened = false;
    let animation;
    summary.addEventListener('click', (event) => { pointerOpened = event.detail > 0; });
    details.addEventListener('toggle', () => {
      animation?.cancel();
      if (!details.open || !pointerOpened || !canAnimate() || !content?.animate) return;
      const isMenu = details.classList.contains('mobile-nav');
      content.style.transformOrigin = 'top right';
      animation = content.animate([
        { opacity: 0, transform: isMenu ? 'translateY(-4px) scale(0.985)' : 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ], { duration: isMenu ? 180 : 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
  });

  const menu = document.querySelector('.mobile-nav');
  if (!menu) return;

  const trigger = menu.querySelector('summary');
  const closeMenu = () => { menu.open = false; };

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    closeMenu();
    trigger.focus();
  });

  document.addEventListener('click', (event) => {
    if (menu.open && !menu.contains(event.target)) closeMenu();
  });

  window.matchMedia('(min-width: 721px)').addEventListener('change', (event) => {
    if (event.matches) closeMenu();
  });
})();
