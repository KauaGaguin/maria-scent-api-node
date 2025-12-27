// =========================================================
// CARRINHO FRONTEND - CLASSES CSS ORIGINAIS (SEM CONFLITO)
// =========================================================

const ROTA_CARRINHO = '/api/carrinho';
const ROTA_PEDIDO = '/api/pedido';
const ROTA_CUPOM = '/api/cupom/validar';

// VARIÁVEIS GLOBAIS
let descontoAtivo = 0;
let codigoCupomAtual = null;

// =========================================================
// 1. LÓGICA DE USUÁRIO (MENU LATERAL)
// =========================================================

function obterDestinoUsuario() {
    const nivel = localStorage.getItem('nivelUsuario');
    if (nivel === 'admin') return 'page-adm.html';
    if (nivel === 'funcionario') return 'page-funcionario.html';
    return 'minha-conta.html';
}

// =========================================================
// ATUALIZAÇÃO DO PAINEL (JAVASCRIPT ALINHADO AO CSS SLIM)
// Substitua esta função no arquivo js/carrinho-frontend.js
// =========================================================

function atualizarPainelUsuario() {
    const painel = document.getElementById('account-panel');
    const linkMobile = document.getElementById('link-minha-conta-mobile');
    
    let user = null;
    try {
        user = JSON.parse(localStorage.getItem('usuario'));
    } catch (e) { console.error(e); }

    // --- USUÁRIO LOGADO ---
    if (user && user.id) {
        const primeiroNome = user.nome.split(' ')[0];
        const destino = obterDestinoUsuario();
        const nivel = localStorage.getItem('nivelUsuario');

        // Frases dinâmicas (opcional, pode manter ou remover)
        let frase = "Bem-vindo de volta!";
        if(nivel === 'admin') frase = "Painel Administrativo pronto.";
        if(nivel === 'funcionario') frase = "Vamos às vendas!";

        if (painel) {
            painel.innerHTML = `
                <div class="conta-wrapper">
                    
                    <div class="conta-header">
                        <i class="fas fa-user-circle"></i>
                        <h3>Olá, ${primeiroNome}!</h3>
                        <p>${user.email}</p>
                        <p style="font-size: 0.8rem; color: #bfa14a; margin-top: 5px; font-style: italic;">
                            ${frase}
                        </p>
                    </div>

                    <div class="conta-body">
                        <button onclick="window.location.href='${destino}'" class="btn-conta btn-conta-dark">
                            <i class="fas fa-columns"></i> Acessar Painel
                        </button>

                        <button onclick="window.location.href='${destino}#pedidos'" class="btn-conta btn-conta-light">
                            <i class="fas fa-box-open"></i> Meus Pedidos
                        </button>
                    </div>

                    <div class="conta-footer">
                        <button onclick="fazerLogout()" class="btn-conta btn-conta-sair">
                            <i class="fas fa-sign-out-alt"></i> Sair da Conta
                        </button>
                    </div>

                </div>
            `;
        }

        if (linkMobile) {
            linkMobile.href = destino;
            linkMobile.innerHTML = `<i class="fas fa-user"></i> Olá, ${primeiroNome}`;
        }

    } else {
        // --- USUÁRIO DESLOGADO ---
        if (painel) {
            painel.innerHTML = `
                <div class="painel-auth-custom">
                    
                    <div class="auth-section">
                        <h3 class="auth-title">Login</h3>
                        <p class="auth-desc">?Para acessar sua conta</p>
                        <button onclick="window.location.href='login.html'" class="btn-auth btn-auth-dark">
                            Acessar
                        </button>
                    </div>

                    <div class="auth-divider"></div>

                    <div class="auth-section">
                        <p class="auth-desc" style="margin-bottom: 5px;">Não tem conta?</p>
                        <p class="auth-title" style="font-size: 1rem; margin-bottom: 15px;">Crie sua conta aqui!</p>
                        <button onclick="window.location.href='cadastro.html'" class="btn-auth btn-auth-light">
                            Cadastre-se
                        </button>
                    </div>

                </div>
            `;
        }
    }
}
window.fazerLogout = function() {
    if(confirm("Deseja realmente sair?")) {
        localStorage.clear();
        window.location.href = 'index.html';
    }
};

// =========================================================
// 2. LÓGICA DO CARRINHO (MANTIDA)
// =========================================================

function resolverImagem(caminho) {
    if (!caminho) return 'img/imgex.png';
    if (caminho.startsWith('http')) return caminho;
    return caminho;
}

async function validarCupom() {
    const input = document.getElementById('cupom-codigo');
    const feedback = document.getElementById('cupom-status');
    const codigo = input.value.trim().toUpperCase();
    const user = JSON.parse(localStorage.getItem('usuario'));

    if (!user || !user.id) {
        if(feedback) { feedback.textContent = "Faça login para usar cupons."; feedback.className = "msg-feedback msg-erro"; }
        return;
    }
    if (!codigo) return;
    if(feedback) feedback.textContent = "Verificando...";

    try {
        const response = await fetch(ROTA_CUPOM, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ codigo: codigo, usuario_id: user.id })
        });
        const dados = await response.json();

        if (response.ok && dados.valido) {
            descontoAtivo = parseFloat(dados.desconto);
            codigoCupomAtual = codigo;
            if(feedback) { feedback.textContent = `Cupom ${codigo} aplicado!`; feedback.className = "msg-feedback msg-sucesso"; }
            carregarCarrinho(); 
        } else {
            descontoAtivo = 0;
            codigoCupomAtual = null;
            if(feedback) { feedback.textContent = dados.message || "Inválido."; feedback.className = "msg-feedback msg-erro"; }
            carregarCarrinho(); 
        }
    } catch (e) { console.error(e); }
}

window.finalizarCompra = async function() {
    const user = JSON.parse(localStorage.getItem('usuario'));
    if (!user) { alert("Faça login!"); window.location.href='login.html'; return; }

    const totalTexto = document.getElementById('carrinho-total-final').textContent;
    const totalValor = parseFloat(totalTexto.replace('R$', '').replace('.', '').replace(',', '.').trim());

    if (window.itensCarrinhoAtual.length === 0) { alert("Carrinho vazio."); return; }

    let itensParaEnviar = window.itensCarrinhoAtual || [];

    try {
        const res = await fetch(ROTA_PEDIDO, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                usuario_id: user.id,
                total: totalValor,
                itens: itensParaEnviar,
                cupom: codigoCupomAtual
            })
        });

        if (res.ok) {
            const pedido = await res.json();
            const dataHoje = new Date().toLocaleDateString('pt-BR');
            let msg = `*PEDIDO #${pedido.id}* 🛍️\nData: ${dataHoje}\nCliente: ${user.nome}\n--------------------------------\n`;
            
            itensParaEnviar.forEach(item => {
                const nome = item.nome || "Produto";
                const qtd = item.quantidade;
                const totalItem = (parseFloat(item.preco) * qtd).toFixed(2).replace('.', ',');
                msg += `▪ ${qtd}x ${nome}\n   (R$ ${totalItem})\n`;
            });

            msg += `--------------------------------\n`;
            let subtotalReal = itensParaEnviar.reduce((acc, i) => acc + (parseFloat(i.preco) * i.quantidade), 0);
            msg += `Subtotal: R$ ${subtotalReal.toFixed(2).replace('.', ',')}\n`;
            
            if (codigoCupomAtual) {
                msg += `🎟 Cupom (${codigoCupomAtual}): -${descontoAtivo}%\n`;
                let economia = subtotalReal - totalValor;
                msg += `Desconto: -R$ ${economia.toFixed(2).replace('.', ',')}\n`;
            }
            
            msg += `\n*TOTAL A PAGAR: R$ ${totalValor.toFixed(2).replace('.', ',')}*\n`;
            msg += `--------------------------------\n`;
            msg += `Por favor, aguardo a confirmação de um(a) atendente para finalizar o pagamento e a entrega.`;

            window.open(`https://wa.me/5521984100302?text=${encodeURIComponent(msg)}`, '_blank');
            await fetch(`${ROTA_CARRINHO}/limpar/${user.id}`, { method: 'DELETE' });
            codigoCupomAtual = null; descontoAtivo = 0;
            carregarCarrinho();
            if(window.fecharMenu) window.fecharMenu();
        } else {
            const erro = await res.json();
            alert("Erro: " + (erro.message || "Falha ao finalizar"));
        }
    } catch(e) { console.error(e); alert("Erro de conexão."); }
};

async function carregarCarrinho() {
    const user = JSON.parse(localStorage.getItem('usuario'));
    if (!user || !user.id) { atualizarBadge(0); return; }
    try {
        const response = await fetch(`${ROTA_CARRINHO}/${user.id}`);
        const itens = await response.json();
        window.itensCarrinhoAtual = itens;
        renderizarCarrinho(itens);
        atualizarBadge(itens.length);
    } catch (error) { console.error(error); }
}

function renderizarCarrinho(itens) {
    const container = document.getElementById('carrinho-lista');
    const vazioMsg = document.getElementById('carrinho-vazio');
    if (!container) return;
    container.innerHTML = ''; 

    if (!itens || itens.length === 0) {
        if(vazioMsg) vazioMsg.style.display = 'block';
        atualizarTotais(0);
        return;
    }
    if(vazioMsg) vazioMsg.style.display = 'none';

    let subtotal = 0;
    itens.forEach(item => {
        const imagemSrc = resolverImagem(item.caminho_imagem); 
        const nome = item.nome || "Produto";
        const preco = parseFloat(item.preco);
        const qtd = parseInt(item.quantidade);
        const totalItem = preco * qtd;
        subtotal += totalItem;

        const li = document.createElement('li');
        li.className = 'item-carrinho';
        li.innerHTML = `
            <img src="${imagemSrc}" alt="${nome}" onerror="this.src='img/imgex.png'">
            <div class="item-info">
                <h4>${nome}</h4>
                <p>Qtd: ${qtd}</p>
                <span>R$ ${totalItem.toFixed(2).replace('.', ',')}</span>
            </div>
            <button onclick="removerDoCarrinho(${item.id})" class="btn-remove-item" title="Remover"><i class="fas fa-trash"></i></button>
        `;
        container.appendChild(li);
    });
    atualizarTotais(subtotal);
}

function atualizarTotais(subtotal) {
    const elSub = document.getElementById('carrinho-subtotal');
    const elTotal = document.getElementById('carrinho-total-final');
    const elDescLinha = document.getElementById('linha-desconto-cupom');
    const elDescValor = document.getElementById('valor-desconto-cupom');

    let valorDesconto = 0;
    if(descontoAtivo > 0) { valorDesconto = subtotal * (descontoAtivo / 100); }
    const totalFinal = subtotal - valorDesconto;

    if(elSub) elSub.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    if(elTotal) elTotal.textContent = `R$ ${totalFinal.toFixed(2).replace('.', ',')}`;

    if (descontoAtivo > 0 && elDescLinha) {
        elDescLinha.style.display = 'flex';
        elDescValor.textContent = `- R$ ${valorDesconto.toFixed(2).replace('.', ',')}`;
    } else if (elDescLinha) { elDescLinha.style.display = 'none'; }
}

window.adicionarAoCarrinho = async function(produtoId, qtd = 1) {
    const user = JSON.parse(localStorage.getItem('usuario'));
    if (!user) { window.location.href = 'login.html'; return; }
    await fetch(ROTA_CARRINHO, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ usuario_id: user.id, produto_id: produtoId, quantidade: qtd })
    });
    carregarCarrinho();
    if(window.abrirMenu) window.abrirMenu('carrinho');
};

window.removerDoCarrinho = async function(id) {
    if(!confirm("Remover?")) return;
    await fetch(`${ROTA_CARRINHO}/${id}`, { method: 'DELETE' });
    carregarCarrinho();
};

window.limparCarrinho = async function() {
    const user = JSON.parse(localStorage.getItem('usuario'));
    if(!user) return;
    await fetch(`${ROTA_CARRINHO}/limpar/${user.id}`, { method: 'DELETE' });
    carregarCarrinho();
};

function atualizarBadge(n) {
    document.querySelectorAll('.cart-count').forEach(b => {
        b.textContent = n; b.style.display = n > 0 ? 'flex' : 'none';
    });
}

// --- INICIALIZAÇÃO ---
document.addEventListener("DOMContentLoaded", () => {
    carregarCarrinho();
    atualizarPainelUsuario();

    const btnCupom = document.getElementById('btn-aplicar-cupom');
    if(btnCupom) {
        const novo = btnCupom.cloneNode(true);
        btnCupom.parentNode.replaceChild(novo, btnCupom);
        novo.addEventListener('click', (e) => { e.preventDefault(); validarCupom(); });
    }
    const btnFinalizar = document.getElementById('btn-finalizar-compra'); 
    if (btnFinalizar) {
        const novoBtn = btnFinalizar.cloneNode(true);
        btnFinalizar.parentNode.replaceChild(novoBtn, btnFinalizar);
        novoBtn.addEventListener('click', window.finalizarCompra);
    }
});
