### `convertKeysToSnakeCase()`
Рекурсивно обходить масиви та вкладені об’єкти (за винятком екземплярів `Date`), перетворюючи кожен ключ із клієнтського `camelCase` у серверний `snake_case` за допомогою `Object.entries()`, `.map()` та `Object.fromEntries()`.

```javascript
function convertKeysToSnakeCase(data) {
  if (Array.isArray(data)) {
    return data.map(item => convertKeysToSnakeCase(item));
  }

  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value)
      ])
    );
  }

  return data;
}
```

### `deepFreeze()`
Рекурсивно заморожує сам об’єкт і всі його вкладені об’єкти та масиви через `Object.getOwnPropertyNames()` і `Object.freeze()`. На відміну від поверхневого `Object.freeze()`, це унеможливлює зміну навіть глибоких властивостей DTO (`customer.full_name`, `items[0].quantity`).

```javascript
function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }

  const propNames = Object.getOwnPropertyNames(targetObject);

  for (const name of propNames) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return Object.freeze(targetObject);
}
```

### `buildOrderDTO()`
Ізолює вхідний кошик через `structuredClone()`, деструктуризує поля форми з аліасами й дефолтними значеннями, виконує санітизацію та перевірку методу оплати за замороженим білим списком, нормалізує товари, видаляє необов’язкові `null`-поля на верхньому рівні, конвертує ключі у `snake_case` та повертає глибоко заморожений DTO.

```javascript
buildOrderDTO(rawFormData, rawCartItems) {
  const safeCart = structuredClone(rawCartItems);

  if (!Array.isArray(safeCart) || safeCart.length === 0) {
    throw new Error('Неможливо оформити порожнє замовлення!');
  }

  const {
    client_name: rawName = '',
    client_phone: rawPhone = '',
    client_email: rawEmail = '',
    delivery_city: rawCity = '',
    delivery_branch: rawBranch = '',
    payment_type: rawPayment = 'card_online',
    order_comment: rawComment = '',
    promo_code: rawPromo = ''
  } = rawFormData || {};

  const cleanCustomer = {
    fullName: rawName.trim(),
    phone: rawPhone.replace(/[^\d+]/g, '').trim(),
    email: rawEmail.trim().toLowerCase()
  };

  if (!cleanCustomer.fullName || cleanCustomer.phone.length < 10) {
    throw new Error('Перевірте коректність імені та номера телефону!');
  }

  const paymentMethod = this.allowedPaymentMethods.includes(rawPayment)
    ? rawPayment
    : 'card_online';

  const cleanItems = safeCart.map(({ id, quantity = 1, price }) => {
    const parsedQty = Number.parseInt(quantity, 10);
    const parsedPrice = Number.parseFloat(price);

    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      throw new Error(`Некоректна кількість товару з ID ${id}`);
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      throw new Error(`Некоректна ціна товару з ID ${id}`); }  return { productId: id, quantity: parsedQty, clientUnitCost: Number(parsedPrice.toFixed(2)) }; });  const parsedBranch = Number.parseInt(rawBranch, 10); const clientOrderObject = { customer: cleanCustomer, delivery: { city: rawCity.trim(), branchId: Number.isInteger(parsedBranch) && parsedBranch > 0 ? parsedBranch : null }, paymentMethod, comment: rawComment.trim() \vert{}\vert{} null, promoCode: rawPromo.trim() ? rawPromo.trim().toUpperCase() : null, items: cleanItems, currency: this.currency, clientTimestamp: new Date().toISOString() };  const sanitizedOrder = Object.fromEntries( Object.entries(clientOrderObject).filter(([_, value]) => value !== null) );  const serverPayloadDTO = convertKeysToSnakeCase(sanitizedOrder); return deepFreeze(serverPayloadDTO); } ```  ### Обробник відправки форми (`submit`) Збирає поля через `FormData` та `Object.fromEntries()`, запускає клієнтську валідацію, формує DTO й конфігурацію запиту через `OrderProcessingService`, виводить форматований JSON у панель прев’ю та безпечно розбирає тестову відповідь сервера.  ```javascript orderForm.addEventListener('submit', (event) => { event.preventDefault();  const formData = Object.fromEntries(new FormData(orderForm).entries());  const cleanName = (formData.client_name \vert{}\vert{} '').trim().replace(/\s+/g, ' '); const cleanPhone = (formData.client_phone \vert{}\vert{} '').replaceAll(/[\s\(\)\-]/g, ''); const cleanEmail = (formData.client_email \vert{}\vert{} '').trim().toLowerCase();  if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) return;  try { const orderDTO = orderService.buildOrderDTO(formData, cart); const requestConfig = orderService.prepareRequestPayload(orderDTO); const formattedJson = JSON.stringify(orderDTO, null, 2);  console.log('ЛР №18 — Заморожений DTO:', orderDTO); console.log('ЛР №18 — Payload для fetch():', requestConfig);  if (dtoPreviewOutput) { dtoPreviewOutput.textContent = formattedJson; }  const mockServerResponse = { success: true, status: 201, data: { order_id: `ORD-${Date.now()}`,
        created_at: new Date().toISOString()
      }
    };

    const result = orderService.parseServerResponse(mockServerResponse);

    if (result.success) {
      alert(result.confirmationMessage);
      cart = [];
      saveCartToStorage();
      updateUI();
      sessionStorage.removeItem(DRAFT_ORDER_KEY);
      orderForm.reset();
    } else {
      alert(result.error);
    }
  } catch (error) {
    console.error('Помилка підготовки замовлення:', error.message);
    alert(error.message);
  }
});
```

## 3. Відповіді на контрольні запитання

1. У стеку (`Stack`) зберігаються примітиви та посилання (адреси), а самі об’єкти й масиви розміщуються в купі (`Heap`). Оператор `===` для об’єктів порівнює не їхній вміст, а посилання в пам’яті; два окремо створені об’єкти мають різні адреси, тому `===` повертає `false`.

2. Ключове слово `const` фіксує лише саме посилання у змінній `obj`, але не вміст об’єкта в купі. `Object.freeze()` заморожує тільки верхній рівень властивостей (вкладені об’єкти залишаються змінними), тоді як `deepFreeze()` рекурсивно заморожує всі рівні вкладеності.

3. Поверхневого достатньо для «пласких» об’єктів лише з примітивами. Якщо всередині є вкладені об’єкти або масиви, які планується змінювати (наприклад, `cart` чи `customer.address`), необхідне глибоке копіювання, інакше зміна зачепить оригінал через спільне посилання.

4. JSON-підхід перетворює `Date` на рядок, видаляє властивості зі значенням `undefined` і функції та падає на циклічних посиланнях. Нативна функція `structuredClone()` повністю ізолює вкладені структури, зберігає типи `Date`, `Map`, `Set`, `RegExp`, ключі з `undefined` і коректно обробляє циклічні посилання.

5. Об’єкти не мають вбудованих методів трансформації й фільтрації, як у масивів. `Object.entries()` перетворює об’єкт на масив пар `[key, value]`, далі `.filter()`/`.map()` очищають або змінюють ключі й значення (як у видаленні `null`-полів та конвертації в `snake_case`), а `Object.fromEntries()` збирає масив назад у новий об’єкт.

6. Замість довгого списку позиційних параметрів у функцію або конструктор передається один об’єкт налаштувань, який деструктуризується зі значеннями за замовчуванням — аргументи можна передавати в будь-якому порядку або пропускати. Завершальне `= {}` запобігає помилці `TypeError`, якщо функцію викликати взагалі без аргументів.

7. DTO (Data Transfer Object) — це структурований об’єкт передачі даних між шарами або між фронтендом і бекендом. Видалення зайвих UI-полів зменшує трафік і прибирає сміття, санітизація й приведення типів захищають від некоректних записів у БД, а `snake_case` відповідає поширеним конвенціям REST API.

8. `Object.hasOwn()` перевіряє лише власні властивості об’єкта і не падає на об’єктах без прототипу (`Object.create(null)`), на відміну від `obj.hasOwnProperty()`. Оператор `?.` безпечно повертає `undefined` замість `TypeError`, якщо проміжної властивості немає, а `??` підставляє запасне значення лише для `null` або `undefined` (не зачіпаючи `0`, `false` чи `''`).