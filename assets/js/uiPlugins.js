function refreshIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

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
      640: {
        slidesPerView: 2,
        spaceBetween: 20
      },
      1024: {
        slidesPerView: 3,
        spaceBetween: 24
      }
    }
  });
}

function initScrollAnimations() {
  if (typeof window.AOS === 'undefined') {
    console.warn('ЛР №19: бібліотеку AOS не завантажено.');
    return;
  }

  window.AOS.init({
    duration: 550,
    easing: 'ease-out-cubic',
    once: true,
    offset: 40
  });
}

function refreshScrollAnimations() {
  if (typeof window.AOS !== 'undefined' && typeof window.AOS.refresh === 'function') {
    window.AOS.refresh();
  }
}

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