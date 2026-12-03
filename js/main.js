document.addEventListener('DOMContentLoaded', () => {
  // 1. Переключение темной / светлой темы через body.dark-theme
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('theme');

  if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
    if (themeToggle) themeToggle.textContent = '☀';
  }

  themeToggle?.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.textContent = isDark ? '☀' : '☾';
  });

  // 2. Корзина в шапке и добавление товаров
  const cartCountEl = document.getElementById('header-cart-count');
  let cart = JSON.parse(localStorage.getItem('meeplebox_cart') || '[]');

  const updateCartBadge = () => {
    if (cartCountEl) {
      const total = cart.reduce((sum, item) => sum + item.qty, 0);
      cartCountEl.textContent = total;
    }
  };
  updateCartBadge();

  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', () => {
      const title = btn.dataset.title;
      const price = Number(btn.dataset.price);
      const image = btn.dataset.image || '';
      const existing = cart.find(item => item.title === title);

      if (existing) {
        existing.qty += 1;
        if (image) existing.image = image;
      } else {
        cart.push({ title, price, image, qty: 1 });
      }

      localStorage.setItem('meeplebox_cart', JSON.stringify(cart));
      updateCartBadge();

      const originalText = btn.textContent;
      btn.textContent = '✓ В корзине';
      setTimeout(() => { btn.textContent = originalText; }, 1200);
    });
  });

  // 3. Модальное окно заявки
  const modal = document.getElementById('orderModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalComment = document.getElementById('modalComment');
  const modalForm = document.getElementById('modalForm');
  const modalSuccess = document.getElementById('modalSuccess');

  document.querySelectorAll('[data-open-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!modal) return;
      const subject = btn.dataset.openModal;
      if (modalTitle) modalTitle.textContent = subject;
      if (modalComment) {
        modalComment.value = subject.startsWith('Быстрый заказ:') ? subject : '';
      }
      if (modalForm) modalForm.hidden = false;
      if (modalSuccess) modalSuccess.hidden = true;
      modal.showModal();
    });
  });

  document.getElementById('closeModalBtn')?.addEventListener('click', () => modal?.close());
  document.getElementById('successCloseBtn')?.addEventListener('click', () => modal?.close());

  modalForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    modalForm.hidden = true;
    if (modalSuccess) modalSuccess.hidden = false;
  });

  // ==========================================================================
  // 4. ЛОГИКА СТРАНИЦЫ КОРЗИНЫ (cart.html)
  // ==========================================================================
  const cartItemsList = document.getElementById('cart-items-list');
  const cartEmpty = document.getElementById('cart-empty');
  const cartContent = document.getElementById('cart-content');

  if (cartItemsList && cartEmpty && cartContent) {
    const addonCheckboxes = document.querySelectorAll('.addon-checkbox');
    const deliverySelect = document.getElementById('delivery-type');
    const clearCartBtn = document.getElementById('clear-cart-btn');
    const checkoutForm = document.getElementById('checkout-form');
    const orderSuccessModal = document.getElementById('orderSuccessModal');

    const formatPrice = (num) => num.toLocaleString('ru-RU') + ' ₽';

    const recalculateTotals = () => {
      const gamesQty = cart.reduce((sum, item) => sum + item.qty, 0);
      const gamesTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

      let addonsTotal = 0;
      addonCheckboxes.forEach(cb => {
        if (cb.checked) addonsTotal += Number(cb.dataset.addonPrice);
      });

      let deliveryCost = Number(deliverySelect?.value || 0);
      if (deliveryCost > 0 && gamesTotal >= 4000) {
        deliveryCost = 0;
      }

      const grandTotal = gamesTotal + addonsTotal + deliveryCost;

      document.getElementById('summary-qty').textContent = gamesQty;
      document.getElementById('summary-games-total').textContent = formatPrice(gamesTotal);
      document.getElementById('summary-addons-total').textContent = formatPrice(addonsTotal);
      document.getElementById('summary-delivery').textContent = deliveryCost === 0 ? 'Бесплатно' : formatPrice(deliveryCost);
      document.getElementById('summary-grand-total').textContent = formatPrice(grandTotal);
    };

    const renderCart = () => {
      localStorage.setItem('meeplebox_cart', JSON.stringify(cart));
      updateCartBadge();

      if (cart.length === 0) {
        cartEmpty.hidden = false;
        cartContent.hidden = true;
        if (clearCartBtn) clearCartBtn.hidden = true;
        return;
      }

      cartEmpty.hidden = true;
      cartContent.hidden = false;
      if (clearCartBtn) clearCartBtn.hidden = false;

      cartItemsList.innerHTML = cart.map((item, index) => `
        <article class="cart-item">
          <div class="cart-item__product">
            <div class="cart-item__thumb">
              ${item.image ? `<img src="${item.image}" alt="${item.title}">` : '🎲'}
            </div>
            <div>
              <h3 class="cart-item__title">${item.title}</h3>
              <span class="cart-item__unit-price">${formatPrice(item.price)} за шт.</span>
            </div>
          </div>

          <div class="cart-item__actions">
            <div class="cart-item__qty-col">
              <div class="qty-control">
                <button type="button" data-action="dec" data-index="${index}" aria-label="Уменьшить">−</button>
                <span>${item.qty}</span>
                <button type="button" data-action="inc" data-index="${index}" aria-label="Увеличить">+</button>
              </div>
              <button type="button" class="cart-item__remove-link" data-action="remove" data-index="${index}">Удалить</button>
            </div>
            <span class="cart-item__total">${formatPrice(item.price * item.qty)}</span>
          </div>
        </article>
      `).join('');

      recalculateTotals();
    };

    cartItemsList.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;

      const index = Number(btn.dataset.index);
      const action = btn.dataset.action;

      if (action === 'inc') cart[index].qty += 1;
      if (action === 'dec') {
        cart[index].qty -= 1;
        if (cart[index].qty <= 0) cart.splice(index, 1);
      }
      if (action === 'remove') cart.splice(index, 1);

      renderCart();
    });

    addonCheckboxes.forEach(cb => cb.addEventListener('change', recalculateTotals));
    deliverySelect?.addEventListener('change', recalculateTotals);

    clearCartBtn?.addEventListener('click', () => {
      cart = [];
      localStorage.removeItem('meeplebox_cart');
      renderCart();
    });

    checkoutForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const totalText = document.getElementById('summary-grand-total').textContent;
      document.getElementById('orderSuccessText').textContent =
        `Заказ на сумму ${totalText} успешно оформлен! Мы уже проверяем комплектацию и скоро свяжемся с вами.`;
      cart = [];
      localStorage.removeItem('meeplebox_cart');
      renderCart();
      orderSuccessModal?.showModal();
    });

    document.getElementById('closeOrderSuccessBtn')?.addEventListener('click', () => {
      orderSuccessModal?.close();
    });

    renderCart();
  }

  // 5. Плавающая кнопка «Наверх»
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        scrollTopBtn.classList.add('is-visible');
      } else {
        scrollTopBtn.classList.remove('is-visible');
      }
    }, { passive: true });

    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
});

  // ==========================================================================
  // 6. ФИЛЬТРАЦИЯ И СОРТИРОВКА В КАТАЛОГЕ (catalog.html)
  // ==========================================================================
  const catalogGrid = document.getElementById('catalog-grid');
  if (catalogGrid) {
    const cards = Array.from(catalogGrid.querySelectorAll('.product-card'));
    const searchInput = document.getElementById('filter-search');
    const genreSelect = document.getElementById('filter-genre');
    const playersSelect = document.getElementById('filter-players');
    const difficultySelect = document.getElementById('filter-difficulty');
    const sortSelect = document.getElementById('filter-sort');
    const foundCountEl = document.getElementById('catalog-found-count');
    const emptyBox = document.getElementById('catalog-empty');

    const applyCatalogFilters = () => {
      const query = (searchInput?.value || '').trim().toLowerCase();
      const genre = genreSelect?.value || 'all';
      const players = playersSelect?.value || 'all';
      const difficulty = difficultySelect?.value || 'all';
      const sortBy = sortSelect?.value || 'default';

      // Сортировка карточек
      const sorted = [...cards].sort((a, b) => {
        const priceA = Number(a.dataset.price);
        const priceB = Number(b.dataset.price);
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        return cards.indexOf(a) - cards.indexOf(b);
      });

      let visibleCount = 0;
      sorted.forEach(card => {
        catalogGrid.appendChild(card);

        const title = card.querySelector('.product-card__title')?.textContent.toLowerCase() || '';
        const cardPlayers = (card.dataset.players || '').split(',');

        const matchesSearch = title.includes(query);
        const matchesGenre = genre === 'all' || card.dataset.genre === genre;
        const matchesPlayers = players === 'all' || cardPlayers.includes(players);
        const matchesDifficulty = difficulty === 'all' || card.dataset.difficulty === difficulty;

        const isMatch = matchesSearch && matchesGenre && matchesPlayers && matchesDifficulty;
        card.hidden = !isMatch;
        if (isMatch) visibleCount += 1;
      });

      if (foundCountEl) foundCountEl.textContent = visibleCount;
      if (emptyBox) emptyBox.hidden = visibleCount > 0;
    };

    const resetFilters = () => {
      if (searchInput) searchInput.value = '';
      if (genreSelect) genreSelect.value = 'all';
      if (playersSelect) playersSelect.value = 'all';
      if (difficultySelect) difficultySelect.value = 'all';
      if (sortSelect) sortSelect.value = 'default';
      applyCatalogFilters();
    };

    searchInput?.addEventListener('input', applyCatalogFilters);
    genreSelect?.addEventListener('change', applyCatalogFilters);
    playersSelect?.addEventListener('change', applyCatalogFilters);
    difficultySelect?.addEventListener('change', applyCatalogFilters);
    sortSelect?.addEventListener('change', applyCatalogFilters);
    document.getElementById('reset-filters-btn')?.addEventListener('click', resetFilters);
    document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
  }


