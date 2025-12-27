console.log("🔧 ADM.JS: Versão Final Sincronizada.");

const API_BASE_URL = '/api';
let produtoEmEdicaoId = null;
let dadosEstoqueCache = [];
window.dadosRelatorioAtual = [];

// --- SELETORES GLOBAIS ---
const formBanner = document.getElementById('form-banner');
const formProduto = document.getElementById("form-produto");
const formCupom = document.getElementById('form-cupom');
const formEstoque = document.getElementById('form-estoque');
const formRelatorio = document.getElementById('form-relatorio');
const formDisparo = document.getElementById('form-disparo-massivo');

// --- AUXILIARES ---
function exibirNotificacao(msg, tipo='sucesso') {
    const icon = tipo === 'erro' ? '❌' : '✅';
    setTimeout(() => alert(`${icon} ${msg}`), 100);
}

function exibirConfirmacao(msg) {
    return Promise.resolve(confirm(msg));
}

function formatarMoeda(v) {
    return parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataHora(d) {
    return d ? new Date(d).toLocaleString('pt-BR') : '-';
}

function formatarDataInput(d) {
    if (!d) return '';
    const date = new Date(d);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
}

// ==========================================================
// 1. DASHBOARD (SINCRONIZADO COM SEUS IDs)
// ==========================================================
window.carregarMetricasDashboard = async function() {
    console.log("📊 Dashboard: Atualizando...");
    try {
        const res = await fetch(`${API_BASE_URL}/stats/dashboard`);
        if (!res.ok) throw new Error(`Erro API: ${res.status}`);
        
        const d = await res.json();
        
        // Helper seguro
        const set = (id, val, isMoney = false) => {
            const el = document.getElementById(id);
            if(el) {
                // Se o valor for null ou undefined, usa 0
                let valorFinal = (val === null || val === undefined) ? 0 : val;
                if(isMoney) el.innerText = formatarMoeda(valorFinal);
                else el.innerText = valorFinal;
            }
        };

        // IDs exatos do seu HTML
        set('vendas-hoje', d.vendasHoje, true);
        set('produtos-cadastrados', d.produtosCadastrados);
        set('venda-total', d.vendaTotal, true);
        set('pedidos-pendentes', d.pedidosPendentes);
        set('estoque-baixo-valor', d.estoqueBaixo);
        set('rentabilidade-mensal', d.rentabilidadeMensal, true);
        
    } catch(e) { console.error("Erro Dash:", e); }
};

window.carregarDetalhesEstoqueBaixo = async function() {
    const div = document.getElementById('estoque-baixo-detalhes');
    if(!div) return;
    try {
        const res = await fetch(`${API_BASE_URL}/stats/estoque-baixo`);
        const l = await res.json();
        div.innerHTML = l.length > 0
            ? `<ul style="padding-left:15px; margin:5px 0;">${l.slice(0,3).map(p=>`<li style="font-size:11px;"><b>${p.nome}</b>: ${p.quantidade} un.</li>`).join('')}</ul>`
            : '<span style="color:green; font-size:11px;">Estoque Ok!</span>';
    } catch(e) { div.innerHTML = '-'; }
};
// --- FUNÇÃO NOVA: CRIA OS BOTÕES DE FILTRO ---
window.initGraficoControles = function() {
    const ctx = document.getElementById('grafico-caixa');
    // Evita criar duplicado se já existir
    if(!ctx || document.getElementById('controles-grafico')) return;

    const div = document.createElement('div');
    div.id = 'controles-grafico';
    div.style.marginBottom = '15px';
    div.style.textAlign = 'right';

    // Cria os botões Dia | Mês | Ano
    ['dia', 'mes', 'ano'].forEach(p => {
        const btn = document.createElement('button');
        btn.innerText = p.charAt(0).toUpperCase() + p.slice(1); // Capitaliza
        btn.style.cssText = "margin-left:5px; padding:5px 15px; cursor:pointer; background:#f8f9fa; border:1px solid #ddd; border-radius:4px;";
        
        // Ao clicar, recarrega o gráfico com o novo filtro
        btn.onclick = () => {
            // Remove destaque dos outros
            div.querySelectorAll('button').forEach(b => b.style.background = '#f8f9fa');
            // Destaca o atual
            btn.style.background = '#e2e6ea';
            window.carregarGraficoFluxoCaixa(p);
        };
        
        div.appendChild(btn);
    });

    // Insere ANTES do gráfico
    ctx.parentNode.insertBefore(div, ctx);
};

// --- FUNÇÃO ATUALIZADA: CARREGA O GRÁFICO COM FILTRO ---
window.carregarGraficoFluxoCaixa = async function(periodo = 'dia') {
    // Garante que os botões existam
    window.initGraficoControles();

    const ctx = document.getElementById('grafico-caixa');
    if(!ctx || typeof Chart === 'undefined') return;

    try {
        // Chama a API passando o periodo (?periodo=mes)
        const res = await fetch(`${API_BASE_URL}/stats/fluxo-caixa?periodo=${periodo}`);
        if(!res.ok) return;
        const d = await res.json();
        
        if(window.meuGrafico) window.meuGrafico.destroy();
        
        window.meuGrafico = new Chart(ctx, {
            type: 'bar',
            data: { 
                labels: d.labels || [], 
                datasets: [{ 
                    label: `Faturamento (${periodo})`, 
                    data: d.data || [], 
                    backgroundColor: '#bfa14a',
                    borderRadius: 4
                }] 
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    } catch(e) { console.error("Erro Grafico", e); }
};

// ==========================================================
// 2. PEDIDOS (USEI AS CLASSES DO SEU CSS NOVO)
// ==========================================================
window.carregarListaPedidos = async function() {
    const tbody = document.getElementById('lista-pedidos-body');
    const divNenhum = document.getElementById('pedidos-nenhum');
    if(!tbody) return;

    try {
        const res = await fetch(`${API_BASE_URL}/pedido/pendentes`);
        const l = await res.json();
        
        if(!l || l.length === 0) {
            tbody.innerHTML=''; 
            if(divNenhum) divNenhum.style.display='block'; 
            return; 
        }
        if(divNenhum) divNenhum.style.display='none';
        
        tbody.innerHTML = l.map(p => `
            <tr>
                <td><strong>#${p.id}</strong></td>
                <td>${p.nome_cliente || 'Cliente'} <br> <small>${formatarDataHora(p.data_pedido)}</small></td>
                <td><strong>${formatarMoeda(p.valor_total)}</strong></td>
                <td>
                    <span class="badge-status" style="background:${p.status==='concluido'?'#d4edda':'#fff3cd'}; color:${p.status==='concluido'?'green':'#856404'};">
                        ${p.status}
                    </span>
                </td>
                <td>
                    <div class="acoes-group-botoes">
                        <button onclick="concluirPedido(${p.id})" class="btn-acao-adm btn-concluir-adm" title="Concluir">
                            <i class="fas fa-check"></i>
                        </button>
                        
                        <button onclick="verPedidoDetalhes(${p.id})" class="btn-acao-adm" title="Ver">
                            <i class="fas fa-eye"></i>
                        </button>

                        <button onclick="deletarPedido(${p.id})" class="btn-acao-adm btn-excluir-adm" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch(e) { console.error(e); }
};

window.concluirPedido = async (id) => {
    if(!confirm('Concluir entrega?')) return;
    await baixarEstoquePedido(id);
    await fetch(`${API_BASE_URL}/pedido/${id}`, { 
        method: 'PUT', headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ status: 'concluido' }) 
    });
    carregarListaPedidos(); carregarMetricasDashboard();
};

window.deletarPedido = async (id) => {
    if(!confirm('Excluir pedido?')) return;
    await fetch(`${API_BASE_URL}/pedido/${id}`, { method: 'DELETE' });
    carregarListaPedidos(); carregarMetricasDashboard();
};

// Local: Perto da linha 250 do seu adm.js

async function baixarEstoquePedido(id) {
    try {
        const res = await fetch(`${API_BASE_URL}/pedido/${id}`);
        const p = await res.json();
        if(p.itens) {
            // CORREÇÃO: Usamos Promise.all para executar todas as requisições em paralelo
            const promessas = p.itens.map(item => {
                return fetch(`${API_BASE_URL}/estoque`, {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        // Usa `item.produto_id` (o correto do banco)
                        produto_id: item.produto_id, 
                        // A quantidade precisa ser negativa para SAÍDA
                        quantidade: -Math.abs(item.quantidade),
                        origem: `Venda Pedido #${id}`, // Origem mais clara
                        funcionarioId: 1
                    })
                });
            });
             // Espera que todas as requisições sejam concluídas
            await Promise.all(promessas); 
        }
    } catch(e) { 
        console.error("Erro ao dar baixa em estoque:", e);
    }
}

window.verPedidoDetalhes = async (id) => {
    try {
        const res = await fetch(`${API_BASE_URL}/pedido/${id}`);
        const p = await res.json();
        let itens = p.itens ? p.itens.map(i => `- ${i.quantidade}x ${i.nome_produto} (${formatarMoeda(i.preco_unitario)})`).join('\n') : 'Sem itens';
        alert(`PEDIDO #${id}\n\nCliente: ${p.nome_cliente}\nTotal: ${formatarMoeda(p.valor_total)}\n\nITENS:\n${itens}`);
    } catch(e) { alert('Erro ao carregar detalhes.'); }
}

// ==========================================================
// 3. PRODUTOS
// ==========================================================
window.carregarListaProdutos = async function() {
    const ul = document.getElementById('lista-produtos');
    if(!ul) return;
    ul.innerHTML = '<li>Carregando...</li>';
    try {
        const res = await fetch(`${API_BASE_URL}/produtos`);
        const l = await res.json();
        if(l.length===0) { ul.innerHTML='<li>Nenhum produto.</li>'; return; }
        
        ul.innerHTML = l.slice(0, 5).map(p => `
            <li>
                <div class="prod-info"><strong>${p.nome}</strong> <small>R$ ${parseFloat(p.preco).toFixed(2)} | Est: ${p.estoque}</small></div>
                <div class="btn-acao-group">
                    <button class="btn-editar" onclick="editarProduto(${p.id})">Editar</button>
                    <button class="btn-deletar" onclick="deletarProduto(${p.id})">Excluir</button>
                </div>
            </li>
        `).join('');
        
        if(!document.getElementById('btn-ver-estoque-wrapper')) {
            const div = document.createElement('div');
            div.id = 'btn-ver-estoque-wrapper';
            div.style.cssText = 'text-align:center; margin-top:15px;';
            div.innerHTML = `<button onclick="document.querySelector('a[href=\\'#modulo-estoque\\']').click()" class="btn-primary" style="background:#6c757d;">Ver Estoque Completo</button>`;
            ul.parentNode.appendChild(div);
        }
    } catch(e) { ul.innerHTML='<li>Erro ao carregar.</li>'; }
};

window.editarProduto = async (id) => {
    try {
        const res = await fetch(`${API_BASE_URL}/produtos/${id}`);
        const p = await res.json();
        const f = formProduto;
        if(!f) return;

        f.querySelector('[name="nome"]').value=p.nome; 
        f.querySelector('[name="linha"]').value=p.linha; 
        f.querySelector('[name="categoria"]').value=p.categoria; 
        f.querySelector('[name="preco"]').value=p.preco; 
        f.querySelector('[name="custo_unitario"]').value=p.custo_unitario||''; 
        f.querySelector('[name="estoque"]').value=p.estoque; 
        f.querySelector('[name="descricao"]').value=p.descricao||'';
        
        ['destaque','promocao','exibir_index','exibir_page1','exibir_page2'].forEach(k => {
            const ck = f.querySelector(`[name="${k}"]`);
            if(ck) ck.checked = (p[k] === 1);
        });
        
        const inputUrl = document.getElementById('url-imagem');
        if(inputUrl) {
             inputUrl.value = p.caminho_imagem || p.imagem || '';
             atualizarPreviewImagem();
        }

        produtoEmEdicaoId=id; 
        f.querySelector('button[type="submit"]').textContent='Atualizar Produto'; 
        const btnCancel = document.getElementById('btn-cancelar-edicao-produto');
        if(btnCancel) btnCancel.style.display='inline-block';
        
        document.querySelector('a[href="#modulo-adicionar-produto"]').click();
        window.scrollTo({top:0,behavior:'smooth'});

    } catch(e) { alert('Erro ao buscar produto.'); }
};

window.deletarProduto = async (id) => {
    if(!confirm('Excluir?')) return;
    await fetch(`${API_BASE_URL}/produtos/${id}`, {method:'DELETE'});
    carregarListaProdutos(); carregarListaEstoque(); carregarMetricasDashboard();
};

window.resetarFormularioProduto = function() {
    if(!formProduto) return;
    formProduto.reset();
    produtoEmEdicaoId = null;
    formProduto.querySelector('button[type="submit"]').textContent = 'Salvar Produto';
    const btnCancel = document.getElementById('btn-cancelar-edicao-produto');
    if(btnCancel) btnCancel.style.display = 'none';
    atualizarPreviewImagem();
}

window.atualizarPreviewImagem = function() {
    const inputUrl = document.getElementById('url-imagem');
    const imgPreview = document.getElementById('img-preview');
    const msgSemImagem = document.getElementById('msg-sem-imagem');
    if(!inputUrl || !imgPreview) return;

    const url = inputUrl.value.trim();
    if (url) {
        imgPreview.src = url;
        imgPreview.style.display = 'block';
        if(msgSemImagem) msgSemImagem.style.display = 'none';
        imgPreview.onerror = function() {
            imgPreview.style.display = 'none';
            if(msgSemImagem) { msgSemImagem.innerText = "Erro."; msgSemImagem.style.display = 'block'; }
        };
    } else {
        imgPreview.style.display = 'none';
        if(msgSemImagem) { msgSemImagem.innerText = "Prévia"; msgSemImagem.style.display = 'block'; }
    }
}

// SUBSTITUA SUA FUNÇÃO carregarListaEstoque
window.carregarListaEstoque = async function() {
    const tbody = document.getElementById('lista-estoque');
    const sel = document.getElementById('estoque-produto-id');
    console.log("--- DEBUG: Carregando Lista Estoque ---");

    try {
        const res = await fetch(`${API_BASE_URL}/estoque`);
        if (!res.ok) {
            console.error(`[API ERROR] Falha ao carregar lista. Status: ${res.status}`);
            throw new Error(`Falha API Lista: ${res.status}`);
        }
        
        const l = await res.json();
        dadosEstoqueCache = l;
        console.log(`[DATA CHECK] Produtos recebidos: ${l.length}`);
        
        if(sel) {
           console.log(`[RENDER CHECK] Preenchendo Dropdown com ${l.length} itens.`);
           sel.innerHTML = '<option value="">Selecione...</option>' + l.map(i => `<option value="${i.id}">${i.nome} (${i.quantidade})</option>`).join('');
        }
        
        renderizarTabelaEstoque(l);
        console.log("--- DEBUG: Fim Lista Estoque OK ---");
    } catch(e) { 
        console.error("ERRO CRÍTICO no carregamento da Lista de Estoque:", e);
        if(tbody) tbody.innerHTML = `<tr><td colspan="5">Erro ao carregar lista: ${e.message}</td></tr>`;
    }
};
// Local: Perto da linha 375 do seu código

function renderizarTabelaEstoque(lista) {
    // 🚨 CORREÇÃO: Tente procurar o body se o ID principal falhar, ou use o ID do body (ex: lista-estoque-body)
    const tbody = document.getElementById('lista-estoque') || document.getElementById('lista-estoque-body');
    
    if(!tbody) {
        console.error("ERRO FATAL: TBODY da lista de estoque não encontrado. Verifique se o ID é 'lista-estoque' ou 'lista-estoque-body'.");
        return;
    }
    
    if(lista.length === 0) { 
        tbody.innerHTML = '<tr><td colspan="5">Vazio.</td></tr>'; 
        return; 
    }

    tbody.innerHTML = lista.map(i => `
        <tr>
            <td>${i.id}</td>
            <td>${i.nome}</td>
            <td style="${i.quantidade<=5?'color:red;font-weight:bold':''}">${i.quantidade}</td>
            <td>
                <button class="btn-editar" onclick="editarProduto(${i.id})"><i class="fas fa-edit"></i></button>
                <button class="btn-primary" style="padding:8px 12px;" onclick="verHistorico(${i.id})"><i class="fas fa-list"></i></button>
            </td>
        </tr>
    `).join('');
}
// SUBSTITUA SUA FUNÇÃO verHistorico
window.verHistorico = async (id) => {
    const modal = document.getElementById('modal-historico');
    const corpo = document.getElementById('modal-historico-corpo');
    
    if(!modal) return;
    
    corpo.innerHTML = 'Carregando...';
    modal.style.display = 'flex';
    
    try {
        const res = await fetch(`${API_BASE_URL}/estoque/historico/${id}`);
        
        if (!res.ok) {
            // Se falhar, tenta pegar a mensagem de erro detalhada do servidor
            let mensagemErro = `Falha ao buscar Histórico. Status: ${res.status}.`;
            try {
                const errJson = await res.json();
                mensagemErro = errJson.mensagem || errJson.detalhes || mensagemErro;
            } catch (e) {
                // Se nem o JSON vier, use o status.
            }
            throw new Error(mensagemErro);
        }
        
        const h = await res.json();
        
        corpo.innerHTML = h.length ? 
            `<table class="tabela-admin"><thead><tr><th>Data</th><th>Tipo</th><th>Qtd</th><th>Origem</th></tr></thead><tbody>${h.map(m=>`<tr><td>${formatarDataHora(m.data_movimentacao)}</td><td>${m.tipo}</td><td>${m.quantidade}</td><td>${m.origem}</td></tr>`).join('')}</tbody></table>` 
            : '<p>Sem histórico de movimentações para este produto.</p>';

    } catch(e) { 
        console.error("ERRO Histórico Estoque:", e.message);
        corpo.innerHTML = `
            <p style="color:red; font-weight:bold;">Falha ao Carregar Histórico:</p>
            <p>${e.message}</p>
            <p>Verifique o console (F12) para mais detalhes do erro na API.</p>
        `;
    }
};
// ==========================================================
// 5. MARKETING
// ==========================================================
window.carregarListaBanners = async function() {
    const ul = document.getElementById('lista-banners');
    if(!ul) return;
    const res = await fetch(`${API_BASE_URL}/banner/todos`);
    const l = await res.json();
    ul.innerHTML = l.map(b => `<li><div>${b.mensagem} (${b.ativo?'Ativo':'Off'})</div> <button class="btn-deletar" onclick="removerItem('banner',${b.id})"><i class="fas fa-trash"></i></button></li>`).join('');
};

window.carregarListaCupons = async function() {
    const ul = document.getElementById('lista-cupons');
    if(!ul) return;
    const res = await fetch(`${API_BASE_URL}/cupom/todos`);
    const l = await res.json();
    ul.innerHTML = l.map(c => `<li><div>${c.codigo} (${c.ativo?'Ativo':'Off'})</div> <button class="btn-deletar" onclick="removerItem('cupom',${c.id})"><i class="fas fa-trash"></i></button></li>`).join('');
};

window.removerItem = async (tipo, id) => {
    if(!confirm('Remover?')) return;
    await fetch(`${API_BASE_URL}/${tipo}/${id}`, {method:'DELETE'});
    if(tipo==='banner') carregarListaBanners(); else carregarListaCupons();
};

// ==========================================================
// 6. RELATÓRIOS (CORRIGIDO)
// ==========================================================

// Função que abre o modal com os dados recebidos
window.abrirModalRelatorio = function(tipo, dados) {
    const modal = document.getElementById('modal-historico');
    const corpo = document.getElementById('modal-historico-corpo');
    const titulo = document.getElementById('modal-historico-titulo');
    
    modal.style.display = 'flex';
    window.dadosRelatorioAtual = dados;

    let htmlTabela = '';
    
    if (tipo === 'vendas') {
        titulo.innerText = 'Relatório de Vendas';
        htmlTabela = `
            <table id="tabela-relatorio-impressao" class="tabela-admin" style="width:100%">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Data</th>
                        <th>Cliente</th>
                        <th>Status</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${dados.map(d => `
                        <tr>
                            <td>${d.id}</td>
                            <td>${new Date(d.data_pedido).toLocaleString('pt-BR')}</td>
                            <td>${d.nome_cliente || 'Anônimo'}</td>
                            <td>${d.status}</td>
                            <td>${parseFloat(d.valor_total).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div style="margin-top:15px; font-weight:bold; text-align:right;">
                Total no Período: ${dados.reduce((acc, curr) => acc + parseFloat(curr.valor_total || 0), 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}
            </div>
        `;
    } else {
        // Fallback para relatório de estoque (se quiser implementar no futuro)
        titulo.innerText = 'Relatório';
        htmlTabela = '<p>Tipo de relatório não definido.</p>';
    }

    corpo.innerHTML = `
        <button onclick="baixarPDFRelatorio('${tipo}')" class="btn-primary" style="margin-bottom:15px;">
            <i class="fas fa-file-pdf"></i> Baixar PDF
        </button> 
        <br>
        ${htmlTabela}
    `;
};
// Função de Baixar PDF
window.baixarPDFRelatorio = function(tipo) {
    // Acessa a biblioteca importada no page-adm.html
    const { jsPDF } = window.jspdf; 
    if (!jsPDF) return alert('Biblioteca PDF não carregada. Verifique sua internet.');

    const doc = new jsPDF();
    
    // Título do PDF
    doc.setFontSize(18);
    doc.text(tipo === 'vendas' ? "Relatório de Vendas - Maria Scent" : "Relatório", 14, 22);
    
    doc.setFontSize(11);
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 30);

    // Gera a tabela a partir do HTML específico do modal
    doc.autoTable({ 
        html: '#tabela-relatorio-impressao',
        startY: 35,
        theme: 'grid',
        styles: { fontSize: 8 },
        // >>> AQUI ESTÁ A CORREÇÃO: Define a cor do topo (FillColor) e do texto (TextColor)
        headStyles: { 
            fillColor: [191, 161, 74], // RGB da cor DOURADA (#bfa14a)
            textColor: 255 // Cor do texto branco (para contrastar com o dourado)
        } 
        // <<< FIM DA CORREÇÃO
    });

    doc.save(`Relatorio_${tipo}_${new Date().toISOString().slice(0,10)}.pdf`);
};
// ==========================================================
// 7. INICIALIZAÇÃO
// ==========================================================
document.addEventListener("DOMContentLoaded", () => {
    
    carregarMetricasDashboard();
    carregarGraficoFluxoCaixa();
    carregarDetalhesEstoqueBaixo();
    carregarListaProdutos();
    carregarListaEstoque();

    // Navegação Sidebar
    document.querySelectorAll(".menu a[href^='#']").forEach(link => {
        link.addEventListener("click", e => {
            e.preventDefault();
            const id = link.getAttribute('href').substring(1);
            document.querySelectorAll("main > section").forEach(s => s.style.display='none');
            const alvo = document.getElementById(id);
            if(alvo) alvo.style.display='block';
            document.querySelectorAll('.menu a').forEach(l => l.classList.remove('ativo'));
            link.classList.add('ativo');
            
            if(id === 'modulo-pedidos') carregarListaPedidos();
            if(id === 'modulo-estoque') carregarListaEstoque();
            if(id === 'modulo-banner') carregarListaBanners();
            if(id === 'modulo-cupons') carregarListaCupons();
            
            document.getElementById('sidebar').classList.remove('active');
            if(document.getElementById('sidebar-overlay')) document.getElementById('sidebar-overlay').style.display='none';
        });
    });
// Local: Dentro do document.addEventListener("DOMContentLoaded", ...) no seu adm.js

if(formRelatorio) {
    formRelatorio.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const dataInicio = formRelatorio.querySelector('[name="data_inicio"]').value;
        const dataFim = formRelatorio.querySelector('[name="data_fim"]').value;

        if(!dataInicio || !dataFim) return exibirNotificacao("Selecione as datas.", 'erro');
        
        exibirNotificacao("Gerando Relatórios de Vendas e Estoque...", 'sucesso');

        try {
            // 1. BUSCA RELATÓRIO DE VENDAS
            const resVendas = await fetch(`${API_BASE_URL}/relatorios/vendas?data_inicio=${dataInicio}&data_fim=${dataFim}`);
            if(!resVendas.ok) throw new Error("Erro ao buscar Vendas.");
            const dadosVendas = await resVendas.json();

            // 2. BUSCA RELATÓRIO DE ESTOQUE
            const resEstoque = await fetch(`${API_BASE_URL}/relatorios/estoque?data_inicio=${dataInicio}&data_fim=${dataFim}`);
            if(!resEstoque.ok) throw new Error("Erro ao buscar Estoque.");
            const dadosEstoque = await resEstoque.json();

            // 3. ABRE O MODAL UNIFICADO
            abrirModalRelatorioUnificado(dadosVendas, dadosEstoque, dataInicio, dataFim);

        } catch(erro) { 
            console.error(erro);
            exibirNotificacao(`Erro ao gerar relatório: ${erro.message || 'Verifique o console.'}`, 'erro');
        }
    });
}
    // Mobile
    document.getElementById('menu-toggle')?.addEventListener('click', ()=>{
        document.getElementById('sidebar').classList.add('active');
        document.getElementById('sidebar-overlay').style.display='block';
    });
    document.getElementById('menu-close')?.addEventListener('click', ()=>{
        document.getElementById('sidebar').classList.remove('active');
        document.getElementById('sidebar-overlay').style.display='none';
    });

    document.getElementById('logout-sidebar')?.addEventListener('click', (e)=>{
        e.preventDefault(); localStorage.clear(); window.location.href='login.html';
    });

// Adicione este bloco dentro do document.addEventListener("DOMContentLoaded", ...)
// onde ficam os outros listeners de formulário.

// Local: No seu adm.js, dentro do document.addEventListener("DOMContentLoaded", ...)

if(formEstoque) {
    formEstoque.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const fd = new FormData(formEstoque);
        const d = Object.fromEntries(fd.entries());
        
        const produtoId = d.produto_id;
        const tipo = d.tipo_movimentacao;
        let quantidade = parseInt(d.quantidade);

        // --- 1. VALIDAÇÃO RÁPIDA (Frontend) ---
        if (!produtoId || isNaN(parseInt(produtoId))) {
             return exibirNotificacao('ERRO: Selecione um produto válido.', 'erro');
        }
        if (isNaN(quantidade) || quantidade <= 0) {
            return exibirNotificacao('Quantidade inválida. Deve ser um número positivo.', 'erro');
        }
        if (tipo !== 'entrada' && tipo !== 'saida') {
            return exibirNotificacao('Tipo de movimentação inválido.', 'erro');
        }
        
        // --- 2. AJUSTE DE QUANTIDADE PARA O BACKEND ---
        // Se for SAÍDA, a quantidade deve ser negativa.
        if (tipo === 'saida') {
            quantidade = -Math.abs(quantidade); 
        }
        
        try {
            const payload = {
                produto_id: produtoId,
                quantidade: quantidade, 
                origem: d.observacao || `Movimentação ${tipo} manual`, 
                funcionarioId: 1
            };
            
            const res = await fetch(`${API_BASE_URL}/estoque`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(payload)
            });

            // --- 3. TRATAMENTO DE ERRO ROBUSTO (CRÍTICO) ---
            if (!res.ok) {
                const status = res.status;
                let mensagemErro = `Falha na API: Status ${status}.`;
                try {
                    // Tenta ler a mensagem de erro detalhada do backend
                    const errJson = await res.json();
                    mensagemErro = errJson.mensagem || errJson.detalhes || mensagemErro;
                } catch(e) {
                    mensagemErro = `Erro ${status}: O backend não retornou JSON válido.`;
                }
                throw new Error(mensagemErro);
            }

            // --- 4. SUCESSO ---
            exibirNotificacao(`Movimentação de ${tipo} registrada!`);
            formEstoque.reset();
            carregarListaEstoque();
            carregarMetricasDashboard();

        } catch(err) {
            console.error('Erro ao registrar estoque (Frontend):', err);
            // Exibe a mensagem de erro exata que conseguimos ler do backend (ou a falha de rede)
            exibirNotificacao(err.message || 'Erro de comunicação desconhecido.', 'erro');
        }
    });
}
    // Submit Produto
    if(formProduto) {
        formProduto.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(formProduto);
            const d = Object.fromEntries(fd.entries());
            ['destaque','promocao','exibir_index','exibir_page1','exibir_page2'].forEach(k => {
                d[k] = formProduto.querySelector(`[name="${k}"]`).checked ? 1 : 0;
            });
            if(produtoEmEdicaoId) d.estoque_atualizado = d.estoque; else d.estoque_inicial = d.estoque;
            if(document.getElementById('url-imagem')) d.imagem = document.getElementById('url-imagem').value;

            try {
                const url = produtoEmEdicaoId ? `${API_BASE_URL}/produtos/${produtoEmEdicaoId}` : `${API_BASE_URL}/produtos`;
                const method = produtoEmEdicaoId ? 'PUT' : 'POST';
                await fetch(url, { method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(d) });
                exibirNotificacao('Salvo!');
                resetarFormularioProduto();
                carregarListaProdutos();
                carregarMetricasDashboard();
            } catch(err) { alert('Erro.'); }
        });
    }
    
    document.getElementById('btn-cancelar-edicao-produto')?.addEventListener('click', resetarFormularioProduto);
    document.getElementById('modal-historico-fechar')?.addEventListener('click', () => {
        document.getElementById('modal-historico').style.display = 'none';
    });
    

    if(formBanner) formBanner.addEventListener('submit', async e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(formBanner).entries());
        d.ativo = d.ativo ? 1 : 0;
        await fetch(`${API_BASE_URL}/banner`, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(d)});
        alert('Salvo'); formBanner.reset(); carregarListaBanners();
    });
    
    if(formCupom) formCupom.addEventListener('submit', async e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(formCupom).entries());
        d.ativo = d.ativo ? 1 : 0;
        await fetch(`${API_BASE_URL}/cupom`, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(d)});
        alert('Salvo'); formCupom.reset(); carregarListaCupons();
    });
});
// Adicione esta nova função no seu adm.js (ela substitui a lógica antiga do abrirModalRelatorio)

window.abrirModalRelatorioUnificado = function(dadosVendas, dadosEstoque, dataInicio, dataFim) {
    const modal = document.getElementById('modal-historico');
    const corpo = document.getElementById('modal-historico-corpo');
    const titulo = document.getElementById('modal-historico-titulo');
    
    modal.style.display = 'flex';
    titulo.innerText = `Relatório Completo (${dataInicio} a ${dataFim})`;
    
    // --- FUNÇÕES DE RENDERIZAÇÃO ---

    const renderVendas = (dados) => {
        const totalVendas = dados.reduce((acc, curr) => acc + parseFloat(curr.valor_total || 0), 0);
        return `
            <table id="tabela-vendas-impressao" class="tabela-admin" style="width:100%">
                <thead><tr><th>ID</th><th>Data</th><th>Cliente</th><th>Status</th><th>Total</th></tr></thead>
                <tbody>
                    ${dados.map(d => `
                        <tr>
                            <td>${d.id}</td>
                            <td>${new Date(d.data_pedido).toLocaleString('pt-BR')}</td>
                            <td>${d.nome_cliente || 'Anônimo'}</td>
                            <td>${d.status}</td>
                            <td>${formatarMoeda(d.valor_total)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div style="margin-top:15px; font-weight:bold; text-align:right;">
                TOTAL DE VENDAS: ${formatarMoeda(totalVendas)}
            </div>
        `;
    };

    const renderEstoque = (dados) => {
        return `
            <table id="tabela-estoque-impressao" class="tabela-admin" style="width:100%">
                <thead><tr><th>Data/Hora</th><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Origem</th></tr></thead>
                <tbody>
                    ${dados.map(d => `
                        <tr>
                            <td>${new Date(d.data_hora).toLocaleString('pt-BR')}</td>
                            <td>${d.nome_produto}</td>
                            <td style="color:${d.tipo === 'saida' ? 'red' : 'green'}; font-weight:bold;">${d.tipo.toUpperCase()}</td>
                            <td>${d.quantidade}</td>
                            <td>${d.origem}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    };

    // --- MONTAGEM DA INTERFACE COM ABAS ---
    const htmlVendas = dadosVendas.length > 0 ? renderVendas(dadosVendas) : '<p>Nenhuma venda encontrada no período.</p>';
    const htmlEstoque = dadosEstoque.length > 0 ? renderEstoque(dadosEstoque) : '<p>Nenhuma movimentação de estoque encontrada no período.</p>';

    corpo.innerHTML = `
        <div id="abas-relatorio" style="margin-bottom:15px;">
            <button class="btn-aba-relatorio" data-tab="vendas" onclick="alternarAbaRelatorio('vendas')">
                Vendas (${dadosVendas.length})
            </button>
            <button class="btn-aba-relatorio" data-tab="estoque" onclick="alternarAbaRelatorio('estoque')">
                Estoque (${dadosEstoque.length})
            </button>
        </div>
        
        <div id="conteudo-vendas" class="conteudo-relatorio" style="display:block;">
            <button onclick="baixarPDFRelatorio('vendas')" class="btn-primary" style="margin-bottom:15px;"><i class="fas fa-file-pdf"></i> PDF Vendas</button>
            ${htmlVendas}
        </div>
        
        <div id="conteudo-estoque" class="conteudo-relatorio" style="display:none;">
            <button onclick="baixarPDFRelatorio('estoque')" class="btn-primary" style="margin-bottom:15px;"><i class="fas fa-file-pdf"></i> PDF Estoque</button>
            ${htmlEstoque}
        </div>
    `;

    // Função para alternar abas (deve ser global ou definida aqui)
    window.alternarAbaRelatorio = (tab) => {
        document.querySelectorAll('.conteudo-relatorio').forEach(c => c.style.display = 'none');
        document.getElementById(`conteudo-${tab}`).style.display = 'block';
        
        document.querySelectorAll('.btn-aba-relatorio').forEach(b => b.style.backgroundColor = '#f8f9fa');
        document.querySelector(`.btn-aba-relatorio[data-tab="${tab}"]`).style.backgroundColor = '#e2e6ea';
    };

    // Inicializa a aba de Vendas como ativa
    alternarAbaRelatorio('vendas');
};
