// Catalog row IDs mapped to images of their indoor units.
const catalogPhotos = {
  1: 'energolux-lausanne-pro',
  2: 'energolux-lausanne',
  3: 'energolux-lausanne-pro',
  4: 'energolux-glarus-dc',
  5: 'energolux-glarus-dc',
  6: 'roland-favorite-07',
  7: 'roland-favorite',
  8: 'roland-favorite',
  9: 'roland-favorite-inverter',
  10: 'roland-favorite-inverter',
  11: 'roland-favorite-inverter',
  12: 'kalashnikov-forpost',
  13: 'kalashnikov-forpost',
  14: 'kalashnikov-forpost',
  15: 'kalashnikov-forpost-inverter',
  16: 'kalashnikov-forpost-inverter',
  17: 'kalashnikov-gals',
  18: 'lessar-cool-r32',
  19: 'lessar-cool-r32',
  20: 'lessar-cool-12',
  21: 'lessar-amigo-07',
  22: 'lessar-amigo-09',
  23: 'lessar-amigo-12',
  24: 'tosot-natal',
  25: 'tosot-natal',
  26: 'tosot-natal',
  27: 'tosot-natal-inverter',
  28: 'tosot-natal-inverter',
  29: 'tosot-natal-inverter',
  30: 'quattroclima-vento-07wd',
  31: 'quattroclima-vento-09wa',
  32: 'quattroclima-vento-12wd',
  33: 'quattroclima-monsone',
  34: 'quattroclima-monsone',
  35: 'ferrum-force',
  36: 'ferrum-force',
  37: 'ferrum-force-pro',
  38: 'ferrum-force-pro-dc',
  39: 'ferrum-force-dc',
  40: 'ferrum-force-dc',
  41: 'axioma-f',
  42: 'axioma-f',
  43: 'axioma-f',
  44: 'axioma-f-inverter',
  45: 'axioma-f-inverter',
  46: 'axioma-f-inverter'
};

const brands = [...new Set(catalogRows.map(item => item.brand))];
const catalogItems = catalogRows.map(item => {
  const inverter = item.compressor === 'Инверторный';
  // В таблице обогрев указан после косой черты, вслед за охлаждением.
  const heatingRange = item.temperatures?.split('/')[1]?.trim();
  const minimum = heatingRange?.match(/^(?:от\s+)?([−+-]?\d+(?:[.,]\d+)?)/);
  return {
    ...item,
    type: inverter ? 'Инверторный' : 'On/Off',
    minHeating: minimum ? Number(minimum[1].replace('−','-').replace(',','.')) : (inverter ? -15 : -5),
    estimatedHeating: !minimum
  };
});

// Верхняя граница площади комнаты → номинал из каталога и класс мощности.
const roomBands = [
  {limit:20, nominal:20, size:'07'},
  {limit:40, nominal:25, size:'09'},
  {limit:50, nominal:35, size:'12'}
];

const filters = document.querySelector('#filters');
const sort = document.querySelector('#sort');
const products = document.querySelector('#products');
const more = document.querySelector('#more');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const card = document.querySelector('#card');
const specDialog = document.querySelector('#specifications');
const amount = new Intl.NumberFormat('ru-RU');
const heatingText = item => 'Обогрев до '+String(item.minHeating).replace('-','−')+' °C';
for (const brand of brands) filters.elements.brand.add(new Option(brand,brand));

function showSpecifications(item) {
  specDialog.querySelector('h3').textContent = item.brand;
  specDialog.querySelector('.reference').textContent = item.model;
  const list = specDialog.querySelector('dl');
  list.replaceChildren();
  const kw = value => value == null ? null : amount.format(value)+' кВт';
  const rows = [
    ['Номинальная площадь', item.area+' м²'],
    ['Компрессор', item.type],
    ['Мощность охлаждения', kw(item.cooling)],
    ['Мощность обогрева', kw(item.heating)],
    ['Потребление при охлаждении', kw(item.coolingInput)],
    ['Потребление при обогреве', kw(item.heatingInput)],
    ['Хладагент', item.refrigerant],
    ['Энергоэффективность', item.efficiency],
    ['Шум внутри / снаружи, дБ', item.noise],
    ['Температура на улице при охлаждении / обогреве, °C', item.temperatures],
    ['Гарантия', item.warranty],
    ['Wi-Fi', item.wifi],
    ['Ориентир для подбора', item.estimatedHeating ? heatingText(item)+' (уточните для модели)' : null, true],
    ['Что уточнить', item.note, true],
    ['Функции и режимы', item.features, true],
    ['Дополнительные характеристики', item.details, true]
  ];
  for (const [label,value,wide] of rows) {
    if (value == null && wide) continue;
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    if (wide) term.className = description.className = 'wide';
    term.textContent = label;
    description.textContent = value ?? 'Нет подтверждённых данных';
    list.append(term,description);
  }
  specDialog.showModal();
  specDialog.scrollTop = 0;
}

function findProducts({area,budget,brand,type,winter}) {
  const band = roomBands.find(b => b.limit === Number(area));
  return catalogItems.filter(item=>
    (!area || item.area===band?.nominal) &&
    (!budget || item.price<=Number(budget)) &&
    (!brand || item.brand===brand) &&
    (!type || item.type===type) &&
    (!winter || item.minHeating<=Number(winter))
  );
}
let matches;
function filterProducts() {
  matches = findProducts(Object.fromEntries(new FormData(filters)));
  const direction = sort.value==='high' ? -1 : 1;
  matches.sort((a,b)=>direction*(a.price-b.price));
  products.replaceChildren();
  empty.hidden = matches.length!==0;
  appendProducts();
  filters.dispatchEvent(new Event('resultschange'));
}

function appendProducts() {
  const start = products.childElementCount;
  for (const item of matches.slice(start,start+6)) {
    const entry = card.content.firstElementChild.cloneNode(true);
    entry.toggleAttribute('data-warm',item.minHeating<=-15);
    const name = item.brand+' '+item.model;
    const photo = catalogPhotos[item.id];
    const image = entry.querySelector('.showcase img');
    if (photo) image.src = 'assets/catalog/'+photo+'.webp';
    else image.remove();
    entry.querySelector('h3').textContent = item.brand;
    entry.querySelector('.model').textContent = item.model;
    entry.querySelector('.spec').textContent = item.type+' · '+item.area+' м²';
    entry.querySelector('.winter').textContent = heatingText(item)+(item.estimatedHeating ? ' (ориентир)' : '');
    const details = entry.querySelector('.specs-toggle');
    details.setAttribute('aria-label','Характеристики — '+name+', '+item.type);
    details.onclick = ()=>showSpecifications(item);
    entry.querySelector('strong').textContent = amount.format(item.price)+' ₽';
    const button = entry.querySelector('.buy .action');
    button.dataset.request = name+', '+item.type;
    button.setAttribute('aria-label',button.textContent+' — '+button.dataset.request);
    products.append(entry);
  }
  more.hidden = products.childElementCount>=matches.length;
  count.textContent = 'Показано '+products.childElementCount+' из '+matches.length;
  if (start) products.children[start].querySelector('button').focus({preventScroll:true});
}

filters.onsubmit = event=>event.preventDefault();
sort.addEventListener('change',filterProducts);
filters.addEventListener('reset',()=>{
  sort.value='low';
  requestAnimationFrame(filterProducts);
});
more.addEventListener('click',appendProducts);
filterProducts();

const serviceOptions = [
  ['Монтаж под ключ','от 12 000 ₽','Подберём место для блоков, установим кондиционер и проверим его работу. Всё необходимое для стандартного монтажа входит в стоимость.','Обсудить монтаж'],
  ['Закладка трассы','','Согласуем расположение блоков и проложим коммуникации до чистовой отделки. После ремонта установим кондиционер.','Обсудить трассу'],
  ['Обслуживание','','Если кондиционер стал шуметь или хуже охлаждает, расскажите, что изменилось. Обсудим осмотр и необходимые работы.','Записаться на сервис'],
  ['Чистка и мойка','','Вымоем внутренний и наружный блоки. Для расчёта стоимости уточним, где находится наружный блок и как к нему подойти.','Уточнить стоимость'],
  ['Заправка фреоном','','Для предварительного расчёта пришлите модель кондиционера или фотографию заводской наклейки в чат.','Обсудить заправку'],
  ['Демонтаж','','Снимем один блок или всю систему. Уточните, где установлено оборудование и нужно ли сохранить его для переезда.','Обсудить демонтаж']
];
const serviceButtons = document.querySelectorAll('.service-controls button');
const offer = document.querySelector('#offer');
const equipment = document.querySelector('.equipment');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
serviceButtons.forEach((button,index)=>{
  button.onclick = ()=>{
    if (button.getAttribute('aria-pressed')==='true') return;
    for (const item of serviceButtons) item.setAttribute('aria-pressed',String(item===button));
    const [name,fee,copy,action] = serviceOptions[index];
    offer.querySelector('h3').textContent = name;
    offer.querySelector('strong').textContent = fee;
    offer.querySelector('strong').hidden = !fee;
    offer.querySelector('p').textContent = copy;
    const request = offer.querySelector('button');
    request.textContent = action;
    request.dataset.request = name;
    equipment.style.scale = String(1+(index%3)*.055);
    if (!reduceMotion.matches) offer.animate(
      [{opacity:.42,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {duration:230,easing:'cubic-bezier(.23,1,.32,1)'}
    );
  };
});

const space = document.querySelector('#space');
const heat = document.querySelector('#heat');
const heatingChoices = climate.querySelectorAll('[name=room-winter]');
const pickerPanel = climate.querySelector('.remote');
const area = filters.elements.area;
const areaClass = () => roomBands.find(b => space.valueAsNumber <= b.limit);
const target = document.querySelector('#see-models');
const planNote = document.querySelector('#plan-note');
const capacity = document.querySelector('#capacity');

const plural = new Intl.PluralRules('ru');
function refreshRoom() {
  const proportion = (space.valueAsNumber-space.min)/(space.max-space.min);
  const metres = space.value+' м²';
  document.querySelector('#metres').textContent = metres;
  space.setAttribute('aria-valuetext',metres);
  space.style.setProperty('--fill',proportion*100+'%');
  climate.style.setProperty('--spread',(.78+proportion*.52).toFixed(2));
  climate.dataset.mode = heat.value ? 'yes' : '';
  for (const choice of heatingChoices) choice.checked = choice.value===heat.value;
  document.querySelector('#heating-note').hidden = !heat.value;
  const band = areaClass();
  const large = !band;
  if (target.hidden !== large) {
    const animate = !nativeStory && !reduceMotion.matches;
    const previousTop = animate ? pickerPanel.getBoundingClientRect().top : 0;
    target.hidden = large;
    planNote.hidden = !large;
    if (large) space.setAttribute('aria-describedby','plan-note');
    else space.removeAttribute('aria-describedby');
    if (animate) {
      const shift = previousTop - pickerPanel.getBoundingClientRect().top;
      pickerPanel.animate([{translate:'0 '+shift+'px'}, {translate:'0 0'}],
        {duration:260, easing:'cubic-bezier(.23,1,.32,1)'});
    }
  }
  capacity.textContent = large ? '' : 'Класс мощности '+band.size;
  if (large) return;
  const criteria = Object.fromEntries(new FormData(filters));
  const total = findProducts({...criteria,area:band.limit}).length;
  const noun = {one:'модель',few:'модели',many:'моделей'}[plural.select(total)];
  target.textContent = total ? 'Показать '+total+' '+noun : 'Изменить фильтры';
}
function applyRoom() {
  const nextArea=String(areaClass()?.limit ?? '');
  const nextHeat=climate.querySelector('[name=room-winter]:checked')?.value || '';
  const changed=area.value!==nextArea || heat.value!==nextHeat;
  area.value=nextArea;
  heat.value=nextHeat;
  refreshRoom();
  if (changed) filterProducts();
}
for (const choice of heatingChoices) choice.addEventListener('change',applyRoom);
space.addEventListener('input',applyRoom);
filters.onchange = event=>{
  if (event.target===area && area.value) space.value = area.value;
  refreshRoom();
  filterProducts();
};
target.onclick = applyRoom;
document.querySelector('.all').onclick = ()=>filters.reset();
filters.addEventListener('reset',()=>requestAnimationFrame(refreshRoom));
refreshRoom();


const contact = document.querySelector('#contact');
const note = contact.querySelector('textarea');
const statusLine = contact.querySelector('[role=status]');
const channels = contact.querySelector('.links');
for (const link of document.querySelectorAll('#contacts .outline')) {
  channels.append(link.cloneNode(true));
}
const whatsapp = channels.querySelector('a[href*="wa.me"]');
const chatAddress = whatsapp.href;
document.addEventListener('click',event=>{
  const trigger = event.target.closest('[data-request]');
  if (!trigger) return;
  const subject = trigger.dataset.request;
  const product = trigger.closest('.product');
  document.querySelector('#subject').textContent = subject;
  note.value = product
    ? 'Здравствуйте! Рассчитайте, пожалуйста, полную стоимость кондиционера '+subject+' с монтажом. Что входит в стоимость установки?'
    : 'Здравствуйте! Интересует услуга «'+subject+'». Подскажите условия и ближайшую дату.';
  whatsapp.href = chatAddress+'?text='+encodeURIComponent(note.value);
  statusLine.textContent = 'Для MAX и Telegram скопируйте текст в чат.';
  contact.showModal();
});
contact.querySelector('.copy').addEventListener('click',async()=>{
  const text = note.value;
  try {
    await navigator.clipboard.writeText(text);
    if (note.value===text) statusLine.textContent='Текст скопирован. Вставьте его в чат.';
  } catch {
    note.focus();
    note.select();
    statusLine.textContent='Скопируйте выделенный текст вручную и вставьте в чат.';
  }
});

const photos = [
  [6,'Высотный монтаж','Монтажник на высоте у остеклённого фасада, на фоне города'],
  [3,'Трасса по фасаду','Монтажник прокладывает трассу на фасаде дома'],
  [2,'Подготовка крепления','Мастер сверлит отверстие для крепления наружного блока'],
  [5,'Внутренний блок','Установленный кондиционер между двумя окнами'],
  [1,'Подготовка к чистке','Защитная плёнка на стене под кондиционером'],
  [4,'Монтаж на балконе','Мастер работает с наружным блоком на балконе'],
  [7,'Работа у окна','Монтажник на страховке работает рядом с окном']
];
const photoButton = document.querySelector('.work-photo');
const featuredPhoto = photoButton.querySelector('img');
const desktopPhoto = photoButton.querySelector('source');
const photoCaption = document.querySelector('.work-caption');
const previews = document.querySelector('.work-previews');
const viewer = document.querySelector('#lightbox');
const fullPhoto = viewer.querySelector('img');
let photoIndex = 0;
let viewerIndex = 0;
const loadedPhotos = new Map();

function loadFullPhoto(id) {
  if (!loadedPhotos.has(id)) {
    const image = new Image(560,672);
    image.src = 'assets/work-'+id+'.webp';
    const decoded = image.decode().then(()=>image.src).catch(error=>{
      loadedPhotos.delete(id);
      throw error;
    });
    loadedPhotos.set(id,decoded);
  }
  return loadedPhotos.get(id);
}

function selectPhoto(index) {
  if (index===photoIndex) return;
  photoIndex = index;
  const [id,caption,alt] = photos[index];
  desktopPhoto.removeAttribute('srcset');
  featuredPhoto.src = 'assets/work-'+id+'-thumb.webp';
  const image = new Image();
  const desktop = matchMedia(desktopPhoto.media).matches;
  const desktopSrc = 'assets/work-'+id+'.webp';
  const mobileSrc = 'assets/work-'+id+'-view.webp';
  image.src = desktop ? desktopSrc : mobileSrc;
  image.decode().then(()=>{
    if (photoIndex!==index) return;
    desktopPhoto.srcset = desktopSrc;
    featuredPhoto.src = mobileSrc;
  }).catch(()=>{});
  featuredPhoto.alt = alt;
  photoCaption.textContent = caption;
  photoButton.setAttribute('aria-label','Открыть фото «'+caption+'»');
  for (const [i,preview] of Array.from(previews.children).entries()) {
    preview.setAttribute('aria-pressed',String(i===index));
  }
}

for (const [index,[id,caption]] of photos.entries()) {
  const choose = document.createElement('button');
  choose.type = 'button';
  choose.setAttribute('aria-label',caption);
  choose.setAttribute('aria-pressed',String(index===photoIndex));
  const preview = new Image(256,307);
  preview.alt = '';
  preview.loading = 'lazy';
  preview.decoding = 'async';
  preview.src = 'assets/work-'+id+'-thumb.webp';
  choose.append(preview);
  choose.onclick = ()=>selectPhoto(index);
  previews.append(choose);
}

function showPhoto(index) {
  viewerIndex = (index+photos.length)%photos.length;
  const [id,,alt] = photos[viewerIndex];
  fullPhoto.src = 'assets/work-'+id+'-view.webp';
  loadFullPhoto(id).then(src=>{
    if (!viewer.open || photos[viewerIndex][0]!==id) return;
    fullPhoto.src = src;
    for (const step of [-1,1]) {
      const neighbor = (viewerIndex+step+photos.length)%photos.length;
      loadFullPhoto(photos[neighbor][0]).catch(()=>{});
    }
  }).catch(()=>{});
  fullPhoto.alt = alt;
  viewer.querySelector('span').textContent = (viewerIndex+1)+' / '+photos.length;
}
photoButton.onclick = ()=>{
  showPhoto(photoIndex);
  viewer.showModal();
};
viewer.addEventListener('close',()=>photoButton.focus({preventScroll:true}));
document.querySelector('#prev').onclick = ()=>showPhoto(viewerIndex-1);
document.querySelector('#next').onclick = ()=>showPhoto(viewerIndex+1);
viewer.addEventListener('keydown',event=>{
  if (event.key==='ArrowLeft') showPhoto(viewerIndex-1);
  if (event.key==='ArrowRight') showPhoto(viewerIndex+1);
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = ()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX<bounds.left || event.clientX>bounds.right ||
        event.clientY<bounds.top || event.clientY>bounds.bottom) dialog.close();
  });
}
