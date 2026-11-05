const CART_STORAGE_KEY = 'techshop_cart';
const FAVORITES_STORAGE_KEY = 'techshop_favorites';
const DRAFT_ORDER_KEY = 'techshop_order_draft';
const THEME_STORAGE_KEY = 'techshop_theme';

function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) return [];
  try {
    const parsedCart = JSON.parse(rawData);
    if (Array.isArray(parsedCart)) return parsedCart;
    return [];
  } catch (error) {
    console.error('Помилка парсингу кошика з localStorage:', error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error('Помилка збереження кошика в Web Storage:', error);
  }
}

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return rawData ? JSON.parse(rawData) : [];
  } catch (error) {
    console.error('Помилка завантаження Favorites:', error);
    return [];
  }
}

function saveFavoritesToStorage() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

let globalStoreProducts = [];

let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();

const container = document.querySelector(".products-grid");
const loader = document.getElementById("loader");

async function fetchProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products?limit=8");

    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    const realProducts = await response.json();
    
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    throw error;
  }
}

function renderProducts(products) {
  if (!container) return;
  if (!products || products.length === 0) {
    container.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
    return;
  }

  container.innerHTML = products.map((product) => `
      <div class="product-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}" class="product-img" draggable="false">
          <h3 class="product-title">${product.title}</h3>
          <p class="product-desc">${product.description}</p>
          <span class="product-price">$${product.price}</span>
          <button class="btn-buy" data-id="${product.id}">Купити</button>
      </div>
  `).join("");
}

async function initShop() { 
  if (loader) loader.classList.remove("hidden");
  if (container) container.innerHTML = "";

  try {
    const data = await fetchProducts();

    globalStoreProducts = data;
    
    if (loader) loader.classList.add("hidden");

    renderProducts(globalStoreProducts);

    renderFavoritesZone();

  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

initShop();

const searchInput = document.getElementById('searchInput');
const searchResultCount = document.getElementById('searchResultCount');

if (searchInput) {
  searchInput.addEventListener('input', (event) => {
    const searchQuery = event.target.value.trim().toLowerCase();
    
    const matchedProducts = globalStoreProducts.filter(product => {
      return product.title.toLowerCase().includes(searchQuery);
    });

    if (searchQuery.length > 0) {
      searchResultCount.textContent = `Знайдено товарів: ${matchedProducts.length}`;
    } else {
      searchResultCount.textContent = '';
    }

    renderProducts(matchedProducts);
  });
}

if (container) {
  container.addEventListener("click", function (event) {
    if (event.target.classList.contains("btn-buy")) {
      const productId = parseInt(event.target.dataset.id);
      const selectedProduct = globalStoreProducts.find(p => p.id === productId);
      if (selectedProduct) {
        addToCart(selectedProduct);
      }
    }
  });

  container.addEventListener("dragstart", (event) => {
    if (event.target.classList.contains("product-card")) {
      event.dataTransfer.setData("text/plain", event.target.dataset.id);
      event.target.classList.add("dragging");
    }
  });

  container.addEventListener("dragend", (event) => {
    if (event.target.classList.contains("product-card")) {
      event.target.classList.remove("dragging");
    }
  });
}

function renderFavoritesZone() {
  const favoritesZone = document.getElementById('favoritesZone');
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = '<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>';
    return;
  }

  const favoriteItems = globalStoreProducts.filter(product => favoriteProductIds.includes(product.id));

  favoritesZone.innerHTML = `
    <h4>Обрані товари (${favoriteItems.length}):</h4>
    <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">
      ${favoriteItems.map(item => `
        <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
          ${item.title.substring(0, 18)}...
          <button class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:red;">×</button>
        </span>
      `).join('')}
    </div>
  `;
}

const favoritesZone = document.getElementById("favoritesZone");
if (favoritesZone) {
  favoritesZone.addEventListener("dragover", (event) => {
    event.preventDefault(); 
    favoritesZone.classList.add("drag-over");
  });

  favoritesZone.addEventListener("dragleave", () => {
    favoritesZone.classList.remove("drag-over");
  });

  favoritesZone.addEventListener("drop", (event) => {
    event.preventDefault();
    favoritesZone.classList.remove("drag-over");

    const productId = Number(event.dataTransfer.getData("text/plain"));
    if (productId && !favoriteProductIds.includes(productId)) {
      favoriteProductIds.push(productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });

  favoritesZone.addEventListener('click', (event) => {
    if (event.target.classList.contains('btn-remove-fav')) {
      const idToRemove = Number(event.target.dataset.id);
      // Фільтруємо масив, залишаючи всі ID, крім того, який видаляємо
      favoriteProductIds = favoriteProductIds.filter(id => id !== idToRemove);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
}

function addToCart(product) {
  const existingProduct = cart.find(p => p.id === product.id);

  if (existingProduct) {
    existingProduct.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  saveCartToStorage();
  updateUI();
}

function calculateTotal() {
  return cart.reduce((total, product) => total + (product.price * product.quantity), 0);
}

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartItemsContainer || !cartTotalSum) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<p>Кошик порожній.</p>`;
    cartTotalSum.textContent = "0";
    return;
  }

  const html = cart.map(item => `
    <div class="cart-item">
      <div>
        <h4>${item.title}</h4>
        <p>$${item.price} x ${item.quantity} = <strong>$${(item.price * item.quantity).toFixed(2)}</strong></p>
      </div>
      <div class="cart-item-controls">
        <button class="btn-decrease" data-id="${item.id}">-</button>
        <span>${item.quantity}</span>
        <button class="btn-increase" data-id="${item.id}">+</button>
        <button class="btn-remove" data-id="${item.id}">Видалити</button>
      </div>
    </div>
  `).join("");

  cartItemsContainer.innerHTML = html;
  cartTotalSum.textContent = calculateTotal().toFixed(2);
}

const cartItemsContainer = document.getElementById("cartItemsContainer");
if (cartItemsContainer) {
  cartItemsContainer.addEventListener("click", function (event) {
    const id = parseInt(event.target.dataset.id);
    if (!id) return;

    const product = cart.find(p => p.id === id);
    if (!product) return;

    if (event.target.classList.contains("btn-increase")) {
      product.quantity += 1;
    } else if (event.target.classList.contains("btn-decrease")) {
      product.quantity -= 1;
      if (product.quantity <= 0) {
        cart = cart.filter(p => p.id !== id);
      }
    } else if (event.target.classList.contains("btn-remove")) {
      cart = cart.filter(p => p.id !== id);
    }

    saveCartToStorage();
    updateUI();
  });
}

function updateUI() {
  const numElement = document.getElementById("num");
  const totalElement = document.getElementById("total");

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalSum = calculateTotal();

  if (numElement) {
    numElement.textContent = totalItems;
  }

  if (totalElement) {
    totalElement.textContent = calculateTotal();
  }

  renderCartItems();
}

document.addEventListener('DOMContentLoaded', () => {
  updateUI();
});

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal() {
  if (cartOverlay) {
    cartOverlay.classList.remove("hidden");
    renderCartItems();
  }
}

function closeCartModal() {
  if (cartOverlay) {
    cartOverlay.classList.add("hidden");
  }
}

if (cartButton) {
  cartButton.addEventListener("click", openCartModal);
}

if (closeBtn) {
  closeBtn.addEventListener("click", closeCartModal);
}

if (cartOverlay) {
  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      closeCartModal();
    }
  });
}

const orderForm = document.getElementById('checkoutOrderForm');

function saveOrderFormDraft() {
  if (!orderForm) return;
  const draftData = {
    clientName: document.getElementById('clientName')?.value || '',
    clientPhone: document.getElementById('clientPhone')?.value || '',
    clientEmail: document.getElementById('clientEmail')?.value || '',
    orderPromo: document.getElementById('orderPromo')?.value || ''
  };
  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;
  try {
    const draft = JSON.parse(rawDraft);
    if (draft.clientName) document.getElementById('clientName').value = draft.clientName;
    if (draft.clientPhone) document.getElementById('clientPhone').value = draft.clientPhone;
    if (draft.clientEmail) document.getElementById('clientEmail').value = draft.clientEmail;
    if (draft.orderPromo) document.getElementById('orderPromo').value = draft.orderPromo;
  } catch (error) {
    console.error('Помилка відновлення чернетки замовлення:', error);
  }
}

if (orderForm) {

  restoreOrderFormDraft();

  orderForm.addEventListener('input', () => {
    saveOrderFormDraft();
  });
  
  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(orderForm);
    const rawName = formData.get('clientName') || '';
    const rawPhone = formData.get('clientPhone') || '';
    const rawEmail = formData.get('clientEmail') || '';
    const rawPromo = formData.get('orderPromo') || '';

    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    const cleanPhone = rawPhone.replaceAll(/[\s\(\)\-]/g, '');
    const cleanEmail = rawEmail.trim().toLowerCase();
    const cleanPromo = rawPromo.trim().toUpperCase();

    const isFormValid = validateCheckoutForm(cleanName, cleanPhone, cleanEmail);
    if (!isFormValid) return;

    completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
  });
}

function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  document.getElementById('nameError').textContent = '';
  document.getElementById('phoneError').textContent = '';
  document.getElementById('emailError').textContent = '';

  const words = name.split(' ').filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    document.getElementById('nameError').textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    isValid = false;
  }

  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    document.getElementById('phoneError').textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    isValid = false;
  }

  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    document.getElementById('emailError').textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    isValid = false;
  }

  return isValid;
}

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  const subtotal = calculateTotal();
  let discountPercent = 0;
  
  if (promo === 'SALE10') {
    discountPercent = 10;
  }

  const discountAmount = Math.round(subtotal * (discountPercent / 100));
  const finalAmount = Math.max(0, subtotal - discountAmount);

  const orderData = {
    customer: {
      name: name,
      phone: phone,
      email: email
    },
    items: cart.map(item => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      cost: Number((item.price * item.quantity).toFixed(2))
    })),
    promoCode: promo || null,
    discountAmount: discountAmount,
    totalToPay: Number(finalAmount.toFixed(2)),
    createdAt: new Date().toISOString()
  };

  console.log("Замовлення сформовано (JSON Payload):", orderData);
  alert(`Дякуємо, ${name}! Замовлення на суму $${finalAmount.toFixed(2)} успішно прийнято.`);
  
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  sessionStorage.removeItem(DRAFT_ORDER_KEY);
  updateUI();
  orderForm.reset();
  closeCartModal();
}

const themeToggleBtn = document.getElementById('themeToggleBtn');

function applyTheme(themeName) {
  const themeIcon = themeToggleBtn?.querySelector('.theme-icon');
  const themeText = themeToggleBtn?.querySelector('.theme-text');

  if (themeName === 'dark') {
    document.body.classList.add('dark-theme');
    if (themeIcon) themeIcon.textContent = '☀️';
    if (themeText) themeText.textContent = 'Світла тема';
  } else {
    document.body.classList.remove('dark-theme');
    if (themeIcon) themeIcon.textContent = '🌙';
    if (themeText) themeText.textContent = 'Темна тема';
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme) {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    const isCurrentlyDark = document.body.classList.contains('dark-theme');
    const newTheme = isCurrentlyDark ? 'light' : 'dark';

    applyTheme(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  });
}
initTheme();

window.addEventListener('storage', (event) => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadCartFromStorage();
    updateUI();
  }

  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || 'light');
  }

  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});