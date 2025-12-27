console.log("👷 FUNCIONARIO.JS: Versão Atualizada Carregada...");

const API_BASE_URL = '/api';
const ID_KEY = 'funcionarioIdLogado';

// Variável global para guardar os dados do relatório e usar no PDF/Zap
window.dadosRelatorioAtual = [];

// --- VERIFICAÇÃO DE LOGIN ---
const userLogado = JSON.parse(localStorage.getItem('usuario'));
if (!userLogado || (userLogado.tipo !== 'funcionario' && userLogado.tipo !== 'admin')) {
    alert("Acesso restrito. Faça login.");
    window.location.href = 'login.html';
}

function getFuncionarioId() {
    return userLogado ? userLogado.id : 1;
}

function formatarMoeda(v) { return parseFloat(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function formatarData(d) { return d ? new Date(d).toLocaleString('pt-BR') : '-'; }

// ==========================================================
// 1. CARREGAR DADOS GERAIS (DASHBOARD)
// ==========================================================
async function carregarDashboardStats() {
    try {
        const res = await fetch(`${API_BASE_URL}/stats/dashboard`);
        const d = await res.json();
        
        if(document.getElementById('pedidos-pendentes')) document.getElementById('pedidos-pendentes').innerText = d.pedidosPendentes || 0;
        if(document.getElementById('produtos-cadastrados')) document.getElementById('produtos-cadastrados').innerText = d.produtosCadastrados || 0;
        if(document.getElementById('vendas-hoje')) document.getElementById('vendas-hoje').innerText = formatarMoeda(d.vendasHoje || 0);
        if(document.getElementById('estoque-baixo-valor')) document.getElementById('estoque-baixo-valor').innerText = d.estoqueBaixo || 0;
    } catch(e) { console.error("Erro Dashboard:", e); }
}

// ==========================================================
// 2. PEDIDOS (AGORA COM EXCLUIR)
// ==========================================================
async function carregarPedidos() {
    const tbody = document.getElementById('lista-pedidos-body');
    const msgVazio = document.getElementById('pedidos-nenhum');
    
    if(!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6">Carregando...</td></tr>';
    
    try {
        const res = await fetch(`${API_BASE_URL}/pedido/pendentes`);
        const lista = await res.json();

        if (lista.length === 0) {
            tbody.innerHTML = '';
            if(msgVazio) msgVazio.style.display = 'block';
            return;
        }
        if(msgVazio) msgVazio.style.display = 'none';

        tbody.innerHTML = lista.map(p => `
            <tr>
                <td>#${p.id}</td>
                <td>${p.nome_cliente || 'Cliente'}</td>
                <td>${formatarMoeda(p.valor_total)}</td>
                <td>${formatarData(p.data_pedido)}</td>
                <td><span style="background:#ffc107; padding:2px 5px; border-radius:4px; font-size:12px;">${p.status}</span></td>
                <td>
                    <div style="display:flex; gap:5px;">
                        <button onclick="concluirPedido(${p.id})" class="btn-primary" style="padding:5px 8px; font-size:0.8rem; background-color:#28a745; border:none;" title="Concluir">
                            <i class="fas fa-check"></i>
                        </button>
                        <button onclick="deletarPedido(${p.id})" class="btn-primary" style="padding:5px 8px; font-size:0.8rem; background-color:#dc3545; border:none;" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch(e) { tbody.innerHTML = '<tr><td colspan="6">Erro ao carregar.</td></tr>'; }
}

// --- FUNÇÃO DE CONCLUIR ---
window.concluirPedido = async (id) => {
    if(!confirm(`Concluir Pedido #${id}? Isso confirma que o produto foi entregue.`)) return;
    try {
        await fetch(`${API_BASE_URL}/pedido/${id}`, {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ status: 'concluido' })
        });
        alert("Pedido Concluído!");
        carregarPedidos();
        carregarDashboardStats();
    } catch(e) { alert("Erro ao concluir."); }
};

// --- NOVA FUNÇÃO DE EXCLUIR ---
window.deletarPedido = async (id) => {
    if(!confirm(`Tem certeza que deseja EXCLUIR o Pedido #${id}?\nEssa ação não pode ser desfeita.`)) return;
    
    try {
        const res = await fetch(`${API_BASE_URL}/pedido/${id}`, { method: 'DELETE' });
        
        if (res.ok) {
            alert("Pedido excluído com sucesso!");
            carregarPedidos();
            carregarDashboardStats();
        } else {
            alert("Erro ao excluir o pedido.");
        }
    } catch(e) { alert("Erro de conexão ao excluir."); }
};

// ==========================================================
// 3. ESTOQUE (TABELA + SELECT)
// ==========================================================
async function carregarEstoqueCompleto() {
    const tbody = document.getElementById('lista-estoque-body');
    const select = document.getElementById('mov-produto');
    
    try {
        const res = await fetch(`${API_BASE_URL}/estoque`);
        const lista = await res.json();

        // 1. Preenche a Tabela
        if(tbody) {
            tbody.innerHTML = lista.map(p => `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.nome}</td>
                    <td style="font-weight:bold; ${p.quantidade <= 5 ? 'color:red' : 'color:green'}">
                        ${p.quantidade} un
                    </td>
                    <td>${p.quantidade <= 5 ? '⚠️ Baixo' : 'OK'}</td>
                </tr>
            `).join('');
        }

        // 2. Preenche o Select
        if (select && select.options.length <= 1) { 
            select.innerHTML = '<option value="">Selecione um produto...</option>' + 
                lista.map(p => `<option value="${p.id}">${p.nome} (Atual: ${p.quantidade})</option>`).join('');
        }

    } catch(e) { console.error("Erro Estoque:", e); }
}

// Lógica do Formulário de Movimentação
document.getElementById('form-movimentacao-estoque')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const produtoId = formData.get('produtoId');
    let qtd = parseInt(formData.get('quantidade'));
    const tipo = formData.get('tipo');
    const motivo = formData.get('motivo');

    if (tipo === 'saida') qtd = -qtd;

    try {
        const res = await fetch(`${API_BASE_URL}/estoque`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                produto_id: produtoId,
                quantidade: qtd,
                origem: motivo,
                funcionarioId: getFuncionarioId()
            })
        });

        if (res.ok) {
            alert("Movimentação registrada com sucesso!");
            e.target.reset();
            carregarEstoqueCompleto();
            carregarDashboardStats();
        } else {
            alert("Erro ao registrar.");
        }
    } catch(e) { alert("Erro de conexão."); }
});

// ==========================================================
// 4. MARKETING (VISUALIZAÇÃO)
// ==========================================================
async function carregarMarketing() {
    try {
        const res = await fetch(`${API_BASE_URL}/banner/todos`);
        const lista = await res.json();
        const tbody = document.getElementById('lista-banners-body');
        if(tbody) tbody.innerHTML = lista.map(b => `<tr><td>${b.mensagem}</td><td>${b.prioridade}</td><td>${b.ativo ? '🟢' : '🔴'}</td></tr>`).join('');
    } catch(e) {}

    try {
        const res = await fetch(`${API_BASE_URL}/cupom/todos`);
        const lista = await res.json();
        const tbody = document.getElementById('lista-cupons-body');
        if(tbody) tbody.innerHTML = lista.map(c => `<tr><td><strong>${c.codigo}</strong></td><td>${c.tipo_desconto === 'percentual' ? c.valor_desconto + '%' : 'R$ '+c.valor_desconto}</td><td>${c.data_validade ? formatarData(c.data_validade).split(' ')[0] : '-'}</td><td>${c.ativo ? '🟢' : '🔴'}</td></tr>`).join('');
    } catch(e) {}
}

// ==========================================================
// 5. RELATÓRIOS (CORRIGIDO PARA BUSCAR HISTÓRICO)
// ==========================================================
window.gerarRelatorioEstoque = async function() {
    const area = document.getElementById('area-relatorio-estoque');
    if(!area) return;

    area.innerHTML = '<p>Carregando histórico...</p>';

    try {
        // Tenta buscar o histórico detalhado
        const res = await fetch(`${API_BASE_URL}/relatorios/estoque`);
        
        let lista = [];
        if (res.ok) {
            lista = await res.json();
        } else {
            // Se der erro 404 (rota não criada), usa o estoque atual como fallback
            console.warn("Rota de histórico não encontrada, usando estoque atual.");
            const resBackup = await fetch(`${API_BASE_URL}/estoque`);
            lista = await resBackup.json();
        }
        
        window.dadosRelatorioAtual = lista;

        if (lista.length === 0) {
            area.innerHTML = '<p>Nenhum dado encontrado.</p>';
            return;
        }

        // Monta o HTML
        let html = `
            <div style="background:#fff; padding:15px; border:1px solid #ddd; margin-bottom:15px; border-radius:8px;">
                <h4 style="margin-top:0;">Exportar:</h4>
                <div style="display:flex; gap:10px;">
                    <button onclick="baixarPDFRelatorio()" class="btn-primary" style="background:#dc3545;">📄 PDF</button>
                    <button onclick="baixarTXTRelatorio()" class="btn-primary" style="background:#6c757d;">📝 TXT</button>
                </div>
            </div>

            <div class="tabela-container-mobile">
                <table class="tabela-admin" id="tabela-para-pdf">
                    <thead>
                        <tr style="background:#f4f4f4;">
                            <th>Data/Ref</th>
                            <th>Produto</th>
                            <th>Qtd</th>
                            <th>Detalhe</th>
                        </tr>
                    </thead>
                    <tbody>`;
        
        lista.forEach(item => {
            // Lógica inteligente: serve tanto para histórico quanto para estoque atual
            const data = item.data_movimentacao ? formatarData(item.data_movimentacao) : `ID: ${item.id}`;
            const qtd = item.quantidade;
            const nome = item.nome_produto || item.nome;
            const detalhe = item.origem || item.tipo || (item.quantidade <= 5 ? 'Estoque Baixo' : 'OK');
            const cor = (item.tipo === 'saida' || item.quantidade <= 5) ? 'color:red' : 'color:green';

            html += `
                <tr>
                    <td>${data}</td>
                    <td>${nome}</td>
                    <td style="font-weight:bold; ${cor}">${qtd}</td>
                    <td>${detalhe}</td>
                </tr>`;
        });

        html += `</tbody></table></div>`;
        area.innerHTML = html;

    } catch(e) {
        console.error(e);
        area.innerHTML = '<p style="color:red;">Erro ao gerar relatório.</p>';
    }
};

// --- PDF ---
window.baixarPDFRelatorio = function() {
    if(!window.jspdf) return alert('Bibliotecas PDF não carregadas no HTML!');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.text("Relatório Maria Scent", 14, 15);
    doc.autoTable({ html: '#tabela-para-pdf', startY: 25 });
    doc.save(`Relatorio_${Date.now()}.pdf`);
};

// --- TXT ---
window.baixarTXTRelatorio = function() {
    if(!window.dadosRelatorioAtual || window.dadosRelatorioAtual.length === 0) return alert("Sem dados.");
    
    let txt = "RELATORIO MARIA SCENT\n======================\n";
    window.dadosRelatorioAtual.forEach(d => {
        const nome = d.nome_produto || d.nome;
        const qtd = d.quantidade;
        const info = d.origem || d.tipo || "Estoque Atual";
        txt += `${nome} | Qtd: ${qtd} | ${info}\n`;
    });
    
    const blob = new Blob([txt], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Relatorio_${Date.now()}.txt`;
    link.click();
};

// ==========================================================
// 6. NAVEGAÇÃO E START
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {
    // Exibe nome
    if(document.getElementById('boas-vindas-func')) {
        document.getElementById('boas-vindas-func').innerText = `Olá, ${userLogado.nome.split(' ')[0]}`;
    }

    // Carregamento Inicial
    carregarDashboardStats();
    carregarPedidos();
    carregarEstoqueCompleto();
    carregarMarketing();

    // Event Listeners Extras
    const btnRelatorio = document.getElementById('btn-gerar-relatorio-estoque');
    if(btnRelatorio) btnRelatorio.addEventListener('click', window.gerarRelatorioEstoque);

    // --- NAVEGAÇÃO (MANTIDA) ---
    const links = document.querySelectorAll('.menu a[href^="#"]');
    const sections = document.querySelectorAll('main section');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);

            sections.forEach(s => s.style.display = 'none');
            links.forEach(l => l.classList.remove('ativo'));

            const alvo = document.getElementById(targetId);
            if(alvo) {
                alvo.style.display = 'block';
                link.classList.add('ativo');
                
                // Recarrega dados ao abrir a aba
                if(targetId === 'modulo-relatorios') window.gerarRelatorioEstoque();
                if(targetId === 'modulo-pedidos') carregarPedidos();
                if(targetId === 'modulo-estoque') carregarEstoqueCompleto();
            }

            document.getElementById('sidebar').classList.remove('active');
            document.getElementById('sidebar-overlay').style.display = 'none';
        });
    });

    // Mobile Menu
    document.getElementById('menu-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.add('active');
        document.getElementById('sidebar-overlay').style.display = 'block';
    });
    document.getElementById('menu-close').addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('active');
        document.getElementById('sidebar-overlay').style.display = 'none';
    });
    document.getElementById('sidebar-overlay').addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('active');
        document.getElementById('sidebar-overlay').style.display = 'none';
    });
    document.getElementById('logout-sidebar').addEventListener('click', (e) => {
        e.preventDefault();
        if(confirm("Sair do sistema?")) {
            localStorage.clear();
            window.location.href = 'login.html';
        }
    });
});
