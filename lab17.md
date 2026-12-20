### `readStateFromURL()`
Зчитує параметри з `window.location.search` через `URLSearchParams` та безпечно валідує кожне значення перед використанням: обрізає пробіли й довжину запиту (`MAX_QUERY_LENGTH = 50`), перевіряє `sort` за білим списком `ALLOWED_SORTS`, а `page` перетворює через `Number.parseInt()` із перевіркою на ціле додатне число.

```javascript
function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);

  const q = (params.get('q') || '').trim().slice(0, MAX_QUERY_LENGTH);
  const category = params.get('category') || CATALOG_DEFAULTS.category;

  const rawSort = params.get('sort');
  const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : CATALOG_DEFAULTS.sort;

  const rawPage = Number.parseInt(params.get('page'), 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : CATALOG_DEFAULTS.page;

  return { q, category, sort, page };
}
```

### `syncURL()`
Синхронізує адресний рядок зі станом `catalogState` без перезавантаження сторінки. Якщо URL не змінився — дублікат в історії не створюється. Для дискретних дій використовується `history.pushState()`, а для живого пошуку й нормалізації некоректної адреси — `history.replaceState()`.

```javascript
function syncURL(mode = 'push') {
  const newURL = buildCatalogURL(catalogState);
  if (newURL.href === window.location.href) return;

  const stateSnapshot = { ...catalogState };

  if (mode === 'replace') {
    history.replaceState(stateSnapshot, '', newURL);
  } else {
    history.pushState(stateSnapshot, '', newURL);
  }
}
```

### `paginateProducts()`
Обчислює загальну кількість сторінок через `Math.ceil()`, обмежує номер поточної сторінки діапазоном `[1; totalPages]` і повертає потрібний зріз масиву методом `slice()`.

```javascript
function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * perPage;
  const endIndex = startIndex + perPage;

  return {
    items: products.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    currentPage,
    startIndex
  };
}
```

### Обробник події `popstate`
Спрацьовує під час натискання кнопок браузера «Назад / Вперед». Перечитує і валідує стан із поточного URL, синхронізує поля фільтрів і оновлює вітрину без запису нового елемента в історію.

```javascript
window.addEventListener('popstate', (event) => {
  console.log('popstate → history.state:', event.state);

  catalogState = readStateFromURL();
  catalogState.category = validateCategory(catalogState.category);

  applyStateToControls();
  updateCatalog();
});
```

## 3. Відповіді на контрольні запитання

1. Фільтри, сортування та сторінка — це стан перегляду каталогу, яким зручно ділитися через посилання, зберігати в закладках і перемикати кнопками «Назад / Вперед». Кошик і тема — приватні персональні налаштування користувача, які не повинні передаватися іншим людям разом із посиланням.

2. `get()` повертає перше значення параметра (або `null`), `set()` встановлює або перезаписує параметр, `append()` додає ще одне значення до того ж ключа без видалення попереднього, а `delete()` видаляє параметр. `URLSearchParams` автоматично кодує спецсимволи (пробіли, апострофи, кирилицю) і правильно розставляє розділювачі `?` та `&`.

3. Зміна `window.location.search` ініціює повну навігацію браузера з новим HTTP-запитом та перезавантаженням DOM і JS. `history.pushState()` змінює лише URL і додає запис в історію сесії на стороні клієнта без мережевого запиту.

4. `pushState()` застосовується для дискретних переходів, до яких користувач може захотіти повернутися кнопкою «Назад» (категорія, сортування, сторінка, скидання). `replaceState()` замінює поточний запис для потокових змін (пошук) і тихої корекції некоректних параметрів, щоб не засмічувати історію браузера.

5. `popstate` генерується лише при переході по вже існуючих записах історії (кнопки «Назад / Вперед» або `history.back()`/`go()`). Під час `pushState()` вона не спрацьовує, оскільки зміну ініціює сам скрипт. Виклик `pushState()` усередині `popstate` створив би новий запис, зламавши кнопку «Вперед» і зацикливши навігацію.

6. Щоб фільтрація та сортування охоплювали весь каталог, а не лише поточну порцію з 6 товарів. Інакше користувач отримував би неповні сторінки або пропускав товари, що опинилися за межами початкового зрізу.

7. `totalPages = Math.max(1, Math.ceil(totalItems / perPage))`, `startIndex = (currentPage - 1) * perPage`, `endIndex = startIndex + perPage`. Якщо `endIndex` перевищує довжину масиву, `slice()` не викликає помилку, а повертає всі наявні елементи до кінця.

8. Тому що метод `sort()` змінює масив на місці (мутує його). Копія зберігає початковий порядок елементів у `globalStoreProducts`, щоб можна було без втрат повернутися до сортування «За замовчуванням».

9. Небезпеки: збій логіки через невалідні значення (`?sort=hack`, `?page=-5`), порожні сторінки (`?page=999`), надто довгі URL та XSS-атаки через HTML/скрипти в `q`. Захист: білий список `ALLOWED_SORTS`, перевірка категорії по реальних товарах, `Number.parseInt()` + перевірка `Number.isInteger()` і `> 0`, обмеження довжини `MAX_QUERY_LENGTH`, виведення рядка пошуку через `textContent` замість `innerHTML`.

10. Тому що нова вибірка може мати менше сторінок (наприклад, 1 замість 4), і без скидання користувач опинився б на порожній або нерелевантній сторінці.

11. `debounce` відкладає виконання колбеку на вказаний час (300 мс): кожна нова подія скидає попередній таймер (`clearTimeout`) і запускає новий (`setTimeout`). Це зменшує кількість зайвих перемальовувань каталогу і запобігає спаму викликами `replaceState()` під час набору тексту.