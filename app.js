// VidaPlus - Frontend-only prototype
// Uses localStorage as mock DB. ES modules for clarity.

const content = document.getElementById('content');
const navBtns = document.querySelectorAll('.nav-btn');
const consentBtn = document.getElementById('consentBtn');

// Initialize mock DB in localStorage if empty
const defaultDB = {
  patients: [
    { id: 'p1', name: 'Maria Oliveira', cpf: '123.456.789-00', birthdate: '1984-05-12', phone: '(11) 99999-0001', address: 'Rua das Flores, 100', plan: 'Plano A', history: [{date:'2024-08-10',note:'Consulta cardiologia - recomendação: exames'}], notifications: [{id:'n1',text:'Resultado de exame disponível',read:false,date:'2025-07-22'}] }
  ],
  professionals: [
    { id: 'd1', name: 'Dr. Carlos Mendes', role: 'Cardiologista', email: 'carlos@vidaplus.com', schedule: [] },
    { id: 'e1', name: 'Enf. Joana Silva', role: 'Enfermeira', email: 'joana@vidaplus.com', schedule: [] }
  ],
  leitos: [
    { id: 'L1', ward: 'A', status: 'free' },
    { id: 'L2', ward: 'A', status: 'occupied' },
    { id: 'L3', ward: 'B', status: 'maintenance' }
  ],
  appointments: [
    { id: 'a1', patientId: 'p1', professionalId: 'd1', datetime: '2025-08-20T10:00:00', type: 'Presencial', status: 'scheduled' }
  ],
  audit: [
    { id: 'init', event: 'system:init', user: 'system', date: new Date().toISOString() }
  ],
  users: [
    { username: 'admin', role: 'admin', name: 'Admin VidaPlus' },
    { username: 'doctor', role: 'professional', name: 'Dr. Mock' }
  ]
};

function loadDB(){
  const raw = localStorage.getItem('vidaplus_db');
  if (!raw) {
    localStorage.setItem('vidaplus_db', JSON.stringify(defaultDB));
    return JSON.parse(JSON.stringify(defaultDB));
  }
  try { return JSON.parse(raw); } catch(e) { localStorage.setItem('vidaplus_db', JSON.stringify(defaultDB)); return defaultDB; }
}
function saveDB(db){ localStorage.setItem('vidaplus_db', JSON.stringify(db)); }

let DB = loadDB();
let consentGiven = !!localStorage.getItem('vidaplus_consent');

// UI wiring
consentBtn.addEventListener('click', () => {
  consentGiven = true;
  localStorage.setItem('vidaplus_consent', '1');
  consentBtn.innerText = 'Consentido ✓';
  consentBtn.disabled = true;
  consentBtn.setAttribute('aria-pressed', 'true');
});
if (consentGiven){ consentBtn.innerText = 'Consentido ✓'; consentBtn.disabled = true; consentBtn.setAttribute('aria-pressed','true'); }

navBtns.forEach(b => b.addEventListener('click', () => {
  const view = b.dataset.view;
  routeTo(view);
}));

// Router
function routeTo(view){
  if (!consentGiven && view !== 'dashboard') {
    content.innerHTML = `<div class="card"><h2>Atenção LGPD</h2><p>É necessário aceitar os termos de tratamento de dados (simulado) para continuar.</p></div>`;
    return;
  }
  switch(view){
    case 'dashboard': return renderDashboard();
    case 'patients': return renderPatients();
    case 'professionals': return renderProfessionals();
    case 'admin': return renderAdmin();
    case 'telemed': return renderTelemed();
    case 'audit': return renderAudit();
    default: content.innerHTML = '<p>Rota inválida</p>';
  }
}

// Renderers
function renderDashboard(){
  DB = loadDB();
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Dashboard</h2>
    <div><strong>Pacientes:</strong> ${DB.patients.length}</div>
    <div><strong>Consultas agendadas:</strong> ${DB.appointments.length}</div>
    <div><strong>Leitos:</strong> ${DB.leitos.length}</div>
    <p><button id="quickBook">Agendar consulta rápida</button></p>`;
  content.appendChild(card);
  document.getElementById('quickBook').addEventListener('click', () => openQuickBook());
}

function renderPatients(){
  DB = loadDB();
  content.innerHTML = '';
  const list = document.createElement('div'); list.className='card';
  list.innerHTML = '<h2>Pacientes</h2><button id="newPatient">Novo paciente</button><div id="listArea" style="margin-top:12px"></div>';
  content.appendChild(list);
  document.getElementById('newPatient').addEventListener('click', openNewPatientForm);
  const listArea = document.getElementById('listArea');
  const table = document.createElement('table');
  table.innerHTML = '<tr><th>Nome</th><th>Contato</th><th>Ações</th></tr>';
  DB.patients.forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHTML(p.name)}</td><td>${escapeHTML(p.phone||p.contact||'')}</td>
      <td>
        <button data-id="${p.id}" class="viewBtn">Ver</button>
        <button data-id="${p.id}" class="historyBtn">Histórico</button>
        <button data-id="${p.id}" class="bookBtn">Agendar</button>
      </td>`;
    table.appendChild(tr);
  });
  listArea.appendChild(table);
  listArea.querySelectorAll('.viewBtn').forEach(btn => btn.addEventListener('click', (e) => {
    const p = DB.patients.find(x=>x.id===e.target.dataset.id);
    showPatientDetail(p);
  }));
  listArea.querySelectorAll('.historyBtn').forEach(btn => btn.addEventListener('click', (e) => {
    const p = DB.patients.find(x=>x.id===e.target.dataset.id);
    showPatientHistory(p);
  }));
  listArea.querySelectorAll('.bookBtn').forEach(btn => btn.addEventListener('click', (e) => {
    openQuickBook(e.target.dataset.id);
  }));
}

function openNewPatientForm(){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Novo paciente</h2>
    <form id="pForm">
      <label>Nome: <input name="name" required></label>
      <label>CPF: <input name="cpf"></label>
      <label>Telefone: <input name="phone"></label>
      <label>Email: <input name="contact"></label>
      <label>Endereço: <input name="address"></label>
      <label>Plano: <input name="plan"></label>
      <button type="submit">Salvar</button>
    </form>`;
  content.appendChild(card);
  document.getElementById('pForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const id = 'p' + (DB.patients.length + 1);
    const newP = { id, ...f, history: [], notifications: [] };
    DB.patients.push(newP);
    DB.audit.push({ id: genId('audit'), event: 'patients:create', user: 'ui', date: new Date().toISOString() });
    saveDB(DB);
    alert('Paciente criado: ' + newP.name);
    renderPatients();
  });
}

function showPatientDetail(p){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>${escapeHTML(p.name)}</h2>
    <div><strong>CPF:</strong> ${escapeHTML(p.cpf||'')}</div>
    <div><strong>Contato:</strong> ${escapeHTML(p.phone||p.contact||'')}</div>
    <div><strong>Endereço:</strong> ${escapeHTML(p.address||'')}</div>
    <p><button id="toHistory">Ver histórico</button></p>`;
  content.appendChild(card);
  document.getElementById('toHistory').addEventListener('click', () => showPatientHistory(p));
}

function showPatientHistory(p){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Histórico - ${escapeHTML(p.name)}</h2>
    <div id="histList" style="margin-top:12px"></div>`;
  content.appendChild(card);
  const histList = document.getElementById('histList');
  if (!p.history || p.history.length===0) histList.innerText = 'Nenhum histórico';
  else {
    const ul = document.createElement('ul');
    p.history.forEach(h => {
      const li = document.createElement('li');
      li.innerText = `${h.date} — ${h.note}`;
      ul.appendChild(li);
    });
    histList.appendChild(ul);
  }
}

function openQuickBook(patientId){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  let options = DB.professionals.map(p=>`<option value="${p.id}">${escapeHTML(p.name)} - ${escapeHTML(p.role)}</option>`).join('');
  card.innerHTML = `<h2>Agendar Consulta</h2>
    <form id="bookForm">
      <label>Paciente ID: <input name="patientId" value="${patientId||''}" required></label>
      <label>Profissional: <select name="professionalId">${options}</select></label>
      <label>Data e hora: <input type="datetime-local" name="datetime" required></label>
      <label>Tipo: <select name="type"><option>Presencial</option><option>Teleconsulta</option></select></label>
      <button type="submit">Agendar</button>
    </form>`;
  content.appendChild(card);
  document.getElementById('bookForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const appt = { id: genId('a'), patientId: f.patientId, professionalId: f.professionalId, datetime: f.datetime, type: f.type, status: 'scheduled' };
    DB.appointments.push(appt);
    DB.audit.push({ id: genId('audit'), event: 'appointments:create', user: 'ui', date: new Date().toISOString() });
    saveDB(DB);
    alert('Consulta agendada (id: ' + appt.id + ')');
    renderDashboard();
  });
}

function renderProfessionals(){
  DB = loadDB();
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = '<h2>Profissionais</h2><div id="prosArea"></div>';
  content.appendChild(card);
  const prosArea = document.getElementById('prosArea');
  const table = document.createElement('table');
  table.innerHTML = '<tr><th>Nome</th><th>Função</th><th>Ações</th></tr>';
  DB.professionals.forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHTML(p.name)}</td><td>${escapeHTML(p.role)}</td><td><button data-id="${p.id}" class="viewP">Ver Agenda / Prescrever</button></td>`;
    table.appendChild(tr);
  });
  prosArea.appendChild(table);
  prosArea.querySelectorAll('.viewP').forEach(b => b.addEventListener('click', (e) => {
    const id = e.target.dataset.id;
    showProfessional(id);
  }));
}

function showProfessional(id){
  const p = DB.professionals.find(x=>x.id===id);
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>${escapeHTML(p.name)}</h2><p><strong>Função:</strong> ${escapeHTML(p.role)}</p>
    <p><button id="toPres">Emitir Prescrição</button></p>`;
  content.appendChild(card);
  document.getElementById('toPres').addEventListener('click', () => openPrescriptionForm(p));
}

function openPrescriptionForm(prof){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Nova Prescrição - ${escapeHTML(prof.name)}</h2>
    <form id="rxForm">
      <label>Paciente ID: <input name="patientId" required></label>
      <label>Texto da receita: <textarea name="text" required></textarea></label>
      <button type="submit">Emitir</button>
    </form>`;
  content.appendChild(card);
  document.getElementById('rxForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const patient = DB.patients.find(x=>x.id===f.patientId);
    if (!patient){ alert('Paciente não encontrado'); return; }
    const note = { date: (new Date()).toISOString().split('T')[0], note: 'Receita emitida ('+prof.name+'): '+f.text };
    patient.history.push(note);
    DB.audit.push({ id: genId('audit'), event: 'prescription:issued', user: prof.id, date: new Date().toISOString() });
    saveDB(DB);
    alert('Receita registrada no prontuário (mock).');
    renderPatients();
  });
}

function renderAdmin(){
  DB = loadDB();
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Administração</h2><div><strong>Leitos</strong></div><div id="beds" style="margin-top:12px"></div>
    <div style="margin-top:12px"><strong>Consultas agendadas:</strong> ${DB.appointments.length}</div>`;
  content.appendChild(card);
  const beds = document.getElementById('beds');
  DB.leitos.forEach(l => {
    const b = document.createElement('button');
    b.className='card';
    b.style.display='inline-block';
    b.style.margin='6px';
    b.style.minWidth='120px';
    b.innerHTML = `<strong>${l.id}</strong><div>${escapeHTML(l.ward)}</div><div>${escapeHTML(l.status)}</div>`;
    b.addEventListener('click', () => {
      const newStatus = prompt('Novo status (free / occupied /maintenance)', l.status);
      if (!newStatus) return;
      l.status = newStatus;
      DB.audit.push({ id: genId('audit'), event: 'leitos:update', user: 'admin', date: new Date().toISOString() });
      saveDB(DB);
      renderAdmin();
    });
    beds.appendChild(b);
  });
}

function renderTelemed(){
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = `<h2>Telemedicina (mock)</h2>
    <p class="small">Integração real exigiria WebRTC/Jitsi/third-party. Esta página simula a interface.</p>
    <div class="video-grid" role="region" aria-label="Área de vídeo">
      <div class="video-box" tabindex="0">Seu vídeo<br/><small class="small">placeholder</small></div>
      <div class="video-box" tabindex="0">Paciente<br/><small class="small">placeholder</small></div>
    </div>
    <aside class="card" style="padding:12px">
      <h3>Emitir Prescrição durante a chamada</h3>
      <form id="teleRx">
        <label>Paciente ID: <input name="patientId" required></label>
        <label>Receita: <textarea name="text" required></textarea></label>
        <button type="submit">Emitir</button>
      </form>
    </aside>`;
  content.appendChild(card);
  document.getElementById('teleRx').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const patient = DB.patients.find(x=>x.id===f.patientId);
    if (!patient){ alert('Paciente não encontrado'); return; }
    patient.history.push({ date: (new Date()).toISOString().split('T')[0], note: 'Receita (telemed): '+f.text });
    DB.audit.push({ id: genId('audit'), event: 'telemed:prescription', user: 'telemed-ui', date: new Date().toISOString() });
    saveDB(DB);
    alert('Prescrição emitida durante a teleconsulta (mock).');
    renderTelemed();
  });
}

function renderAudit(){
  DB = loadDB();
  content.innerHTML = '';
  const card = document.createElement('div'); card.className='card';
  card.innerHTML = '<h2>Logs de Auditoria</h2><div id="logArea"></div>';
  content.appendChild(card);
  const la = document.getElementById('logArea');
  const table = document.createElement('table');
  table.innerHTML = '<tr><th>Evento</th><th>Usuário</th><th>Data</th></tr>';
  DB.audit.slice().reverse().forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHTML(l.event)}</td><td>${escapeHTML(l.user||'')}</td><td>${escapeHTML(l.date)}</td>`;
    table.appendChild(tr);
  });
  la.appendChild(table);
}

// Utils
function genId(prefix){
  return prefix + Math.random().toString(36).slice(2,9);
}
function escapeHTML(s){ if (!s) return ''; return String(s).replace(/[&<>"']/g, (m)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[m]); }

// Init
routeTo('dashboard');

// Expose some helpers for debugging (optional)
window.VidaPlus = {
  getDB: () => JSON.parse(localStorage.getItem('vidaplus_db')),
  reset: () => { localStorage.removeItem('vidaplus_db'); location.reload(); }
};
