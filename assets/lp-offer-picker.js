/**
 * Lead & Paw — Offer Picker v3
 * Transforms Dawn's default variant picker into pricing tier cards.
 * Uses MutationObserver to survive Dawn's section re-renders.
 */

(function () {
  'use strict';

  // Cache product data so we only fetch once per page
  var productCache = {};

  function getProductHandle() {
    var parts = window.location.pathname.split('/');
    var idx = parts.indexOf('products');
    return idx >= 0 ? parts[idx + 1].split('?')[0] : null;
  }

  function getVariantFieldset() {
    var fieldsets = document.querySelectorAll('.product-form__input');
    for (var i = 0; i < fieldsets.length; i++) {
      if (fieldsets[i].querySelector('input[type="radio"]')) {
        return fieldsets[i];
      }
    }
    return null;
  }

  function extractVariants(fieldset) {
    var inputs = fieldset.querySelectorAll('input[type="radio"]');
    var variants = [];
    inputs.forEach(function (input) {
      var label = fieldset.querySelector('label[for="' + input.id + '"]');
      var name = '';
      if (label) {
        var nodes = label.childNodes;
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j].nodeType === 3) name += nodes[j].textContent.trim();
        }
      }
      if (!name) name = input.value;
      variants.push({ id: input.value, name: name, input: input, label: label });
    });
    return variants;
  }

  function buildPicker(fieldset, variants, product) {
    var variantPrices = {};
    var singlePrice = 14.99;

    if (product && product.variants) {
      product.variants.forEach(function (v) {
        variantPrices[v.title] = v.price / 100;
      });
      // Single-unit variant = any title that isn't an N-Pack (e.g. "1 Bottle", "1 Tin")
      var sv = product.variants.find(function (v) { return !/^\d+-Pack/i.test(v.title); });
      if (sv) singlePrice = sv.price / 100;
    }

    // Unit word for "per bottle" / "per tin" — taken from the single variant's name
    var unitWord = 'bottle';
    if (product && product.variants) {
      var su = product.variants.find(function (v) { return !/^\d+-Pack/i.test(v.title); });
      if (su) {
        var w = su.title.replace(/^\d+\s*/, '').trim().toLowerCase();
        if (w) unitWord = w;
      }
    }

    var tierConfig = {
      '2-Pack': { badge: null },
      '3-Pack': { badge: 'Most Popular' }
    };

    // Remove any existing picker first
    var existing = fieldset.parentNode.querySelector('.lp-offer-picker');
    if (existing) existing.remove();

    var picker = document.createElement('div');
    picker.className = 'lp-offer-picker';

    var label = document.createElement('div');
    label.className = 'lp-offer-picker__label';
    label.textContent = 'Select your pack';
    picker.appendChild(label);

    // Determine which variant is currently selected
    var currentVariantId = null;
    var urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('variant')) {
      currentVariantId = urlParams.get('variant');
    }

    variants.forEach(function (variant, index) {
      var config = tierConfig[variant.name] || {};
      var price = variantPrices[variant.name] || singlePrice;
      var isSelected = variant.input.checked;

      // Also check URL variant param
      if (currentVariantId && product && product.variants) {
        var matchedV = product.variants.find(function(v) { return String(v.id) === currentVariantId; });
        if (matchedV) {
          isSelected = (matchedV.title === variant.name);
        }
      }

      var tier = document.createElement('div');
      tier.className = 'lp-offer-tier' + (isSelected ? ' lp-offer-tier--selected' : '');
      tier.setAttribute('role', 'radio');
      tier.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      tier.setAttribute('tabindex', '0');

      if (config.badge) {
        var badge = document.createElement('div');
        badge.className = 'lp-offer-tier__badge';
        badge.textContent = config.badge;
        tier.appendChild(badge);
      }

      var radio = document.createElement('div');
      radio.className = 'lp-offer-tier__radio';
      radio.innerHTML = '<div class="lp-offer-tier__radio-dot"></div>';
      tier.appendChild(radio);

      var content = document.createElement('div');
      content.className = 'lp-offer-tier__content';

      var nameEl = document.createElement('div');
      nameEl.className = 'lp-offer-tier__name';
      nameEl.textContent = variant.name;
      content.appendChild(nameEl);

      var packCount = 1;
      var pm = /^(\d+)-Pack/i.exec(variant.name);
      if (pm) packCount = parseInt(pm[1], 10);

      if (packCount > 1) {
        var perUnit = document.createElement('div');
        perUnit.className = 'lp-offer-tier__per-unit';
        perUnit.textContent = '£' + (price / packCount).toFixed(2) + ' per ' + unitWord;
        content.appendChild(perUnit);
      }

      tier.appendChild(content);

      var priceCol = document.createElement('div');
      priceCol.className = 'lp-offer-tier__price-col';

      var priceEl = document.createElement('div');
      priceEl.className = 'lp-offer-tier__price';
      priceEl.textContent = '£' + price.toFixed(2);
      priceCol.appendChild(priceEl);

      if (packCount > 1) {
        // Compare-at price (what they'd pay buying individually)
        var compareAt = (singlePrice * packCount).toFixed(2);
        var compareEl = document.createElement('div');
        compareEl.className = 'lp-offer-tier__compare';
        compareEl.textContent = '£' + compareAt;
        priceCol.appendChild(compareEl);

        var saved = (singlePrice * packCount - price).toFixed(2);
        if (parseFloat(saved) > 0) {
          var savingsEl = document.createElement('div');
          savingsEl.className = 'lp-offer-tier__savings';
          savingsEl.textContent = 'Save £' + saved;
          priceCol.appendChild(savingsEl);
        }
      }

      tier.appendChild(priceCol);

      // Click handler — switch variant client-side without Dawn's re-render
      tier.addEventListener('click', function () {
        // Update our visual state
        var tiers = picker.querySelectorAll('.lp-offer-tier');
        tiers.forEach(function (t, i) {
          t.classList.toggle('lp-offer-tier--selected', i === index);
          t.setAttribute('aria-checked', i === index ? 'true' : 'false');
        });

        // Find the matching variant from product data
        var matchedVariant = null;
        if (product && product.variants) {
          matchedVariant = product.variants.find(function (v) {
            return v.title === variant.name;
          });
        }

        if (matchedVariant) {
          // Update the hidden variant ID input (this is what the cart form submits)
          var idInput = document.querySelector('input[name="id"]');
          if (idInput) idInput.value = matchedVariant.id;

          // Update the price display
          var priceDisplay = document.querySelector('.price__regular .price-item--regular, .price .price-item--regular');
          if (priceDisplay) {
            priceDisplay.textContent = '£' + (matchedVariant.price / 100).toFixed(2) + ' GBP';
          }

          // Update URL without triggering navigation
          var newUrl = window.location.pathname + '?variant=' + matchedVariant.id;
          window.history.replaceState({}, '', newUrl);

          // Update the hidden Dawn radio (without clicking the label)
          variant.input.checked = true;

          // Update dynamic checkout buttons (Buy with Shop Pay)
          var shopPayForm = document.querySelector('.shopify-payment-button form input[name="id"]');
          if (shopPayForm) shopPayForm.value = matchedVariant.id;
        }
      });

      tier.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          tier.click();
        }
      });

      picker.appendChild(tier);
    });

    // Guarantee line
    var guarantee = document.createElement('div');
    guarantee.className = 'lp-offer-guarantee';
    guarantee.innerHTML =
      '<svg class="lp-offer-guarantee__icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M8 1L2 4v4c0 3.5 2.5 6.4 6 7 3.5-.6 6-3.5 6-7V4L8 1z" stroke="currentColor" stroke-width="1.2" fill="none"/>' +
      '<path d="M5.5 8l1.8 1.8L10.5 6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>' +
      '<span>30-day money-back guarantee · Free UK delivery</span>';
    picker.appendChild(guarantee);

    fieldset.parentNode.insertBefore(picker, fieldset);
    fieldset.style.display = 'none';

    addTrustStrip();
  }

  function addTrustStrip() {
    var buyButtons = document.querySelector('.product-form__buttons');
    if (!buyButtons || buyButtons.parentNode.querySelector('.lp-offer-trust')) return;

    var trust = document.createElement('div');
    trust.className = 'lp-offer-trust';

    var items = [
      { icon: 'truck', text: 'Free UK Delivery' },
      { icon: 'shield', text: '30-Day Guarantee' },
      { icon: 'clock', text: 'Dispatched in 1–3 business days' }
    ];

    var icons = {
      truck: '<svg class="lp-offer-trust__icon" viewBox="0 0 16 16" fill="none"><path d="M1 2.5h9v8H1zM10 5.5h2.5l2 2.5v2.5h-4.5z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><circle cx="4" cy="11.5" r="1.5" stroke="currentColor" stroke-width="1.1"/><circle cx="12" cy="11.5" r="1.5" stroke="currentColor" stroke-width="1.1"/></svg>',
      shield: '<svg class="lp-offer-trust__icon" viewBox="0 0 16 16" fill="none"><path d="M8 1L2 4v4c0 3.5 2.5 6.4 6 7 3.5-.6 6-3.5 6-7V4L8 1z" stroke="currentColor" stroke-width="1.1" fill="none"/><path d="M5.5 8l1.8 1.8L10.5 6" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      clock: '<svg class="lp-offer-trust__icon" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.1"/><path d="M8 4v4.5l3 1.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    items.forEach(function (item) {
      var el = document.createElement('div');
      el.className = 'lp-offer-trust__item';
      el.innerHTML = icons[item.icon] + '<span>' + item.text + '</span>';
      trust.appendChild(el);
    });

    buyButtons.parentNode.insertBefore(trust, buyButtons.nextSibling);
  }

  function init() {
    var fieldset = getVariantFieldset();
    if (!fieldset) return;
    // Don't double-init if picker already exists and fieldset is hidden
    if (fieldset.parentNode.querySelector('.lp-offer-picker') && fieldset.style.display === 'none') return;

    var variants = extractVariants(fieldset);
    if (variants.length < 2) return;
    // Only take over pack-size pickers (1 Tin / 2-Pack / 3-Pack). Colour or size
    // variants keep Dawn's native picker.
    var hasPack = variants.some(function (v) { return /^\d+-Pack/i.test(v.name); });
    if (!hasPack) return;

    var handle = getProductHandle();
    if (!handle) return;

    if (productCache[handle]) {
      buildPicker(fieldset, variants, productCache[handle]);
    } else {
      fetch('/products/' + handle + '.js')
        .then(function (r) { return r.json(); })
        .then(function (product) {
          productCache[handle] = product;
          // Re-find fieldset in case DOM changed during fetch
          var fs = getVariantFieldset();
          if (fs) {
            var vs = extractVariants(fs);
            buildPicker(fs, vs, product);
          }
        })
        .catch(function () {
          buildPicker(fieldset, variants, null);
        });
    }
  }

  // --- MutationObserver: re-init picker after Dawn re-renders the section ---
  var reinitTimer = null;

  function setupObserver() {
    var productInfo = document.querySelector('product-info');
    if (!productInfo) return;

    var observer = new MutationObserver(function () {
      // Debounce — Dawn fires multiple mutations during re-render
      if (reinitTimer) clearTimeout(reinitTimer);
      reinitTimer = setTimeout(function () {
        var fieldset = getVariantFieldset();
        if (!fieldset) return;

        var pickerExists = fieldset.parentNode.querySelector('.lp-offer-picker');
        var fieldsetVisible = fieldset.style.display !== 'none';

        if (!pickerExists || fieldsetVisible) {
          init();
        }
      }, 300); // Wait 300ms for Dawn to finish rendering
    });

    observer.observe(productInfo, {
      childList: true,
      subtree: true
    });
  }

  // --- Start ---
  function start() {
    init();
    setupObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  document.addEventListener('shopify:section:load', start);
})();

/* ==========================================================================
   Cart Cross-sell — one-tap add, then refresh the cart drawer
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-lp-add]');
    if (!btn) return;
    e.preventDefault();

    var variantId = btn.getAttribute('data-lp-add');
    btn.disabled = true;
    btn.querySelector('.lp-crosssell__add-text').hidden = true;
    btn.querySelector('.lp-crosssell__add-loading').hidden = false;

    var cartDrawer = document.querySelector('cart-drawer');
    var sections = ['cart-drawer', 'cart-icon-bubble'];

    fetch(window.routes.cart_add_url + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        items: [{ id: variantId, quantity: 1 }],
        sections: sections.join(','),
        sections_url: window.location.pathname
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (cartDrawer && typeof cartDrawer.renderContents === 'function') {
          cartDrawer.renderContents(data);
        } else {
          window.location.reload();
        }
      })
      .catch(function () {
        btn.disabled = false;
        btn.querySelector('.lp-crosssell__add-text').hidden = false;
        btn.querySelector('.lp-crosssell__add-loading').hidden = true;
      });
  });
})();
