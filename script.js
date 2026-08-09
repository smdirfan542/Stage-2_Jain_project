/* Shared interactions for the Computer Applications Department website. */
document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const themeToggle = document.querySelector('.theme-toggle');
  const yearTargets = document.querySelectorAll('.current-year');

  // Theme toggle: restore the visitor's saved preference when it exists.
  const setTheme = (theme) => {
    const isDark = theme === 'dark';
    body.classList.toggle('dark-theme', isDark);
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
      themeToggle.querySelector('.theme-label').textContent = isDark ? 'Light' : 'Dark';
      themeToggle.querySelector('[aria-hidden="true"]').textContent = isDark ? '☀' : '☾';
    }
  };
  const storedTheme = localStorage.getItem('department-theme');
  setTheme(storedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeToggle?.addEventListener('click', () => {
    const nextTheme = body.classList.contains('dark-theme') ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('department-theme', nextTheme);
  });

  // Mobile navigation.
  menuToggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    menuToggle.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    body.classList.toggle('menu-open', open);
  });
  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    menuToggle?.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    body.classList.remove('menu-open');
  }));

  // Scroll reveal and count-up highlights.
  document.querySelectorAll('[data-delay]').forEach((element) => element.style.setProperty('--reveal-delay', `${element.dataset.delay}ms`));
  const revealItems = document.querySelectorAll('.reveal');
  const animateCounter = (counter) => {
    if (counter.dataset.counted) return;
    counter.dataset.counted = 'true';
    const target = Number(counter.dataset.counter);
    const suffix = counter.dataset.suffix || '';
    const start = performance.now();
    const duration = 1100;
    const render = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  };
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    entry.target.querySelectorAll('[data-counter]').forEach(animateCounter);
    observer.unobserve(entry.target);
  }), { threshold: .16 });
  revealItems.forEach((item) => observer.observe(item));
  document.querySelectorAll('.metric:not(.reveal)').forEach((metric) => metric.querySelectorAll('[data-counter]').forEach(animateCounter));

  // Accessible home-page carousel with autoplay, controls, and dot navigation.
  const carouselImage = document.querySelector('#hero-carousel-image');
  if (carouselImage) {
    const slides = [
      { image: 'assets/fp1.jpg', alt: 'Students collaborating in a learning space', caption: 'Collaborate, create, and learn together.' },
      { image: 'assets/firstmde1img.jpg', alt: 'Students working at computer stations', caption: 'Ideas take shape through practical work.' },
      { image: 'assets/2k26.jpg', alt: 'Students at a department activity', caption: 'Every challenge is a chance to grow.' }
    ];
    const caption = document.querySelector('#hero-carousel-caption');
    const indexLabel = document.querySelector('.caption-index');
    const dots = [...document.querySelectorAll('.carousel-dots button')];
    let activeSlide = 0;
    let carouselTimer;
    const showSlide = (newIndex) => {
      activeSlide = (newIndex + slides.length) % slides.length;
      const slide = slides[activeSlide];
      carouselImage.classList.add('is-changing');
      window.setTimeout(() => {
        carouselImage.src = slide.image;
        carouselImage.alt = slide.alt;
        caption.textContent = slide.caption;
        indexLabel.textContent = String(activeSlide + 1).padStart(2, '0');
        carouselImage.classList.remove('is-changing');
      }, 180);
      dots.forEach((dot, index) => {
        const selected = index === activeSlide;
        dot.classList.toggle('is-active', selected);
        dot.toggleAttribute('aria-current', selected);
      });
    };
    const startCarousel = () => { carouselTimer = window.setInterval(() => showSlide(activeSlide + 1), 5000); };
    const resetCarousel = () => { window.clearInterval(carouselTimer); startCarousel(); };
    document.querySelector('.carousel-prev')?.addEventListener('click', () => { showSlide(activeSlide - 1); resetCarousel(); });
    document.querySelector('.carousel-next')?.addEventListener('click', () => { showSlide(activeSlide + 1); resetCarousel(); });
    dots.forEach((dot, index) => dot.addEventListener('click', () => { showSlide(index); resetCarousel(); }));
    carouselImage.closest('.hero-visual').addEventListener('mouseenter', () => window.clearInterval(carouselTimer));
    carouselImage.closest('.hero-visual').addEventListener('mouseleave', startCarousel);
    startCarousel();
  }

  // Collapsible information panels on the About page.
  document.querySelectorAll('.accordion-trigger').forEach((trigger) => trigger.addEventListener('click', () => {
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
    document.querySelectorAll('.accordion-trigger').forEach((item) => {
      const itemPanel = document.getElementById(item.getAttribute('aria-controls'));
      item.setAttribute('aria-expanded', 'false');
      itemPanel.hidden = true;
    });
    trigger.setAttribute('aria-expanded', String(willOpen));
    panel.hidden = !willOpen;
  }));

  // Event filtering, search and sorting.
  const eventGrid = document.querySelector('#events-grid');
  if (eventGrid) {
    const eventCards = [...eventGrid.querySelectorAll('.event-card')];
    const filterButtons = [...document.querySelectorAll('.filter-button')];
    const searchInput = document.querySelector('#event-search');
    const sortSelect = document.querySelector('#event-sort');
    const resultCount = document.querySelector('#event-count');
    const emptyState = document.querySelector('#no-event-results');
    let activeFilter = 'all';
    const updateEvents = () => {
      const query = searchInput.value.trim().toLowerCase();
      const sortMode = sortSelect.value;
      const sortedCards = [...eventCards].sort((first, second) => {
        if (sortMode === 'name') return first.dataset.name.localeCompare(second.dataset.name);
        const comparison = first.dataset.date.localeCompare(second.dataset.date);
        return sortMode === 'late' ? -comparison : comparison;
      });
      sortedCards.forEach((card) => {
        const categoryMatch = activeFilter === 'all' || card.dataset.category.split(' ').includes(activeFilter);
        const textMatch = `${card.dataset.name} ${card.textContent}`.toLowerCase().includes(query);
        card.hidden = !(categoryMatch && textMatch);
        eventGrid.append(card);
      });
      const displayed = sortedCards.filter((card) => !card.hidden).length;
      resultCount.textContent = displayed;
      emptyState.hidden = displayed !== 0;
    };
    filterButtons.forEach((button) => button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      filterButtons.forEach((item) => item.classList.toggle('is-active', item === button));
      updateEvents();
    }));
    searchInput.addEventListener('input', updateEvents);
    sortSelect.addEventListener('change', updateEvents);
    updateEvents();
  }

  // Event details dialog.
  const eventDialog = document.querySelector('#event-dialog');
  document.querySelectorAll('.event-details').forEach((button) => button.addEventListener('click', () => {
    document.querySelector('#dialog-event-title').textContent = button.dataset.event;
    document.querySelector('#dialog-event-description').textContent = button.dataset.description;
    eventDialog.showModal();
  }));

  // Filterable, keyboard-friendly gallery lightbox.
  const galleryGrid = document.querySelector('#gallery-grid');
  if (galleryGrid) {
    const galleryItems = [...galleryGrid.querySelectorAll('.gallery-item')];
    const filters = [...document.querySelectorAll('.gallery-filter')];
    const galleryEmpty = document.querySelector('#no-gallery-results');
    const lightbox = document.querySelector('#gallery-lightbox');
    const lightboxImage = document.querySelector('#lightbox-image');
    const lightboxCaption = document.querySelector('#lightbox-caption');
    filters.forEach((filter) => filter.addEventListener('click', () => {
      const selected = filter.dataset.galleryFilter;
      filters.forEach((item) => item.classList.toggle('is-active', item === filter));
      let visible = 0;
      galleryItems.forEach((item) => {
        const match = selected === 'all' || item.dataset.gallery === selected;
        item.hidden = !match;
        if (match) visible += 1;
      });
      galleryEmpty.hidden = visible !== 0;
    }));
    galleryItems.forEach((item) => item.addEventListener('click', () => {
      lightboxImage.src = item.dataset.full;
      lightboxImage.alt = item.querySelector('img').alt;
      lightboxCaption.textContent = item.dataset.caption;
      lightbox.showModal();
    }));
  }

  // Close dialogs from their close controls and by clicking the backdrop.
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  });

  // Contact form validation. This static project displays a confirmation but sends no data.
  const form = document.querySelector('#contact-form');
  if (form) {
    const fields = {
      name: { input: form.elements.name, error: document.querySelector('#name-error'), message: 'Please enter at least two characters.' },
      email: { input: form.elements.email, error: document.querySelector('#email-error'), message: 'Enter a valid email address.' },
      topic: { input: form.elements.topic, error: document.querySelector('#topic-error'), message: 'Please choose a topic.' },
      message: { input: form.elements.message, error: document.querySelector('#message-error'), message: 'Please write a message of at least 20 characters.' }
    };
    const validateField = (key) => {
      const field = fields[key];
      const value = field.input.value.trim();
      const isValid = field.input.checkValidity() && value.length >= (key === 'message' ? 20 : key === 'name' ? 2 : 1);
      field.input.classList.toggle('is-invalid', !isValid);
      field.input.setAttribute('aria-invalid', String(!isValid));
      field.error.textContent = isValid ? '' : field.message;
      return isValid;
    };
    Object.entries(fields).forEach(([key, field]) => field.input.addEventListener('blur', () => validateField(key)));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      // Run every rule so the visitor can see all corrections needed at once.
      const valid = Object.keys(fields).map(validateField).every(Boolean);
      const status = document.querySelector('#form-status');
      status.className = `form-status ${valid ? 'success' : 'error'}`;
      if (valid) {
        status.textContent = `Thanks, ${fields.name.input.value.trim()}! Your message is validated. This front-end demonstration does not transmit form data.`;
        form.reset();
        Object.values(fields).forEach((field) => { field.input.classList.remove('is-invalid'); field.input.removeAttribute('aria-invalid'); field.error.textContent = ''; });
      } else {
        status.textContent = 'Please correct the highlighted fields and try again.';
        form.querySelector('.is-invalid')?.focus();
      }
    });
  }

  // Back-to-top control and current date in the footer.
  const backToTop = document.querySelector('.back-to-top');
  window.addEventListener('scroll', () => backToTop?.classList.toggle('is-visible', window.scrollY > 420), { passive: true });
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  yearTargets.forEach((target) => { target.textContent = String(new Date().getFullYear()); });
});
