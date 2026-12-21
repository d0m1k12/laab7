### Підключення CDN-бібліотек у `index.html`
CSS-файли сторонніх бібліотек підключені у `<head>` перед власним `style.css`, щоб CSS-змінні світлої та темної тем могли перевизначати стандартне оформлення плагінів. JS-файли підключені перед локальними скриптами `orderService.js`, `uiPlugins.js` та `main.js`, а версії Swiper, AOS і Lucide явно зафіксовані в URL.

```html
<!-- У <head>, до власного style.css -->
<link rel="stylesheet" href="[https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css](https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css)">
<link rel="stylesheet" href="[https://unpkg.com/aos@2.3.4/dist/aos.css](https://unpkg.com/aos@2.3.4/dist/aos.css)">
<link rel="stylesheet" href="[https://cdn.jsdelivr.net/npm/toastify-js/src/toastify.min.css](https://cdn.jsdelivr.net/npm/toastify-js/src/toastify.min.css)">
<link rel="stylesheet" href="./style.css">

<!-- Перед </body>, до локальних скриптів -->
<script src="[https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js](https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js)"></script>
<script src="[https://unpkg.com/aos@2.3.4/dist/aos.js](https://unpkg.com/aos@2.3.4/dist/aos.js)"></script>
<script src="[https://cdn.jsdelivr.net/npm/toastify-js](https://cdn.jsdelivr.net/npm/toastify-js)"></script>
<script src="[https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js](https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js)"></script>

<script src="./assets/js/orderService.js"></script>
<script src="./assets/js/uiPlugins.js"></script>
<script src="./assets/js/main.js"></script>
```

### `initPromoSlider()` (`assets/js/uiPlugins.js`)
Перевіряє наявність контейнера `#promoSwiper` і глобального об’єкта `window.Swiper`, після чого ініціалізує слайдер із нескінченним циклом, автопрокруткою з паузою при наведенні, пагінацією, стрілками навігації та адаптивними брейкпоінтами (`1 → 2 → 3` слайди).

```javascript
function initPromoSlider() {
  const sliderEl = document.getElementById('promoSwiper');
  if (!sliderEl || typeof window.Swiper === 'undefined') {
    console.warn('ЛР №19: Swiper не завантажено або елемент #promoSwiper відсутній.');
    return null;
  }

  return new window.Swiper('#promoSwiper', {
    slidesPerView: 1,
    spaceBetween: 16,
    loop: true,
    autoplay: {
      delay: 4000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true
    },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev'
    },
    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 20 },
      1024: { slidesPerView: 3, spaceBetween: 24 }
    }
  });
}
```

### `refreshIcons()` (`assets/js/uiPlugins.js`)
Безпечно викликає `lucide.createIcons()` для заміни елементів `<i data-lucide="...">` на векторні `<svg>`. Викликається як при старті сторінки, так і після кожного динамічного оновлення карток товарів, кошика, зони «Улюблене» й перемикання теми.

```javascript
function refreshIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
```

### `showToast()` (`assets/js/uiPlugins.js`)
Обгортка над `Toastify.js`, яка показує неблокуючі сповіщення типів `success`, `error` та `info` замість стандартних `alert()`. Якщо CDN недоступний, виконується fallback-виведення у консоль.

```javascript
function showToast(message, type = 'info') {
  if (typeof window.Toastify !== 'function') {
    console.log(`[Toast ${type}]:`, message);
    return;
  }

  const backgroundByType = {
    success: 'linear-gradient(135deg, #16a34a, #15803d)',
    error: 'linear-gradient(135deg, #dc2626, #b91c1c)',
    info: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
  };

  window.Toastify({
    text: message,
    duration: 3200,
    close: true,
    gravity: 'top',
    position: 'right',
    stopOnFocus: true,
    className: 'techshop-toast',
    style: {
      background: backgroundByType[type] || backgroundByType.info,
      borderRadius: '8px',
      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.18)',
      fontSize: '14px'
    }
  }).showToast();
}
```

## 3. Відповіді на контрольні запитання

1. CDN (Content Delivery Network) — це розподілена мережа серверів, що віддає статичні файли з найближчого до користувача вузла. Переваги: висока швидкість кешування у браузері та відсутність навантаження на власний сервер і потреби у збірці. Ризики: залежність від доступності стороннього сервісу, відсутність роботи в офлайні та ризик підміни коду при компрометації CDN.

2. Використання `@latest` може автоматично підвантажити нове мажорне оновлення зі зворотньо несумісними змінами API або стилів і зламати сайт без правок у власному коді. Фіксована версія гарантує стабільну й відтворювану поведінку інтерфейсу.

3. `integrity` (Subresource Integrity) містить криптографічний хеш очікуваного файлу: браузер порівнює його із завантаженим ресурсом і блокує виконання, якщо файл був змінений на CDN. `crossorigin="anonymous"` потрібен, щоб браузер виконав CORS-запит без передачі облікових даних і зміг перевірити хеш та отримати коректні дані про помилки.

4. У CSS діє каскад: правила, підключені пізніше, перевизначають попередні з однаковою специфічністю — тому `style.css` має йти після CDN-стилів, щоб налаштувати теми. Скрипти виконуються послідовно: глобальні об’єкти `Swiper`, `AOS`, `Toastify` та `lucide` мають бути визначені до запуску локального коду.

5. `innerHTML` створює нові вузли вже після початкової ініціалізації бібліотек: нові теги `<i data-lucide="...">` не перетворяться на `<svg>` самі, а AOS не знатиме координат нових карток із `data-aos` без виклику `AOS.refresh()`.

6. Якщо CDN заблокований провайдером, розширенням браузера чи відсутнім інтернетом, прямий виклик `new Swiper()` або `AOS.init()` кине `ReferenceError` і зупинить виконання всього скрипта. Перевірка забезпечує плавну деградацію: візуальні ефекти просто пропускаються, а каталог, кошик і замовлення продовжують працювати.

7. CDN зручний для прототипів, лендінгів, навчальних і невеликих проєктів без збірки. У великих продакшн-застосунках краще переходити на `npm` + збирач (Vite, Webpack тощо), щоб мати контроль версій у `package-lock.json`, мінімізацію, tree-shaking, TypeScript-типи та незалежність від сторонніх доменів.