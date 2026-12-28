const form = document.getElementById('product-form');
const nameInput = document.getElementById('name');
const priceInput = document.getElementById('price');
const productIdInput = document.getElementById('product-id');
const formStatus = document.getElementById('form-status');
const detailStatus = document.getElementById('detail-status');
const productList = document.getElementById('product-list');
const refreshBtn = document.getElementById('refresh-btn');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const API_BASE_URL = (window.API_BASE_URL || window.location.origin).replace(/\/$/, '');

function formatRupiah(price) {
  return `Rp${Number(price).toLocaleString('id-ID')}`;
}

function setStatus(element, text, type = '') {
  element.textContent = text;
  element.className = `status${type ? ` ${type}` : ''}`;
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || `Request gagal (${response.status})`);
  }
  return data;
}

async function showDetail(id) {
  try {
    const product = await requestJson(`${API_BASE_URL}/products/${id}`);
    setStatus(detailStatus, `GET /products/${id} → 200: ${product.name} (${formatRupiah(product.price)})`, 'success');
  } catch (error) {
    setStatus(detailStatus, `GET /products/${id} → ${error.message}`, 'error');
  }
}

function renderProducts(products) {
  productList.innerHTML = '';

  if (products.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Belum ada produk.';
    productList.appendChild(empty);
    return;
  }

  for (const product of products) {
    const row = document.createElement('div');
    row.className = 'product';

    const info = document.createElement('p');
    info.className = 'product-info';
    const name = document.createElement('span');
    name.className = 'product-name';
    name.textContent = product.name;
    const meta = document.createElement('span');
    meta.className = 'product-meta';
    meta.textContent = `#${product.id}`;
    info.append(name, meta);

    const price = document.createElement('span');
    price.className = 'product-price';
    price.textContent = formatRupiah(product.price);

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'secondary';
    detailBtn.textContent = 'Lihat Detail';
    detailBtn.addEventListener('click', () => showDetail(product.id));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEditing(product));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'danger';
    deleteBtn.textContent = 'Hapus';
    deleteBtn.addEventListener('click', () => removeProduct(product.id));

    row.append(info, price, detailBtn, editBtn, deleteBtn);
    productList.appendChild(row);
  }
}

function startEditing(product) {
  productIdInput.value = product.id;
  nameInput.value = product.name;
  priceInput.value = product.price;
  submitBtn.textContent = 'Update Produk';
  cancelEditBtn.hidden = false;
  nameInput.focus();
}

function resetForm() {
  form.reset();
  productIdInput.value = '';
  submitBtn.textContent = 'Simpan Produk';
  cancelEditBtn.hidden = true;
}

async function loadProducts() {
  try {
    const products = await requestJson(`${API_BASE_URL}/products`);
    renderProducts(products);
  } catch (error) {
    productList.textContent = '';
    setStatus(detailStatus, error.message, 'error');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(formStatus, '');

  const id = productIdInput.value;
  const isEditing = id !== '';
  try {
    const saved = await requestJson(`${API_BASE_URL}/products`, {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(isEditing ? { id: Number(id) } : {}),
        name: nameInput.value.trim(),
        price: Number(priceInput.value),
      }),
    });
    const method = isEditing ? 'PUT' : 'POST';
    const status = isEditing ? 200 : 201;
    setStatus(formStatus, `${method} /products → ${status}: ${saved.name} ${isEditing ? 'diperbarui' : 'ditambahkan'} (id ${saved.id})`, 'success');
    resetForm();
    await loadProducts();
  } catch (error) {
    setStatus(formStatus, `${isEditing ? 'PUT' : 'POST'} /products gagal: ${error.message}`, 'error');
  }
});

async function removeProduct(id) {
  if (!window.confirm(`Hapus produk #${id}?`)) {
    return;
  }

  try {
    await requestJson(`${API_BASE_URL}/products/${id}`, { method: 'DELETE' });
    setStatus(formStatus, `DELETE /products/${id} → 200: produk dihapus`, 'success');
    if (productIdInput.value === String(id)) {
      resetForm();
    }
    await loadProducts();
  } catch (error) {
    setStatus(formStatus, `DELETE /products/${id} gagal: ${error.message}`, 'error');
  }
}

cancelEditBtn.addEventListener('click', resetForm);
refreshBtn.addEventListener('click', loadProducts);

loadProducts();
