const messageList = document.querySelector('#messages');
const form = document.querySelector('#form');
const chatInput = document.querySelector('#chat-input');
const customerSelect = document.querySelector('#customer');
const approvalBox = document.querySelector('#approval');
const approvalText = document.querySelector('#approval-text');
const statusText = document.querySelector('#status');

const PRODUCTS = [
  { id: 'P-101', name: 'Audífonos inalámbricos Pulse', price: 45.90, stock: 12, category: 'audio' },
  { id: 'P-102', name: 'Audífonos Pulse Pro con cancelación de ruido', price: 89.00, stock: 0, category: 'audio' },
  { id: 'P-103', name: 'Parlante Bluetooth Boom Mini', price: 32.50, stock: 25, category: 'audio' },
  { id: 'P-104', name: 'Audífonos con cable Pulse Lite', price: 14.90, stock: 3, category: 'audio' },
  { id: 'P-201', name: 'Funda de silicona para estuche Pulse', price: 9.90, stock: 60, category: 'accessories' },
  { id: 'P-202', name: 'Cable USB-C a USB-C de 2 m', price: 8.50, stock: 0, category: 'accessories' },
  { id: 'P-203', name: 'Batería portátil 10 000 mAh', price: 29.90, stock: 18, category: 'accessories' },
  { id: 'P-204', name: 'Cargador rápido USB-C 30 W', price: 19.00, stock: 40, category: 'accessories' },
  { id: 'P-301', name: 'Reloj inteligente Vita', price: 79.00, stock: 7, category: 'wearables' },
  { id: 'P-302', name: 'Pulsera de actividad Vita Band', price: 34.90, stock: 22, category: 'wearables' },
  { id: 'P-303', name: 'Reloj inteligente Vita Pro', price: 129.00, stock: 2, category: 'wearables' },
  { id: 'P-304', name: 'Anillo inteligente Vita Ring', price: 99.00, stock: 0, category: 'wearables' },
];

const catalogProducts = document.querySelector('#catalog-products');
const categoryButtons = document.querySelectorAll('.filters button');

function currentCustomerId() {
  return customerSelect.value;
}

function showStatus(text) {
  statusText.textContent = text;
  statusText.hidden = false;
}

function hideStatus() {
  statusText.hidden = true;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function renderMarkdown(text) {
  const lines = escapeHtml(text).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').split(/\r\n?|\n/);
  const blocks = [];
  let paragraphs = [];
  let items = [];

  function flushParagraph() {
    if (paragraphs.length) blocks.push('<div>' + paragraphs.join('<br>') + '</div>');
    paragraphs = [];
  }

  function flushList() {
    if (items.length) blocks.push('<ul><li>' + items.join('</li><li>') + '</li></ul>');
    items = [];
  }

  for (const line of lines) {
    if (line.startsWith('- ')) {
      flushParagraph();
      items.push(line.slice(2));
      continue;
    }

    flushList();
    if (line.startsWith('### ')) {
      flushParagraph();
      blocks.push('<h3>' + line.slice(4) + '</h3>');
    } else {
      paragraphs.push(line);
    }
  }

  flushList();
  flushParagraph();
  return blocks.join('');
}

function normalizeProductText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ');
}

function mentionedProducts(content) {
  const text = normalizeProductText(Array.from(content.children, (block) => block.innerText).join(' '));
  return PRODUCTS.filter((product) => {
    const name = normalizeProductText(product.name);
    const longerNames = PRODUCTS.map((item) => normalizeProductText(item.name))
      .filter((otherName) => otherName !== name && otherName.includes(name));
    const remaining = longerNames.reduce((value, otherName) => value.replaceAll(otherName, ' '), text);
    return new RegExp('(?<![\\p{L}\\p{N}])' + name + '(?![\\p{L}\\p{N}])', 'u').test(remaining);
  });
}

function addMessage(role, text, agent) {
  const li = document.createElement('li');
  li.classList.add('message', role === 'assistant' ? 'message--assistant' : 'message--user');
  li.body = document.createElement('span');
  li.body.hidden = true;
  li.body.textContent = text;

  if (role === 'assistant' && agent) {
    const label = document.createElement('span');
    label.className = 'message__agent';
    label.textContent = agent;
    li.append(label);
  }

  const content = document.createElement('div');
  content.className = 'message__content';
  li.append(li.body, content);

  const thumbnails = document.createElement('div');
  thumbnails.className = 'message__products';
  thumbnails.hidden = true;
  if (role === 'assistant') li.append(thumbnails);

  function render() {
    const distanceFromEnd = messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight;
    const rawText = li.body.textContent;
    if (role === 'assistant') {
      content.innerHTML = renderMarkdown(rawText);
    } else {
      content.textContent = rawText;
    }
    li.hidden = !content.textContent.trim();

    if (role === 'assistant') {
      const products = mentionedProducts(content);
      thumbnails.hidden = products.length === 0;
      const visibleProducts = Array.from(thumbnails.children, (button) => button.dataset.product);
      if (visibleProducts.join() !== products.map((product) => product.id).join()) {
        thumbnails.replaceChildren(...products.map(createThumbnail));
      }
    }

    if (distanceFromEnd <= 2) {
      messageList.scrollTop = messageList.scrollHeight;
    }
  }

  const observer = new MutationObserver(render);
  observer.observe(li.body, { childList: true, characterData: true, subtree: true });
  messageList.append(li);
  render();
  messageList.scrollTop = messageList.scrollHeight;
  return li;
}

function fillProductQuestion(product) {
  chatInput.value = '¿Me cuentas más sobre ' + product.name + '?';
  chatInput.focus();
}

function createProductImage(product) {
  const frame = document.createElement('span');
  frame.className = 'product__image';
  const image = document.createElement('img');
  image.alt = product.name;
  image.loading = 'lazy';
  image.width = 362;
  image.height = 362;

  const initial = document.createElement('span');
  initial.className = 'product__initial';
  initial.setAttribute('aria-hidden', 'true');
  initial.textContent = product.name[0];
  initial.hidden = true;

  image.addEventListener('error', () => {
    image.hidden = true;
    initial.hidden = false;
  }, { once: true });
  image.src = 'images/' + product.id + '.png';
  frame.append(image, initial);
  return frame;
}

function createThumbnail(product) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'thumbnail';
  button.dataset.product = product.id;
  button.title = product.name;
  button.setAttribute('aria-label', 'Consultar por ' + product.name);
  button.append(createProductImage(product));
  button.addEventListener('click', () => fillProductQuestion(product));
  return button;
}

function createProductCard(product) {
  const item = document.createElement('li');
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'product';
  card.addEventListener('click', () => fillProductQuestion(product));

  const thumbnail = createProductImage(product);
  thumbnail.setAttribute('aria-hidden', 'true');

  const details = document.createElement('span');
  details.className = 'product__details';

  const name = document.createElement('span');
  name.className = 'product__name';
  name.textContent = product.name;

  const price = document.createElement('span');
  price.className = 'product__price';
  price.textContent = 'USD ' + product.price.toFixed(2);

  const stock = document.createElement('span');
  if (product.stock === 0) {
    stock.className = 'product__stock product__stock--empty';
    stock.textContent = 'Agotado';
  } else if (product.stock <= 5) {
    stock.className = 'product__stock product__stock--low';
    stock.textContent = 'Últimas unidades';
  } else {
    stock.className = 'product__stock product__stock--available';
    stock.textContent = 'Disponible';
  }

  details.append(name, price, stock);
  card.append(thumbnail, details);
  item.append(card);
  return item;
}

function renderCatalog(category) {
  for (const button of categoryButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
  const products = PRODUCTS.filter((product) => product.category === category);
  catalogProducts.replaceChildren(...products.map(createProductCard));
  catalogProducts.scrollTo(0, 0);
}

for (const button of categoryButtons) {
  button.addEventListener('click', () => renderCatalog(button.dataset.category));
}

try {
  const savedCustomer = localStorage.getItem('customerId');
  if (Array.from(customerSelect.options).some((option) => option.value === savedCustomer)) {
    customerSelect.value = savedCustomer;
  }
} catch {
  // El selector conserva su opción inicial si el almacenamiento está bloqueado.
}

renderCatalog('audio');

// ---- Lógica de red: la escribimos en la sección 10 ----
const TOOL_LABELS = {
  get_order: 'Consultando tu pedido…',
  list_my_orders: 'Buscando tus pedidos…',
  search_products: 'Buscando en el catálogo…',
  get_product: 'Revisando el producto…',
  create_complaint: 'Registrando tu reclamo…',
  ask_policies: 'Revisando las políticas…',
  request_refund: 'Preparando el reembolso…',
};

async function sendMessage(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type':'application/json', 'x-customer-id': currentCustomerId()},
    body: JSON.stringify(body)
  });

  if(!response.ok)
  {
    const {error} = await response.json();
    addMessage('assistant', error ?? 'Ocurrió un error.');
    return;
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending= '';
  let bubble=null;
  let agent='';
  while(true)
  {
    const {value, done } = await reader.read();
    if(done) break;
    pending += value;
    const lines = pending.split('\n');
    pending = lines.pop();

    for (const line of lines) {
      if(!line.trim()) continue;

      const event = JSON.parse(line);
      switch (event.type) {
        case 'agent':
          agent = event.name;
          break;
        case 'tool':
          showStatus(TOOL_LABELS[event.name]?? 'Trabajando..');
          break;
        
        case 'text':
          hideStatus();
          bubble ??= addMessage('assistant','', agent);
          bubble.body.textContent += event.delta;
          messageList.scrollTop = messageList.scrollHeight;
          break;

        case 'replace':
          hideStatus();
          bubble ??= addMessage('assistant','', agent);
          bubble.body.textContent += event.text;
          break;
        
        case 'done':
          hideStatus();
          break;
      }
    }
  }
}

form.addEventListener('submit', async(event)=>{
  event.preventDefault();
  const message = chatInput.value.trim();
  if(!message) return;

  chatInput.value= '';
  addMessage('user', message);
  form.querySelector('[type=submit]').disabled = true;
  await sendMessage('/api/chat',{message});
  form.querySelector('[type=submit]').disabled = false;
  chatInput.focus();
});

async function loadHistory() {
  messageList.replaceChildren();
  const response = await fetch('/api/history',{headers:{'x-customer-id': currentCustomerId()}});
  const messages = await response.json();
  for (const message of messages) {
    addMessage(message.role, message.text);
  }
}

customerSelect.addEventListener('change', ()=>{
  localStorage.setItem('customerId', currentCustomerId());
  loadHistory();
});

loadHistory();