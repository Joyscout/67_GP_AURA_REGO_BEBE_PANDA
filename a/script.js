// --- 1. BANCO DE DADOS SIMULADO ---
const DB_KEY = 'clinica_db_v5';
let db = JSON.parse(localStorage.getItem(DB_KEY)) || {
    users: [], // { id, nome, usuario, email, senha, perfil, especialidade, ativo }
    consultas: [], // { id, idPaciente, nomePaciente, idMedico, nomeMedico, data, status }
    logs: [] // { data, usuarioNome, acao, tipo }
};

let currentUser = null;

function saveDB() { localStorage.setItem(DB_KEY, JSON.stringify(db)); }

// --- 2. VALIDAÇÕES ---
function isEmailValid(email) {
    const regex = /^[^\s@]+@(gmail|hotmail|yahoo)\.com(\.br)?$/;
    return regex.test(email.toLowerCase());
}

function isNameValid(name) {
    const regex = /^[A-Za-zÀ-ÿ\s]+$/;
    return regex.test(name) && name.trim().length > 0;
}

// --- 3. SISTEMA DE AUDITORIA (LOGS) ---
function registerLog(acao, tipo = 'GERAL') {
    const userName = currentUser ? currentUser.nome : 'Sistema';
    db.logs.unshift({ data: new Date().toISOString(), usuarioNome: userName, acao: acao, tipo: tipo });
    saveDB();
    if(currentUser && currentUser.perfil === 'admin') renderLogs();
}

// --- 4. CONTROLE DE TELAS ---
function hideAllViews() {
    document.getElementById('view-setup').classList.add('hidden');
    document.getElementById('view-login').classList.add('hidden');
    document.getElementById('view-dashboard').classList.add('hidden');
    document.getElementById('main-header').classList.add('hidden');
    document.getElementById('panel-admin').classList.add('hidden');
    document.getElementById('panel-atendente').classList.add('hidden');
    document.getElementById('panel-medico-paciente').classList.add('hidden');
    document.getElementById('modal-edit').classList.add('hidden');
    document.getElementById('card-pacientes-medico').classList.add('hidden');
}

function initApp() {
    hideAllViews();
    const admins = db.users.filter(u => u.perfil === 'admin');
    
    if (admins.length === 0) {
        document.getElementById('view-setup').classList.remove('hidden');
    } else if (!currentUser) {
        document.getElementById('view-login').classList.remove('hidden');
    } else {
        loadDashboard();
    }
}

// --- 5. AUTENTICAÇÃO ---
function registerFirstAdmin() {
    const nome = document.getElementById('setup-nome').value;
    const usuario = document.getElementById('setup-usuario').value;
    const email = document.getElementById('setup-email').value;
    const senha = document.getElementById('setup-senha').value;

    if(!isNameValid(nome)) return alert("Nome inválido! Use apenas letras.");
    if(!usuario || !senha) return alert("Preencha Usuário e Senha.");
    if(!isEmailValid(email)) return alert("E-mail inválido! Use @gmail, @hotmail ou @yahoo.");

    db.users.push({ id: Date.now().toString(), nome, usuario, email, senha, perfil: 'admin', ativo: true });
    
    saveDB();
    registerLog(`Criou o primeiro administrador (${usuario})`, 'USUARIO');
    alert("Admin cadastrado! Faça o login.");
    initApp();
}

function login() {
    const identificador = document.getElementById('login-identificador').value;
    const senha = document.getElementById('login-senha').value;
    
    const user = db.users.find(u => (u.email === identificador || u.usuario === identificador) && u.senha === senha);
    
    if (user && user.ativo) {
        currentUser = user;
        document.getElementById('login-error').style.display = 'none';
        document.getElementById('login-identificador').value = '';
        document.getElementById('login-senha').value = '';
        registerLog("Fez login no sistema", "LOGIN");
        initApp();
    } else {
        document.getElementById('login-error').style.display = 'block';
    }
}

function logout() {
    if(currentUser) registerLog("Fez logoff do sistema", "LOGIN");
    currentUser = null;
    initApp();
}

// --- 6. LÓGICA DOS DASHBOARDS ---
function loadDashboard() {
    hideAllViews();
    document.getElementById('main-header').classList.remove('hidden');
    document.getElementById('view-dashboard').classList.remove('hidden');
    document.getElementById('user-info').innerText = `Logado como: ${currentUser.nome} (${currentUser.perfil})`;

    if (currentUser.perfil === 'admin') {
        document.getElementById('panel-admin').classList.remove('hidden');
        renderUsersTable();
        renderLogs();
    } else if (currentUser.perfil === 'atendente') {
        document.getElementById('panel-atendente').classList.remove('hidden');
        renderPacientesEMedicos();
    } else {
        document.getElementById('panel-medico-paciente').classList.remove('hidden');
        renderConsultasTable();
        
        // Se for médico, mostra a lista de pacientes
        if(currentUser.perfil === 'medico') {
            document.getElementById('card-pacientes-medico').classList.remove('hidden');
            renderMeusPacientes();
        }
    }
}

// --- 7. FUNÇÕES DO ADMIN ---

function toggleSpecialty() {
    const perfil = document.getElementById('new-user-perfil').value;
    const divEsp = document.getElementById('div-especialidade');
    if (perfil === 'medico') {
        divEsp.classList.remove('hidden');
    } else {
        divEsp.classList.add('hidden');
    }
}

function createUser() {
    const nome = document.getElementById('new-user-nome').value;
    const usuario = document.getElementById('new-user-usuario').value;
    const email = document.getElementById('new-user-email').value;
    const senha = document.getElementById('new-user-senha').value;
    const perfil = document.getElementById('new-user-perfil').value;
    
    // Pega a especialidade caso seja médico
    const especialidade = perfil === 'medico' ? document.getElementById('new-user-especialidade').value : null;

    if(!isNameValid(nome)) return alert("Nome inválido! Use apenas letras.");
    if(!usuario || !senha) return alert("Preencha Usuário e Senha.");
    if(!isEmailValid(email)) return alert("E-mail inválido! Use @gmail, @hotmail ou @yahoo.");
    if(db.users.some(u => u.usuario === usuario || u.email === email)) return alert("Usuário ou E-mail já cadastrados!");

    db.users.push({ id: Date.now().toString(), nome, usuario, email, senha, perfil, especialidade, ativo: true });
    saveDB();
    registerLog(`Cadastrou funcionário: ${nome} (${perfil})`, "USUARIO");
    
    document.getElementById('new-user-nome').value = '';
    document.getElementById('new-user-usuario').value = '';
    document.getElementById('new-user-email').value = '';
    document.getElementById('new-user-senha').value = '';
    
    renderUsersTable();
}

function deleteUser(id) {
    if(confirm("ATENÇÃO: Deseja realmente excluir este usuário?")) {
        const user = db.users.find(u => u.id === id);
        db.users = db.users.filter(u => u.id !== id);
        saveDB();
        registerLog(`Excluiu o usuário: ${user.nome}`, "USUARIO");
        renderUsersTable();
    }
}

function toggleUserStatus(id) {
    const user = db.users.find(u => u.id === id);
    if(user) {
        user.ativo = !user.ativo;
        saveDB();
        registerLog(`Alterou status de ${user.nome} para ${user.ativo ? 'Ativo' : 'Inativo'}`, "USUARIO");
        renderUsersTable();
    }
}

function openEditModal(id) {
    const user = db.users.find(u => u.id === id);
    if(!user) return;
    
    document.getElementById('edit-id').value = user.id;
    document.getElementById('edit-nome').value = user.nome;
    document.getElementById('edit-email').value = user.email;
    document.getElementById('edit-senha').value = ''; 
    
    const divEsp = document.getElementById('edit-div-especialidade');
    if(user.perfil === 'medico') {
        divEsp.classList.remove('hidden');
        document.getElementById('edit-especialidade').value = user.especialidade || 'Cardiologista';
    } else {
        divEsp.classList.add('hidden');
    }

    document.getElementById('modal-edit').classList.remove('hidden');
}

function closeEditModal() {
    document.getElementById('modal-edit').classList.add('hidden');
}

function saveUserEdit() {
    const id = document.getElementById('edit-id').value;
    const nome = document.getElementById('edit-nome').value;
    const email = document.getElementById('edit-email').value;
    const senha = document.getElementById('edit-senha').value;

    if(!isNameValid(nome)) return alert("Nome inválido!");
    if(!isEmailValid(email)) return alert("E-mail inválido!");

    const user = db.users.find(u => u.id === id);
    user.nome = nome;
    user.email = email;
    if(senha) user.senha = senha; 
    
    if(user.perfil === 'medico') {
        user.especialidade = document.getElementById('edit-especialidade').value;
    }

    saveDB();
    registerLog(`Editou os dados do usuário: ${user.nome}`, "USUARIO");
    closeEditModal();
    renderUsersTable();
}

function renderUsersTable() {
    const tbody = document.getElementById('table-users');
    const filtroEspec = document.getElementById('filter-especialidade').value;
    tbody.innerHTML = '';
    
    let usersToShow = db.users;

    // Aplica o filtro de especialidade (Se não for "TODOS", busca médicos daquela área)
    if(filtroEspec !== 'TODOS') {
        usersToShow = usersToShow.filter(u => u.perfil === 'medico' && u.especialidade === filtroEspec);
    }

    usersToShow.forEach(u => {
        const infoPerfil = u.perfil === 'medico' ? `Médico (${u.especialidade})` : u.perfil;
        
        tbody.innerHTML += `
            <tr>
                <td>${u.nome}</td>
                <td>${u.usuario}</td>
                <td>${u.email}</td>
                <td><strong>${infoPerfil.toUpperCase()}</strong></td>
                <td>${u.ativo ? '<span style="color:green">Ativo</span>' : '<span style="color:red">Inativo</span>'}</td>
                <td>
                    ${u.id !== currentUser.id ? `
                        <button class="warning" onclick="openEditModal('${u.id}')">Editar</button>
                        <button onclick="toggleUserStatus('${u.id}')">${u.ativo ? 'Desativar' : 'Ativar'}</button>
                        <button class="danger" onclick="deleteUser('${u.id}')">Excluir</button>
                    ` : 'Você'}
                </td>
            </tr>
        `;
    });
}

function renderLogs() {
    const filtro = document.getElementById('log-filter').value;
    const logContainer = document.getElementById('audit-logs');
    if(!logContainer) return;
    
    logContainer.innerHTML = '';
    const logsFiltrados = filtro === 'TODOS' ? db.logs : db.logs.filter(l => l.tipo === filtro);

    logsFiltrados.forEach(l => {
        logContainer.innerHTML += `<div class="log-item"><strong>${new Date(l.data).toLocaleString()} - ${l.usuarioNome}:</strong> ${l.acao}</div>`;
    });
}

// --- 8. FUNÇÕES DO ATENDENTE ---
function createPaciente() {
    const nome = document.getElementById('new-pac-nome').value;
    const usuario = document.getElementById('new-pac-usuario').value;
    const email = document.getElementById('new-pac-email').value;
    const senha = document.getElementById('new-pac-senha').value;

    if(!isNameValid(nome)) return alert("Nome inválido!");
    if(!usuario || !senha) return alert("Preencha Usuário e Senha.");
    if(!isEmailValid(email)) return alert("E-mail inválido!");
    if(db.users.some(u => u.usuario === usuario || u.email === email)) return alert("Usuário ou E-mail já cadastrados!");

    db.users.push({ id: Date.now().toString(), nome, usuario, email, senha, perfil: 'paciente', ativo: true });
    saveDB();
    registerLog(`Atendente cadastrou paciente: ${nome}`, "USUARIO");
    
    document.getElementById('new-pac-nome').value = '';
    document.getElementById('new-pac-usuario').value = '';
    document.getElementById('new-pac-email').value = '';
    document.getElementById('new-pac-senha').value = '';
    
    alert("Paciente cadastrado com sucesso!");
    renderPacientesEMedicos();
}

function renderPacientesEMedicos() {
    const tbody = document.getElementById('table-pacientes-medicos');
    if(!tbody) return;
    tbody.innerHTML = '';
    
    const lista = db.users.filter(u => u.perfil === 'paciente' || u.perfil === 'medico');
    lista.forEach(u => {
        const espInfo = u.perfil === 'medico' ? ` (${u.especialidade})` : '';
        tbody.innerHTML += `
            <tr>
                <td>${u.nome}</td>
                <td>${u.usuario}</td>
                <td><strong>${u.perfil.toUpperCase()}${espInfo}</strong></td>
                <td>${u.email}</td>
            </tr>
        `;
    });
}

function scheduleConsultation() {
    const usuPac = document.getElementById('agend-paciente').value;
    const usuMed = document.getElementById('agend-medico').value;
    const data = document.getElementById('agend-data').value;

    const pac = db.users.find(u => u.usuario === usuPac && u.perfil === 'paciente');
    const med = db.users.find(u => u.usuario === usuMed && u.perfil === 'medico');

    if(!pac || !med) return alert("Paciente ou Médico não encontrados! Verifique os nomes de usuário.");
    if(!data) return alert("Preencha a data e hora.");

    db.consultas.push({
        id: Date.now().toString(),
        idPaciente: pac.id,
        nomePaciente: pac.nome,
        idMedico: med.id,
        nomeMedico: med.nome,
        data: data,
        status: 'AGENDADA'
    });

    saveDB();
    registerLog(`Agendou consulta para paciente ${pac.nome} com dr(a) ${med.nome}`, "CONSULTA");
    alert("Consulta Agendada com Sucesso!");
}

// --- 9. FUNÇÕES DO MÉDICO / PACIENTE ---
function renderConsultasTable() {
    const tbody = document.getElementById('table-consultas');
    if(!tbody) return;
    tbody.innerHTML = '';
    
    const minhasConsultas = db.consultas.filter(c => 
        (currentUser.perfil === 'medico' && c.idMedico === currentUser.id) ||
        (currentUser.perfil === 'paciente' && c.idPaciente === currentUser.id)
    );

    minhasConsultas.forEach(c => {
        let botoesAcao = '';
        if (c.status === 'AGENDADA') {
            botoesAcao = `
                ${currentUser.perfil === 'medico' ? `<button onclick="changeConsultaStatus('${c.id}', 'REALIZADA')">Concluir</button>` : ''}
                <button class="danger" onclick="changeConsultaStatus('${c.id}', 'CANCELADA')">Cancelar</button>
            `;
        } else {
            botoesAcao = '<span style="color:gray;">Finalizada</span>';
        }

        tbody.innerHTML += `
            <tr>
                <td>${new Date(c.data).toLocaleString()}</td>
                <td>${c.nomeMedico}</td>
                <td>${c.nomePaciente}</td>
                <td><strong>${c.status}</strong></td>
                <td>${botoesAcao}</td>
            </tr>
        `;
    });
}

function renderMeusPacientes() {
    const tbody = document.getElementById('table-meus-pacientes');
    if(!tbody) return;
    tbody.innerHTML = '';

    // Busca pacientes únicos baseados nas consultas agendadas/realizadas do médico atual
    const minhasConsultas = db.consultas.filter(c => c.idMedico === currentUser.id);
    const pacientesIdsUnicos = [...new Set(minhasConsultas.map(c => c.idPaciente))];
    const meusPacientes = pacientesIdsUnicos.map(id => db.users.find(u => u.id === id)).filter(Boolean);

    if (meusPacientes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">Nenhum paciente encontrado nas suas consultas.</td></tr>';
        return;
    }

    meusPacientes.forEach(p => {
        tbody.innerHTML += `
            <tr>
                <td>${p.nome}</td>
                <td>${p.usuario}</td>
                <td>${p.email}</td>
            </tr>
        `;
    });
}

function changeConsultaStatus(idConsulta, novoStatus) {
    const c = db.consultas.find(x => x.id === idConsulta);
    if(c && c.status === 'AGENDADA') { 
        c.status = novoStatus;
        saveDB();
        registerLog(`Alterou status da consulta ${c.id} para ${novoStatus}`, "CONSULTA");
        renderConsultasTable();
    }
}

// Inicializa a aplicação configurando as visões
window.onload = () => {
    toggleSpecialty(); // Ajusta a visibilidade inicial do campo especialidade
    initApp();
};