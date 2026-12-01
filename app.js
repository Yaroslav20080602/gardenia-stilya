const home = document.querySelector('#home');
const catalogue = document.querySelector('#catalogue');
const menu = document.querySelector('#menu');
const detail = document.querySelector('#detail');
const products = document.querySelector('#products');
const more = document.querySelector('#more');
const seasonTitle = document.querySelector('#season-title');
const seasonNames = {demi: 'Демисезонные модели', winter: 'Зимние модели'};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const pageSize = 32;
let season = '';
let entries = [];
let visibleCount = 0;
let activeProduct = '';
let opener = null;

function priceMarkup(item) {
  const previousPrice = money(item.price * 1.5);
  const currentPrice = money(item.price);
  return `<span class="price"><del aria-label="Прежняя цена ${previousPrice}">${previousPrice}</del><strong aria-label="Текущая цена ${currentPrice}">${currentPrice}</strong></span>`;
}

function appendProducts() {
  const nextCount = Math.min(visibleCount + pageSize, entries.length);
  const html = entries.slice(visibleCount, nextCount).map(item => `
    <a class="product" id="${item.id}" href="#${season}/${item.id}">
      <img src="assets/${item.id}-sm.webp" alt="" width="530" height="680" loading="lazy" decoding="async">
      <span class="product-meta">
        <span class="product-name">${item.name}</span>
        ${priceMarkup(item)}
      </span>
    </a>`).join('');
  products.insertAdjacentHTML('beforeend', html);
  visibleCount = nextCount;
  document.querySelector('#count').textContent = `Показано ${visibleCount} из ${entries.length}`;
  more.hidden = visibleCount === entries.length;
}

function showSeason(nextSeason) {
  if (nextSeason === season) return;
  home.hidden = true;
  catalogue.hidden = false;
  season = nextSeason;
  entries = window.catalog[season].slice().sort((a,b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  seasonTitle.textContent = seasonNames[season];
  document.querySelectorAll('.season-links a').forEach(link => {
    if (link.hash === '#' + season) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  visibleCount = 0;
  products.replaceChildren();
  appendProducts();
  window.scrollTo({top: 0, behavior: 'instant'});
}

function describeModel(name) {
  const visibleDetails = [
    [/стёган/i, 'Стёжка задаёт рисунок поверхности и подчёркивает линии кроя.'],
    [/пояс/i, 'Пояс позволяет подчеркнуть талию.'],
    [/капюшон/i, 'Капюшон обрамляет линию воротника.'],
    [/лацкан/i, 'Лацканы формируют открытый вырез.'],
    [/рисун|принт|клетк|градиент/i, 'Рисунок и переходы оттенков выделяют фактуру модели.'],
    [/три четверти/i, 'Укороченный рукав оставляет запястье открытым.'],
    [/стойк/i, 'Воротник-стойка оформляет линию горловины.'],
    [/отделк|вставк|манжет/i, 'Отделка выделяет детали кроя.'],
    [/карман/i, 'Карманы расположены спереди.']
  ];
  return visibleDetails.filter(([pattern]) => pattern.test(name)).map(([,text]) => text).slice(0,2).join(' ');
}

function showProduct(item) {
  if (activeProduct === item.id && detail.open) return;
  const description = item.desc || describeModel(item.name);
  document.querySelector('#detail-content').innerHTML = `
    <div class="detail-photo"><img src="assets/${item.id}.webp" alt="${item.name}"></div>
    <div class="detail-copy">
      <p class="detail-season">${seasonNames[season]}</p>
      <h2 id="product-title">${item.name}</h2>
      <p class="sku">${item.featured ? 'Арт. ' + item.sku : 'Модель ' + item.sku.slice(3)}</p>
      ${priceMarkup(item)}
      ${description ? `<p>${description}</p>` : ''}
      <section class="product-fact">
        <h3>Состав${item.draftComposition ? ' <span class="composition-note">предварительно</span>' : ''}</h3>
        <p>${item.composition}</p>
      </section>
      ${item.country ? `<details><summary>Страна производства</summary><p>${item.country}</p></details>` : ''}
      <section class="product-fact">
        <h3>Размерная сетка</h3>
        <p>Финские размеры от 1 до 17. Все размеры в наличии.</p>
      </section>
      ${item.care ? `<details><summary>Уход</summary><p>${item.care}</p></details>` : ''}
      ${item.featured ? '<p class="sku">Соответствие фото артикулу можно уточнить в магазине.</p>' : ''}
    </div>`;
  activeProduct = item.id;
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
}

function closeProduct() {
  if (!detail.open) return;
  if (history.state?.productFromCatalog) history.back();
  else location.replace('#' + season);
}

function renderRoute() {
  const [view, id] = location.hash.slice(1).split('/');
  if (menu.open) menu.close();
  if (Object.hasOwn(seasonNames, view)) {
    showSeason(view);
    const item = id && entries.find(product => product.id === id);
    if (item) {
      showProduct(item);
      return;
    }
  } else if (view !== 'contacts' || !season) {
    const fromCatalogue = Boolean(season);
    season = '';
    home.hidden = false;
    catalogue.hidden = true;
    if (view === 'story') {
      requestAnimationFrame(() => document.querySelector('#story').scrollIntoView());
    } else if (view !== 'contacts' && (fromCatalogue || view === 'home')) {
      window.scrollTo({top: 0, behavior: fromCatalogue ? 'instant' : 'smooth'});
      if (fromCatalogue) playOpening();
    }
  }
  if (view === 'contacts') requestAnimationFrame(() => document.querySelector('#contacts').scrollIntoView());
  if (detail.open) {
    activeProduct = '';
    detail.close();
    opener?.focus({preventScroll: true});
    opener = null;
  }
}

menu.querySelector('.close-button').onclick = () => menu.close();
document.querySelector('.menu-button').onclick = () => { dismissOpening(); menu.showModal(); };
menu.addEventListener('click', event => {
  if (event.target.tagName === 'A' || event.target === menu && event.clientX > menu.getBoundingClientRect().right) menu.close();
});
detail.querySelector('.close-button').onclick = closeProduct;
detail.addEventListener('cancel', event => { event.preventDefault(); closeProduct(); });
detail.addEventListener('click', event => { if (event.target === detail) closeProduct(); });
products.addEventListener('click', event => {
  const link = event.target.closest('.product');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  opener = link;
  history.pushState({productFromCatalog: true}, '', link.hash);
  renderRoute();
});
more.onclick = () => {
  const firstNew = visibleCount;
  appendProducts();
  products.children[firstNew]?.focus();
};
window.addEventListener('hashchange', renderRoute);
window.addEventListener('popstate', renderRoute);

const carousel = document.querySelector('.carousel');
const dots = carousel.querySelector('.dots');
const frames = carousel.querySelector('.frames');
const opening = document.querySelector('.opening');
const photoCount = 7;
const rotateDelay = 5200;
let index = 0;
let animation = [];
let autoplay;
let openingTimer;
let pointerStart;
let manuallyControlled = false;

for (let number = 1; number <= photoCount; number++) {
  frames.insertAdjacentHTML('beforeend', `<div class="frame${number === 1 ? ' is-active' : ''}" aria-hidden="${number !== 1}"><picture>
    <source media="(max-width:650px)" srcset="assets/hero-${number}-sm.webp">
    <img src="assets/hero-${number}.webp" alt="Женская верхняя одежда, образ ${number}" ${number === 1 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false">
  </picture></div>`);
  dots.insertAdjacentHTML('beforeend', `<button type="button" aria-label="Фотография ${number}" aria-current="${number === 1}"></button>`);
}
function dismissOpening() {
  clearTimeout(openingTimer);
  opening.classList.add('dismissed');
}

function playOpening() {
  if (reducedMotion.matches) {
    dismissOpening();
    return;
  }
  clearTimeout(openingTimer);
  opening.classList.remove('dismissed');
  openingTimer = window.setTimeout(dismissOpening, 1400);
}
function goTo(next, direction, manual = false) {
  dismissOpening();
  if (manual) {
    manuallyControlled = true;
    clearInterval(autoplay);
  }
  if (next === index) return;
  animation.forEach(item => item.cancel());
  frames.querySelectorAll('.is-moving').forEach(frame => frame.classList.remove('is-moving'));
  const outgoing = frames.children[index];
  const incoming = frames.children[next];
  outgoing.classList.remove('is-active');
  outgoing.setAttribute('aria-hidden', 'true');
  incoming.classList.add('is-active');
  incoming.setAttribute('aria-hidden', 'false');
  dots.children[index].setAttribute('aria-current','false');
  dots.children[next].setAttribute('aria-current','true');
  index = next;
  carousel.querySelector('.slide-number').value = `${String(next + 1).padStart(2, '0')} / 07`;
  if (reducedMotion.matches) return;
  outgoing.classList.add('is-moving');
  const options = {duration: 570, easing: 'cubic-bezier(.27,.73,.28,1)'};
  const exit = outgoing.animate([{transform:'translateX(0)'},{transform:`translateX(${-direction * 100}%)`}], options);
  const enter = incoming.animate([{transform:`translateX(${direction * 100}%)`},{transform:'translateX(0)'}], options);
  exit.onfinish = () => outgoing.classList.remove('is-moving');
  animation = [exit, enter];
}
function step(direction, manual = true) {
  goTo((index + direction + photoCount) % photoCount, direction, manual);
}
carousel.querySelector('.next').onclick = () => step(1);
carousel.querySelector('.prev').onclick = () => step(-1);
Array.from(dots.children).forEach((button, next) => {
  button.onclick = () => goTo(next, next < index ? -1 : 1, true);
});
carousel.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  step(event.key === 'ArrowRight' ? 1 : -1);
});
carousel.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  dismissOpening();
  pointerStart = {x: event.clientX, y: event.clientY, id: event.pointerId};
  carousel.setPointerCapture(event.pointerId);
});
carousel.addEventListener('pointerup', event => {
  if (pointerStart?.id !== event.pointerId) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.25) step(dx < 0 ? 1 : -1);
});
carousel.addEventListener('pointercancel', () => { pointerStart = null; });
if (!reducedMotion.matches && !manuallyControlled) {
  autoplay = window.setInterval(() => {
    if (!reducedMotion.matches && !home.hidden && !document.hidden && !menu.open && opening.classList.contains('dismissed') && !carousel.contains(document.activeElement)) {
      const bounds = carousel.getBoundingClientRect();
      if (bounds.bottom > 120 && bounds.top < innerHeight - 100) step(1, false);
    }
  }, rotateDelay);
}
renderRoute();
if (!location.hash || location.hash === '#home') playOpening();
else dismissOpening();
