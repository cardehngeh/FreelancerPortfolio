const reviewsGrid = document.getElementById('reviews-grid');

function setupReviewsCarousel() {
  const track = reviewsGrid;
  const dotsContainer = document.getElementById('reviews-dots');
  if (!track || !dotsContainer) return;

  const cards = Array.from(track.querySelectorAll('.review-card'));
  if (cards.length === 0) return;

  const desktopQuery = window.matchMedia('(min-width: 641px)');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let PAGE_SIZE = desktopQuery.matches ? 2 : 1;
  let pageCount = Math.ceil(cards.length / PAGE_SIZE);
  let dots = [];
  let activeIndex = 0;
  let autoTimer = null;
  let resumeTimer = null;

  function buildDots() {
    dotsContainer.innerHTML = Array.from({ length: pageCount })
      .map((_, i) => `<button type="button" class="reviews-dot" aria-label="Show reviews page ${i + 1}"></button>`)
      .join('');
    dots = Array.from(dotsContainer.querySelectorAll('.reviews-dot'));
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        scrollToIndex(i);
        pauseThenResume();
      });
    });
    setActive(0);
  }

  function setActive(index) {
    activeIndex = index;
    dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
  }

  function scrollToIndex(index) {
    const card = cards[index * PAGE_SIZE];
    if (!card) return;
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: 'smooth' });
    setActive(index);
  }

  function startAuto() {
    if (prefersReducedMotion) return;
    stopAuto();
    autoTimer = setInterval(() => {
      scrollToIndex((activeIndex + 1) % pageCount);
    }, 4000);
  }

  function stopAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  function pauseThenResume() {
    stopAuto();
    if (resumeTimer) clearTimeout(resumeTimer);
    resumeTimer = setTimeout(startAuto, 6000);
  }

  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);
  track.addEventListener('touchstart', stopAuto, { passive: true });
  track.addEventListener('touchend', pauseThenResume, { passive: true });

  let scrollDebounce;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollDebounce);
    scrollDebounce = setTimeout(() => {
      const trackRect = track.getBoundingClientRect();
      let closestIndex = 0;
      let closestDist = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.getBoundingClientRect().left - trackRect.left);
        if (dist < closestDist) {
          closestDist = dist;
          closestIndex = i;
        }
      });
      setActive(Math.floor(closestIndex / PAGE_SIZE));
    }, 100);
  });

  desktopQuery.addEventListener('change', (event) => {
    PAGE_SIZE = event.matches ? 2 : 1;
    pageCount = Math.ceil(cards.length / PAGE_SIZE);
    buildDots();
    scrollToIndex(0);
  });

  buildDots();
  startAuto();
}

document.querySelectorAll('.faq-question').forEach((button) => {
  button.addEventListener('click', () => {
    const item = button.closest('.faq-item');
    const icon = button.querySelector('.faq-icon');
    const isOpen = item.classList.toggle('is-open');
    if (icon) icon.textContent = isOpen ? '−' : '+';
  });
});

setupReviewsCarousel();

const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = new Date().getFullYear();

const navToggle = document.querySelector('.nav-toggle');
const mainNav = document.getElementById('main-nav');

if (navToggle && mainNav) {
  const closeMenu = () => {
    mainNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  };

  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', (event) => {
    if (!mainNav.classList.contains('is-open')) return;
    if (mainNav.contains(event.target) || navToggle.contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
}

function track(eventName, params) {
  if (typeof gtag === 'function') gtag('event', eventName, params || {});
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  const href = link.href;

  if (href.includes('calendly.com')) {
    track('book_call_click', { link_url: href });
  } else if (href.startsWith('mailto:')) {
    track('email_click', { link_url: href });
  } else if (href.includes('upwork.com')) {
    track('upwork_click', { link_url: href });
  } else if (href.includes('linkedin.com')) {
    track('linkedin_click', { link_url: href });
  } else if (href.includes('wa.me')) {
    track('whatsapp_click', { link_url: href });
  }
});

const stickyCta = document.getElementById('sticky-cta');
const contactSection = document.getElementById('contact');

if (stickyCta && contactSection && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        stickyCta.classList.toggle('is-hidden', entry.isIntersecting);
      });
    },
    { rootMargin: '0px 0px -20% 0px' }
  );
  observer.observe(contactSection);
}

const contactForm = document.getElementById('contact-form');

if (contactForm) {
  const statusEl = document.getElementById('contact-form-status');

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusEl.classList.remove('success', 'error');

    const endpoint = contactForm.getAttribute('action');
    if (!endpoint || endpoint.includes('{{')) {
      statusEl.textContent = 'This form is still being set up — email hello@charles-k.me directly for now.';
      statusEl.classList.add('error');
      return;
    }

    const submitButton = contactForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Submission failed');

      statusEl.textContent = "Thanks! I'll reply within 24 hours.";
      statusEl.classList.add('success');
      contactForm.reset();
      track('generate_lead');
    } catch (error) {
      statusEl.textContent = 'Something went wrong — email hello@charles-k.me directly and I\'ll get back to you.';
      statusEl.classList.add('error');
    } finally {
      submitButton.disabled = false;
    }
  });
}
