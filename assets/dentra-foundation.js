/* ============================================
   LEAD & PAW — Foundation JS
   Scroll reveal, accordion behaviour,
   analytics shell
   ============================================ */

(function() {
  'use strict';

  /* --- Scroll Reveal --- */
  function initScrollReveal() {
    var elements = document.querySelectorAll('.dentra-reveal');
    if (!elements.length) return;

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('dentra-revealed');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
      });

      elements.forEach(function(el) {
        observer.observe(el);
      });
    } else {
      /* Fallback: show everything immediately */
      elements.forEach(function(el) {
        el.classList.add('dentra-revealed');
      });
    }
  }

  /* --- Smooth Accordion (for native <details>) --- */
  function initAccordions() {
    var details = document.querySelectorAll('details');
    details.forEach(function(detail) {
      var summary = detail.querySelector('summary');
      if (!summary) return;

      summary.addEventListener('click', function(e) {
        /* Let the browser handle toggle natively */
      });
    });
  }

  /* --- Analytics Shell --- */
  window.dentraAnalytics = {
    track: function(event, data) {
      /* Shell for future analytics integration */
      /* Example: gtag('event', event, data); */
      if (window.console && window.console.debug) {
        console.debug('[Dentra]', event, data);
      }
    }
  };

  /* --- Initialise on DOM ready --- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      initScrollReveal();
      initAccordions();
    });
  } else {
    initScrollReveal();
    initAccordions();
  }
})();
