// ===========================
// CONSTANTES GLOBAIS & SESSÃO
// ===========================
const API_BASE_URL = '/api';

// Recupera o objeto completo do usuário salvo no login (se houver)
const usuarioSessao = JSON.parse(localStorage.getItem('user')) || {}; 
const USUARIO_ID = usuarioSessao.id || null; // Usa o ID real ou null se não logado
const NOME_USUARIO = usuarioSessao.nome || 'Visitante';

// Verifica login baseado na presença do ID
let usuarioLogado = !!USUARIO_ID; 
const nivelUsuario = usuarioSessao.tipo || localStorage.getItem('nivelUsuario');

console.log(`👤 Usuário: ${NOME_USUARIO} (ID: ${USUARIO_ID || 'N/A'}) | Nível: ${nivelUsuario || 'N/A'}`);
// ==========================================================
// AÇÃO 1: FAZER O MENU HAMBÚRGUER (CATEGORIAS) FUNCIONAR
// ==========================================================
const toggleBtn = document.querySelector('.navbar-media .menu-toggle');
const mobilePanel = document.getElementById('categorias-panel');
const closeSubmenu = document.querySelector('.close-submenu');

if (toggleBtn && mobilePanel && closeSubmenu) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      mobilePanel.classList.add('show');
      document.body.style.overflow = 'hidden';
    });
    
    closeSubmenu.addEventListener('click', () => {
      mobilePanel.classList.remove('show');
      document.body.style.overflow = '';
    });
    
    document.addEventListener('click', (e) => {
      const clickedOutside = !mobilePanel.contains(e.target) && !toggleBtn.contains(e.target);
      if (mobilePanel.classList.contains('show') && clickedOutside) {
        mobilePanel.classList.remove('show');
        document.body.style.overflow = '';
      }
    });
    
    mobilePanel.addEventListener('click', (e) => e.stopPropagation());
}

// CONTROLE DO PAINEL DE CATEGORIAS UNIFICADO
function abrirCategorias() {
    const panel = document.getElementById('categorias-panel');
    
    // Cria o fundo escuro se não existir
    let overlay = document.getElementById('overlay-categorias');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'overlay-categorias';
        overlay.onclick = fecharCategorias; // Clica fora fecha
        document.body.appendChild(overlay);
    }

    if (panel) {
        panel.classList.add('show');
        overlay.classList.add('show');
        document.body.style.overflow = 'hidden'; // Trava rolagem
    }
}

function fecharCategorias() {
    const panel = document.getElementById('categorias-panel');
    const overlay = document.getElementById('overlay-categorias');

    if (panel) panel.classList.remove('show');
    if (overlay) overlay.classList.remove('show');
    document.body.style.overflow = ''; // Destrava rolagem
}

/**
 * Função para rolar suavemente até a seção da categoria
 */
function rolarPara(idElemento) {
    const elemento = document.getElementById(idElemento);
    if (elemento) {
        elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

/* =========================================================
   LÓGICA DO DROPDOWN CUSTOMIZADO
   ========================================================= */

// Abre e fecha o menu visualmente
function toggleSortMenu() {
    const dropdown = document.getElementById('dropdown-ordenacao');
    if (dropdown) {
        dropdown.classList.toggle('active');
    }
}

// Executa a ordenação e atualiza o texto do botão
function aplicarOrdenacao(valor, textoVisivel) {
    const textoElement = document.getElementById('sort-text');
    if (textoElement) textoElement.innerText = textoVisivel;
    
    // Chama a função global definida em integracao_produtos.js
    if (typeof ordenarProdutosGlobal === 'function') {
        ordenarProdutosGlobal(valor);
    }
    
    toggleSortMenu();
}

// Fecha o menu se clicar fora dele
document.addEventListener('click', function(e) {
    const dropdown = document.getElementById('dropdown-ordenacao');
    if (dropdown && !dropdown.contains(e.target)) {
        dropdown.classList.remove('active');
    }
});

// ==========================================================
// AÇÃO 1.1: FAZER O MENU PRINCIPAL (ESQUERDO) FUNCIONAR
// ==========================================================

const menuPrincipalBtn = document.querySelector('.nav-left .menu-btn'); 
const menuPrincipalPanel = document.getElementById('menu-panel'); 
const menuPrincipalClose = document.querySelector('#menu-panel .btn-menu-close'); 

function fecharMenuPrincipal() {
    if (menuPrincipalPanel) {
        menuPrincipalPanel.classList.remove('show');
        document.body.style.overflow = '';
    }
}

if (menuPrincipalBtn && menuPrincipalPanel && menuPrincipalClose) {
    menuPrincipalBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        menuPrincipalPanel.classList.add('show');
        document.body.style.overflow = 'hidden';
    });

    menuPrincipalClose.addEventListener('click', fecharMenuPrincipal);

    document.addEventListener('click', (e) => {
        const isInsideMenu = menuPrincipalPanel.contains(e.target);
        const isTrigger = menuPrincipalBtn.contains(e.target);
        
        if (menuPrincipalPanel.classList.contains('show') && !isInsideMenu && !isTrigger) {
            fecharMenuPrincipal();
        }
    });

    menuPrincipalPanel.addEventListener('click', (e) => e.stopPropagation());
}

/* ==========================================================
   PAINEL LATERAL (CARRINHO E CONTA)
   ========================================================== */
function abrirMenu(tipo) {
  const menu = document.getElementById('menu-oculto');
  const slider = document.getElementById('painel-slider');
  const tabConta = document.getElementById('tab-conta');
  const tabCarrinho = document.getElementById('tab-carrinho');

  if (!menu || !slider) return;

  menu.classList.add('ativo');
  document.body.style.overflow = 'hidden';

  if (tipo === 'conta') {
    slider.style.transform = 'translateX(0%)';
    if(tabConta) tabConta.classList.add('active');
    if(tabCarrinho) tabCarrinho.classList.remove('active');
    atualizarEstadoConta(); 
  } else { // tipo === 'carrinho'
    slider.style.transform = 'translateX(-50%)'; 
    if(tabCarrinho) tabCarrinho.classList.add('active');
    if(tabConta) tabConta.classList.remove('active');
  }
}

function atualizarEstadoConta() {
    const estadoConta = document.getElementById('estadoConta');
    // Lógica futura para atualizar texto da conta se necessário
}

function fecharMenu() {
  const menu = document.getElementById('menu-oculto');
  if (menu) {
      menu.classList.remove('ativo');
      document.body.style.overflow = '';
  }
}

const cartClose = document.querySelector('.btn-cart-close');
const accountClose = document.querySelector('.btn-account-close');
if (cartClose) cartClose.addEventListener('click', fecharMenu);
if (accountClose) accountClose.addEventListener('click', fecharMenu);

document.addEventListener('click', function (event) {
  const menu = document.getElementById('menu-oculto');
  if (menu) { 
    const isInsideMenu = menu.contains(event.target);
    const isTrigger = event.target.closest('.cart-btn, .account-btn, .painel-tabs button');

    if (!isInsideMenu && !isTrigger) {
      fecharMenu();
    }
  }
});

// Função simples para simular cupom
function aplicarCupom() {
    const input = document.getElementById('input-cupom');
    const msg = document.getElementById('msg-cupom');
    const codigo = input.value.toUpperCase();

    if (codigo === "BEMVINDO") {
        msg.textContent = "Cupom aplicado com sucesso!";
        msg.className = "msg-feedback msg-sucesso";
    } else {
        msg.textContent = "Cupom inválido.";
        msg.className = "msg-feedback msg-erro";
    }
}

// ==========================================================
// AÇÃO 4: LÓGICA DO CAMPO DE BUSCA (Toggle Unificado)
// ==========================================================

const searchBtn = document.querySelector('.search-btn');
const searchInput = document.getElementById('search-label');

if (searchBtn && searchInput) {
  let isSearchOpen = false;
  
  searchBtn.addEventListener('click', (e) => {
    e.stopPropagation(); 
    isSearchOpen = !isSearchOpen;
    searchInput.classList.toggle('show', isSearchOpen);
    searchInput.classList.remove('hide'); 
    
    if (isSearchOpen) {
      searchInput.focus();
    } else {
      searchInput.value = '';
      filtrarProdutos(''); 
    }
  });

  document.addEventListener('click', (e) => {
    const clickedOutside = !searchInput.contains(e.target) && !searchBtn.contains(e.target);
    if (isSearchOpen && clickedOutside) {
      searchInput.classList.remove('show');
      isSearchOpen = false;
    }
  });
}

if (searchInput) {
    searchInput.addEventListener('keyup', (e) => {
        const termo = e.target.value.trim();
        filtrarProdutos(termo);
    });
}

/**
 * Filtra produtos na tela ocultando os que não correspondem ao termo.
 */
function filtrarProdutos(termo) {
    termo = termo.toLowerCase().trim();
    
    // Seleciona todos os cards de produto (ajuste '.produto-card' se sua classe for diferente)
    // Estou assumindo que seus cards têm uma classe comum e um elemento com o nome
    const produtos = document.querySelectorAll('.produto-card, .card-produto'); 
    
    produtos.forEach(card => {
        // Tenta achar o nome dentro do card (h3, h4 ou classe específica)
        const nomeEl = card.querySelector('.card-title, h3, h4, .nome-produto');
        const nome = nomeEl ? nomeEl.innerText.toLowerCase() : '';

        if (nome.includes(termo)) {
            card.style.display = ''; // Mostra (retorna ao padrão do CSS)
        } else {
            card.style.display = 'none'; // Oculta
        }
    });

    // Opcional: Mostrar mensagem se não achar nada
    const semResultados = document.getElementById('msg-sem-resultados');
    const visiveis = Array.from(produtos).filter(p => p.style.display !== 'none');
    
    if(semResultados) {
        semResultados.style.display = visiveis.length === 0 ? 'block' : 'none';
    }
}
// ==========================================================
// MENSAGEM WHATSAPP E FINALIZAR COMPRA
// ==========================================================

const WHATSAPP_NUMBER = '5521998427250'; // Seu número configurado

function gerarMensagemWhatsApp(itens, total) {
    let mensagem = "*NOVO PEDIDO MARIA SCENT*\n";
    mensagem += "--------------------------------------\n";
    
    itens.forEach(item => {
        // Garante que o preço seja um número antes de formatar
        let precoNum = parseFloat(item.preco);
        if (isNaN(precoNum)) precoNum = 0;
        
        const precoFormatado = precoNum.toFixed(2).replace('.', ',');
        mensagem += `• ${item.nome} (${item.quantidade}x) - R$ ${precoFormatado}\n`;
    });

    // Garante que o total seja tratado corretamente (pode vir como string formatada ou número)
    let totalFormatado = total;
    if (typeof total === 'number') {
        totalFormatado = total.toFixed(2).replace('.', ',');
    } else if (typeof total === 'string') {
        // Se já vier formatado "R$ 100,00", removemos o R$ para limpar, ou usamos direto
        totalFormatado = total.replace('R$', '').trim();
    }

    mensagem += "--------------------------------------\n";
    mensagem += `*TOTAL DO PEDIDO: R$ ${totalFormatado}*\n\n`;
    mensagem += "Por favor, aguarde a confirmação de um(a) atendente para finalizar o pagamento e a entrega.";
    
    return encodeURIComponent(mensagem);
}

// Variáveis globais para controlar a rotação
let listaBanners = [];
let bannerIndex = 0;

// Dentro de js/interfase.js

async function verificarBannerAgendado() {
    try {
        const response = await fetch(`${API_BASE_URL}/banner/ativo`);
        if (!response.ok) return;
        
        const dados = await response.json();
        listaBanners = Array.isArray(dados) ? dados : [dados];

        if (listaBanners.length > 0) {
            const container = document.getElementById('banner-container');
            if(container) {
                container.style.display = 'flex';
                
                // 🚨 NOVO: Adiciona a classe no BODY para o CSS saber que tem banner
                document.body.classList.add('banner-ativo'); 
            }

            rodarCarrossel();
            
            if (listaBanners.length > 1) {
                setInterval(rodarCarrossel, 4000); 
            }
        } else {
             // Se não tiver banner, remove a classe para o site subir de volta
             document.body.classList.remove('banner-ativo');
        }
    } catch (error) {
        console.warn('Banner offline:', error);
        document.body.classList.remove('banner-ativo');
    }
}

function rodarCarrossel() {
    const textoElement = document.getElementById('banner-texto'); // Ou banner-mensagem
    if (!textoElement) return;

    // Efeito de sumir (fade out)
    textoElement.style.opacity = '0';
    textoElement.style.transition = 'opacity 0.5s ease-in-out';

    setTimeout(() => {
        // Troca o texto
        textoElement.textContent = listaBanners[bannerIndex].mensagem;
        
        // Efeito de aparecer (fade in)
        textoElement.style.opacity = '1';

        // Prepara o próximo índice
        bannerIndex = (bannerIndex + 1) % listaBanners.length;
    }, 500); // Espera 0.5s (tempo do fade out) para trocar
}
function mostrarBanner(mensagem) {
    // Tenta achar o container do banner no HTML
    const container = document.getElementById('banner-container');
    const texto = document.getElementById('banner-mensagem') || document.getElementById('banner-texto');

    if (container && texto) {
        texto.textContent = mensagem;
        container.style.display = 'flex'; // Torna visível (ajuste para 'block' se preferir)
        
        // Se tiver botão de fechar, garante que funcione
        const btnFechar = document.getElementById('btn-fechar-banner');
        if (btnFechar) {
            btnFechar.onclick = function() {
                container.style.display = 'none';
            };
        }
    } else {
        console.warn('⚠️ Elementos do banner (#banner-container ou #banner-mensagem) não encontrados no HTML.');
    }
}
// --- FUNÇÃO QUE FALTAVA: NEWSLETTER WHATSAPP ---
function enviarWhatsApp() {
    const numeroInput = document.getElementById('numero');
    const valor = numeroInput.value.replace(/\D/g, ''); // Remove tudo que não for número

    if (valor.length < 10) {
        alert("Por favor, digite um número válido com DDD.");
        return;
    }

    // Mensagem automática
    const mensagem = encodeURIComponent("Olá! Gostaria de receber promoções e novidades da Maria Scent.");
    const link = `https://api.whatsapp.com/send?phone=55${valor}&text=${mensagem}`;
    
    // Como é para o próprio usuário receber, na verdade essa lógica costuma ser enviar PARA A LOJA o número dele.
    // Mas se a intenção for abrir o WhatsApp da loja:
    const numeroLoja = '5521998427250'; // Seu número
    const linkParaLoja = `https://api.whatsapp.com/send?phone=${numeroLoja}&text=${encodeURIComponent(`Olá, meu número é ${valor} e quero entrar na lista VIP.`)}`;

    window.open(linkParaLoja, '_blank');
}
// ==========================================================
// AÇÃO 7: NOTIFICAÇÕES (TOAST)
// ==========================================================

function showNotificationToast(mensagem, tipo = 'sucesso') {
    let toast = document.getElementById('notificacao-toast');

    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'notificacao-toast';
        toast.style.cssText = `
            position: fixed; bottom: 20px; right: 20px; 
            padding: 15px 25px; border-radius: 5px; 
            color: white; z-index: 10000; 
            font-family: sans-serif; opacity: 0; 
            transition: opacity 0.3s, background-color 0.3s;
            max-width: 300px; text-align: center;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        `;
        document.body.appendChild(toast);
    }
    
    if (tipo === 'erro') toast.style.backgroundColor = '#d9534f'; 
    else if (tipo === 'aviso') toast.style.backgroundColor = '#f0ad4e'; 
    else toast.style.backgroundColor = '#5cb85c'; 

    toast.textContent = mensagem;
    toast.style.opacity = '1';
    
    setTimeout(() => { toast.style.opacity = '0'; }, 3000);
}

async function salvarNotificacao(tipo, mensagem, uiTipo = 'sucesso') {
  showNotificationToast(`${tipo}: ${mensagem}`, uiTipo);
  try {
      await fetch(`${API_BASE_URL}/notificacoes/nova`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ titulo: tipo, mensagem: mensagem, usuario_id: USUARIO_ID_TESTE })
      });
  } catch(error) {
      console.error("Erro ao salvar notificação:", error);
  }
}

async function finalizarCompra() {
    // 1. Validação de Login
    if (!usuarioLogado || !USUARIO_ID) {
        salvarNotificacao('Aviso', 'Faça login para finalizar sua compra.', 'aviso');
        // Opcional: abrir modal de login ou redirecionar
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }

    // 2. Validação de Carrinho Vazio (Melhoria)
    // Tenta verificar se o carrinho tem itens no DOM
    const listaItens = document.getElementById('carrinho-lista');
    if (listaItens && listaItens.children.length === 0) {
        salvarNotificacao('Carrinho Vazio', 'Adicione produtos antes de finalizar.', 'erro');
        return;
    }

    try {
        salvarNotificacao('Processando', 'Estamos registrando seu pedido...', 'aviso');
        
        // Usa o USUARIO_ID real definido no início do arquivo
        const response = await fetch(`${API_BASE_URL}/pedido/criar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario_id: USUARIO_ID })
        });
        
        const data = await response.json();

        if (response.ok) {
            const total = data.total_pedido ? parseFloat(data.total_pedido).toFixed(2).replace('.', ',') : '0,00';
            const pedidoId = data.pedido_id;
            
            // Busca detalhes para o WhatsApp
            const detalhesRes = await fetch(`${API_BASE_URL}/pedido/${pedidoId}`);
            const detalhesData = await detalhesRes.json();
            const itensParaMensagem = detalhesData.itens || [];

            const mensagemWhatsApp = gerarMensagemWhatsApp(itensParaMensagem, total); 
            
            exibirResumoPedido(pedidoId, total, mensagemWhatsApp); 
            
            // Limpa o carrinho visual e lógico
            if(window.limparCarrinhoFrontend) window.limparCarrinhoFrontend();
            fecharMenu();

            salvarNotificacao('Sucesso', `Pedido #${pedidoId} realizado!`, 'sucesso');
            
        } else {
            throw new Error(data.message || 'Erro desconhecido');
        }

    } catch (error) {
        console.error("Erro na finalização:", error);
        salvarNotificacao('Erro', error.message || "Falha ao conectar com o servidor.", 'erro');
    }
}
function exibirResumoPedido(pedidoId, total, mensagemWhatsApp) {
    if (!resumoPedidoModal) return;
    
    // Se o modal for aquele do HTML da index:
    const idSpan = document.getElementById('resumo-pedido-id');
    const totalSpan = document.getElementById('resumo-pedido-total');
    
    if (idSpan) idSpan.textContent = `#${pedidoId}`;
    if (totalSpan) totalSpan.textContent = `R$ ${total}`;

    // Botão do WhatsApp dinâmico
    // Se você tiver um botão específico no modal, atualize o href dele
    // Senão, abrimos direto:
    setTimeout(() => {
        window.open(`https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${mensagemWhatsApp}`, '_blank');
    }, 1500);

    resumoPedidoModal.style.display = 'block'; // Mostra o modal
    document.body.style.overflow = 'hidden';
}

function confirmarPedido() {
    salvarNotificacao('Sucesso', 'Pedido confirmado.', 'sucesso');
    fecharResumo();
}

function fecharResumo() {
    if (resumoPedidoModal) {
        resumoPedidoModal.style.display = 'none';
        document.body.style.overflow = '';
    }
}

// ==========================================================
// AÇÃO 3: LÓGICA DE MINHA CONTA / LOGIN / LOGOUT
// ==========================================================

const minhaContaLink = document.getElementById('minha-conta-link');
const logoutLink = document.getElementById('logout-link');

function fazerLogout() {
    localStorage.removeItem('usuarioLogado');
    localStorage.removeItem('nomeUsuario');
    localStorage.removeItem('nivelUsuario');
    localStorage.removeItem('usuario'); // Limpa dados do user
    usuarioLogado = false;
    window.location.href = 'index.html'; 
}

if (minhaContaLink) {
    // 1. Lógica de Clique (Redirecionamento Inteligente)
    minhaContaLink.addEventListener('click', (e) => {
        e.preventDefault(); 
        if (usuarioLogado) {
            const nivel = localStorage.getItem('nivelUsuario');
            if (nivel === 'admin') window.location.href = 'page-adm.html';
            else if (nivel === 'funcionario') window.location.href = 'page-funcionario.html';
            else window.location.href = 'minha-conta.html';
        } else {
            window.location.href = 'login.html';
        }
    });

    // 2. Texto do Link
    if (usuarioLogado) { 
        minhaContaLink.textContent = `Olá, ${localStorage.getItem('nomeUsuario') || 'Usuário'}!`;
        minhaContaLink.style.display = 'block'; 
        if(logoutLink) logoutLink.style.display = 'block'; 
    } else {
        minhaContaLink.textContent = 'Minha Conta / Login';
        minhaContaLink.style.display = 'block'; 
        if(logoutLink) logoutLink.style.display = 'none'; 
    }
}

if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
        e.preventDefault(); 
        fazerLogout();
    });
}
// ==========================================================
// INICIALIZAÇÃO E CONTROLE DE MENU
// ==========================================================
window.addEventListener("DOMContentLoaded", () => {

  // 1. Carregamentos Iniciais
  if(typeof carregarProdutosExtras === 'function') carregarProdutosExtras();
  if(typeof verificarBannerAgendado === 'function') verificarBannerAgendado();
  if(window.carregarCarrinho) window.carregarCarrinho();

  // 2. Definição dos Elementos
  const contaMobile = document.getElementById('link-minha-conta-mobile') || 
                      document.querySelector('.menu-hamburguer li:nth-child(4) a');
  const divLogout = document.getElementById('item-logout-mobile');
  const btnLogout = document.getElementById('btn-logout-mobile');
  const desktopBtn = document.querySelector('.nav-right .account-btn');

  // Leitura inicial apenas para mostrar/esconder botões visualmente
  const sessaoInit = JSON.parse(localStorage.getItem('user')) || {};
  const logadoInit = !!sessaoInit.id || localStorage.getItem('usuarioLogado') === 'true';
  const nivelInit = sessaoInit.tipo || localStorage.getItem('nivelUsuario');

  // Ajustes Visuais Iniciais
  if (contaMobile && logadoInit) {
       const tipoFmt = nivelInit ? nivelInit.charAt(0).toUpperCase() + nivelInit.slice(1) : '';
       contaMobile.textContent = `Minha Conta ${tipoFmt ? '('+tipoFmt+')' : ''}`;
  }
  if (divLogout) {
      divLogout.style.display = logadoInit ? 'block' : 'none';
  }

  // ==================================================================
  // A LÓGICA DE REDIRECIONAMENTO ESTÁ AQUI (Função Reutilizável)
  // ==================================================================
  function processarCliqueConta(e) {
      e.preventDefault();
      
      // 1. LER DADOS NA HORA DO CLIQUE (Segurança)
      const sessao = JSON.parse(localStorage.getItem('user')) || {};
      const estaLogado = !!sessao.id || localStorage.getItem('usuarioLogado') === 'true';
      const nivel = sessao.tipo || localStorage.getItem('nivelUsuario');

      // 2. FECHAR MENU MOBILE (Se estiver aberto)
      const menuPanel = document.getElementById('menu-panel');
      if (menuPanel) {
          menuPanel.classList.remove('show');
          document.body.style.overflow = '';
      }

      // 3. AQUI ESTÁ A "PORRA DA FUNÇÃO" DE REDIRECIONAMENTO
      if (!estaLogado) {
          window.location.href = 'login.html';
      } else {
          switch (nivel) {
              case 'admin': window.location.href = 'page-adm.html'; break;
              case 'funcionario': window.location.href = 'page-funcionario.html'; break;
              default: window.location.href = 'minha-conta.html'; break;
          }
      }
  }

  // ==================================================================
  // APLICAÇÃO NOS BOTÕES
  // ==================================================================
  
  // 1. No Mobile
  if (contaMobile) {
      contaMobile.addEventListener('click', processarCliqueConta);
  }

  // 2. No Desktop (Remove comportamento antigo e aplica o novo)
  if (desktopBtn) {
      desktopBtn.removeAttribute('onclick');
      const novoBtn = desktopBtn.cloneNode(true);
      desktopBtn.parentNode.replaceChild(novoBtn, desktopBtn);
      
      novoBtn.addEventListener('click', processarCliqueConta);
  }

  // 3. Botão Logout (Leva para Login)
  if (btnLogout) {
      btnLogout.addEventListener('click', (e) => {
          e.preventDefault();
          fazerLogout(); 
      });
  }
});
