document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toast = $('#toast');
  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  // Icons
  if (window.lucide) lucide.createIcons();

  // Header, mobile navigation and active section
  const header = $('.site-header');
  const nav = $('#mainNav');
  const menuBtn = $('#mobileMenuBtn');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.innerHTML = open ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
    if (window.lucide) lucide.createIcons();
  });
  $$('.nav-link, .nav-book').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.innerHTML = '<i data-lucide="menu"></i>';
    if (window.lucide) lucide.createIcons();
  }));

  const sections = $$('main section[id]');
  const navLinks = $$('.nav-link');
  const backTop = $('#backToTop');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 20);
    backTop.classList.toggle('show', window.scrollY > 500);
    let current = 'home';
    sections.forEach(section => {
      if (window.scrollY >= section.offsetTop - 160) current = section.id;
    });
    navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${current}`));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Theme switch; saved locally in this browser
  const themeToggle = $('#themeToggle');
  if (localStorage.getItem('brew-theme') === 'dark') document.body.classList.add('dark-mode');
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('brew-theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
    showToast(document.body.classList.contains('dark-mode') ? 'Night mode is on.' : 'Light mode is on.');
  });

  // Menu filters and live search
  let activeFilter = 'all';
  const cards = $$('.menu-card');
  const searchInput = $('#menuSearch');
  function filterMenu() {
    const query = searchInput.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const categoryMatch = activeFilter === 'all' || card.dataset.category === activeFilter;
      const textMatch = card.dataset.name.includes(query) || card.textContent.toLowerCase().includes(query);
      const show = categoryMatch && textMatch;
      card.hidden = !show;
      if (show) visible++;
    });
    $('#menuEmpty').hidden = visible !== 0;
  }
  $$('.filter-btn').forEach(button => button.addEventListener('click', () => {
    $$('.filter-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    activeFilter = button.dataset.filter;
    filterMenu();
  }));
  searchInput.addEventListener('input', filterMenu);

  // Cart drawer and cart state
  const cart = [];
  const drawer = $('#cartDrawer');
  const overlay = $('#cartOverlay');
  const cartItems = $('#cartItems');
  function openCart() {
    drawer.classList.add('open'); overlay.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    drawer.classList.remove('open'); overlay.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  $('#cartOpen').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCart(); });
  $('#continueShopping').addEventListener('click', () => { closeCart(); $('#menu').scrollIntoView({ behavior: 'smooth' }); });

  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    $('#cartCount').textContent = count;
    $('#drawerCount').textContent = `(${count})`;
    $('#cartTotal').textContent = `₹${total.toLocaleString('en-IN')}`;
    if (!cart.length) {
      cartItems.innerHTML = '<div class="cart-empty"><i data-lucide="shopping-bag"></i><h4>Your bag is taking a nap.</h4><p>Add a little something from our menu.</p><button class="text-link" id="continueShopping">Explore the menu →</button></div>';
      $('#continueShopping').addEventListener('click', () => { closeCart(); $('#menu').scrollIntoView({ behavior: 'smooth' }); });
    } else {
      cartItems.innerHTML = cart.map((item, index) => `
        <div class="cart-row">
          <div><h4>${item.name}</h4><small>₹${item.price} each</small></div>
          <div class="cart-row-right"><strong>₹${(item.price * item.qty).toLocaleString('en-IN')}</strong>
            <div class="qty-control"><button data-action="minus" data-index="${index}" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button data-action="plus" data-index="${index}" aria-label="Increase quantity">+</button></div>
          </div>
        </div>`).join('');
    }
    if (window.lucide) lucide.createIcons();
  }
  function addToCart(name, price) {
    const existing = cart.find(item => item.name === name);
    if (existing) existing.qty++;
    else cart.push({ name, price, qty: 1 });
    renderCart();
    showToast(`${name} added to your bag.`);
  }
  $$('.quick-add').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.name, Number(button.dataset.price))));
  cartItems.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const item = cart[Number(button.dataset.index)];
    if (button.dataset.action === 'plus') item.qty++;
    if (button.dataset.action === 'minus') item.qty--;
    if (item.qty <= 0) cart.splice(Number(button.dataset.index), 1);
    renderCart();
  });
  $('#checkoutBtn').addEventListener('click', () => {
    if (!cart.length) return showToast('Your bag is empty — add something first.');
    showToast('Thanks! Connect a checkout service to accept real orders.');
  });
  renderCart();

  // Reviews carousel
  let reviewIndex = 0;
  const reviewTrack = $('#reviewTrack');
  const reviewCards = $$('.review-card');
  const dots = $$('#reviewDots button');
  function moveReviews(index) {
    const visible = window.innerWidth <= 560 ? 1 : window.innerWidth <= 800 ? 2 : 3;
    const maxIndex = Math.max(0, reviewCards.length - visible);
    reviewIndex = Math.max(0, Math.min(index, maxIndex));
    const cardWidth = reviewCards[0].getBoundingClientRect().width + 18;
    reviewTrack.style.transform = `translateX(-${reviewIndex * cardWidth}px)`;
    dots.forEach((dot, i) => dot.classList.toggle('active', i === reviewIndex));
  }
  $('#reviewNext').addEventListener('click', () => moveReviews(reviewIndex + 1));
  $('#reviewPrev').addEventListener('click', () => moveReviews(reviewIndex - 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => moveReviews(i)));
  window.addEventListener('resize', () => moveReviews(reviewIndex));

  // Reservation form: front-end validation and demo confirmation
  const dateInput = $('#bookingDate');
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  dateInput.min = localToday;
  $('#bookingForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const data = new FormData(event.currentTarget);
    showToast(`Thanks, ${data.get('name')}! Your table request is ready to be connected.`);
    event.currentTarget.reset();
    dateInput.min = localToday;
  });

  // Newsletter demo
  $('#newsletterForm').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('#newsletterEmail').value.trim();
    if (!email) return;
    showToast('You’re on the list. See you in your inbox!');
    event.currentTarget.reset();
  });

  $('#year').textContent = new Date().getFullYear();

  // Scroll reveal
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(element => revealObserver.observe(element));
});
