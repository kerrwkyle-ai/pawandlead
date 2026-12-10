/* Dentra LP Carousel — simple auto-advance + dot navigation */
(function() {
  'use strict';
  document.querySelectorAll('[data-carousel]').forEach(function(carousel) {
    var slides = carousel.querySelectorAll('[data-slide]');
    var dots = carousel.parentElement.querySelectorAll('[data-dot]');
    if (slides.length < 2) return;
    var current = 0;
    var interval = null;

    function goTo(index) {
      slides[current].classList.remove('is-active');
      if (dots[current]) dots[current].classList.remove('is-active');
      current = index;
      slides[current].classList.add('is-active');
      if (dots[current]) dots[current].classList.add('is-active');
    }

    function next() { goTo((current + 1) % slides.length); }

    function startAuto() {
      if (interval) clearInterval(interval);
      interval = setInterval(next, 4000);
    }

    dots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        goTo(parseInt(this.getAttribute('data-dot'), 10));
        startAuto();
      });
    });

    // Swipe support (mobile)
    var startX = 0;
    carousel.addEventListener('touchstart', function(e) { startX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', function(e) {
      var diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        diff > 0 ? goTo((current + 1) % slides.length) : goTo((current - 1 + slides.length) % slides.length);
        startAuto();
      }
    }, { passive: true });

    startAuto();
  });
})();
