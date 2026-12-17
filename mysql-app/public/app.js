const form = document.querySelector('#user-form');
const rows = document.querySelector('#users');
const notice = document.querySelector('#notice');
const mongoMode = Boolean(document.querySelector('#extra'));
let people = [];

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
  notice.hidden = false;
}

async function request(url, options) {
  const response = await fetch(url, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Permintaan gagal.');
  return data;
}

function resetForm() {
  form.reset();
  document.querySelector('#user-id').value = '';
  document.querySelector('#form-title').textContent = 'Tambah pengguna';
  document.querySelector('#submit-label').textContent = 'Simpan pengguna';
  document.querySelector('#cancel-edit').hidden = true;
}

function beginEdit(person) {
  document.querySelector('#user-id').value = person.id;
  document.querySelector('#name').value = person.name;
  document.querySelector('#email').value = person.email;
  document.querySelector('#age').value = person.age;
  if (mongoMode) {
    const extra = Object.fromEntries(Object.entries(person).filter(([key]) => !['id', 'name', 'email', 'age'].includes(key)));
    document.querySelector('#extra').value = Object.keys(extra).length ? JSON.stringify(extra, null, 2) : '';
  }
  document.querySelector('#form-title').textContent = 'Edit pengguna';
  document.querySelector('#submit-label').textContent = 'Simpan perubahan';
  document.querySelector('#cancel-edit').hidden = false;
  document.querySelector('#name').focus();
}

function render() {
  document.querySelector('#count').textContent = people.length;
  rows.replaceChildren();
  if (!people.length) {
    const empty = document.createElement('tr');
    empty.innerHTML = '<td class="empty" colspan="4">Belum ada pengguna. Tambahkan data lewat formulir.</td>';
    rows.append(empty);
    return;
  }
  for (const person of people) {
    const row = document.createElement('tr');
    const identity = document.createElement('td');
    const name = document.createElement('span');
    name.className = 'person-name'; name.textContent = person.name;
    identity.append(name);
    if (mongoMode) {
      const extraKeys = Object.keys(person).filter((key) => !['id', 'name', 'email', 'age'].includes(key));
      if (extraKeys.length) {
        const tag = document.createElement('span'); tag.className = 'flex-tag';
        tag.textContent = `${extraKeys.length} properti tambahan`; identity.append(tag);
      }
    }
    const email = document.createElement('td'); email.className = 'email-cell'; email.textContent = person.email;
    const age = document.createElement('td'); age.className = 'age-cell'; age.textContent = `${person.age} th`;
    const actions = document.createElement('td'); actions.className = 'actions-cell';
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'text-button'; edit.textContent = 'Edit'; edit.addEventListener('click', () => beginEdit(person));
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'text-button delete'; remove.textContent = 'Hapus';
    remove.addEventListener('click', async () => {
      if (!window.confirm(`Hapus data ${person.name}?`)) return;
      try { await request(`/api/users/${encodeURIComponent(person.id)}`, { method: 'DELETE' }); showNotice('Pengguna berhasil dihapus.'); await loadUsers(); }
      catch (error) { showNotice(error.message, true); }
    });
    actions.append(edit, remove); row.append(identity, email, age, actions); rows.append(row);
  }
}

async function loadUsers() {
  try { people = await request('/api/users'); render(); }
  catch (error) { showNotice(error.message, true); rows.innerHTML = '<tr><td class="empty" colspan="4">Database tidak dapat dihubungi.</td></tr>'; }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = document.querySelector('#user-id').value;
  const user = {
    name: document.querySelector('#name').value,
    email: document.querySelector('#email').value,
    age: Number(document.querySelector('#age').value),
  };
  if (mongoMode) {
    try {
      const extra = document.querySelector('#extra').value.trim();
      if (extra) {
        const parsed = JSON.parse(extra);
        if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error('Properti tambahan harus berupa objek JSON.');
        Object.assign(user, parsed);
        for (const key of ['id', '_id', 'name', 'email', 'age']) delete user[key];
      }
    } catch (error) { showNotice(`JSON properti tambahan tidak valid: ${error.message}`, true); return; }
  }
  try {
    await request(id ? `/api/users/${encodeURIComponent(id)}` : '/api/users', {
      method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(user),
    });
    showNotice(id ? 'Perubahan berhasil disimpan.' : 'Pengguna berhasil ditambahkan.'); resetForm(); await loadUsers();
  } catch (error) { showNotice(error.message, true); }
});

document.querySelector('#cancel-edit').addEventListener('click', resetForm);
document.querySelector('#refresh').addEventListener('click', loadUsers);
loadUsers();
