/* =========================================================
   INTEGRAÇÃO DE PRODUTOS (SEM PLACEHOLDER EXTERNO)
   ========================================================= */

let PRODUTOS_GLOBAIS = [];
let produtoAtualModal = null;
let tamanhoSelecionado = null;

const VITRINES = {
    'linha-promocoes': { filter: p => p.promocao == 1 },
    'linha-destaques': { filter: p => p.destaque == 1 && !p.promocao },
    'linha-masculino': { filter: p => p.categoria && p.categoria.toLowerCase().includes('masc') },
    'linha-feminino': { filter: p => p.categoria && p.categoria.toLowerCase().includes('fem') },
    'grid-produtos-extras': { filter: p => true }
};

// Função Auxiliar: Decide se a imagem é Link Externo ou Arquivo Local
function resolverImagem(caminho) {
    // Se não tiver imagem, usa a padrão do sistema
    if (!caminho) return 'img/imgex.png'; 
    
    // Se já tiver "http" (link do Cloudinary ou outro site), usa direto
    if (caminho.startsWith('http://') || caminho.startsWith('https://')) {
        return caminho;
    }
    
    // Se não, assume que é local
    return caminho; 
}

function gerarHTMLCardProduto(produto) {
    const preco = parseFloat(produto.preco || 0).toFixed(2).replace('.', ',');
    const imagemSrc = resolverImagem(produto.caminho_imagem);

    // Lógica de Wishlist
    const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    const activeClass = wishlist.includes(produto.id) ? 'active' : '';
    const iconClass = wishlist.includes(produto.id) ? 'fas' : 'far';

    return `
        <div class="card-produto">
            <div class="img-wrapper">
                 <img src="${imagemSrc}" 
                      alt="${produto.nome}"
                      onclick="abrirModalProduto(${produto.id})" 
                      style="cursor:pointer"
                      onerror="this.onerror=null; this.src='img/imgex.png';">
            </div>
            
            <div class="card-info">
                <span class="card-rating">
                    <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i>
                </span>
                <h3 onclick="abrirModalProduto(${produto.id})" style="cursor:pointer">${produto.nome}</h3>
                <p class="card-short-desc">${produto.descricao || "Fragrância Exclusiva"}</p>
                <div class="card-price">R$ ${preco}</div>
            </div>

            <button class="btn-wishlist ${activeClass}" onclick="toggleWishlist(event, ${produto.id})" title="Favoritar">
                <i class="${iconClass} fa-heart"></i>
            </button>
            
            <button class="btn-quick-add" onclick="event.stopPropagation(); comprarDireto(${produto.id})" title="Adicionar ao Carrinho">
                <i class="fas fa-shopping-bag"></i>
            </button>
        </div>
    `;
}

async function abrirModalProduto(id) {
    let produto = PRODUTOS_GLOBAIS.find(p => p.id == id);
    if (!produto) {
        try {
            const res = await fetch(`/api/produto/${id}`);
            produto = await res.json();
        } catch (e) { console.error(e); return; }
    }

    produtoAtualModal = produto;
    const modal = document.getElementById('modal-produto');
    if(!modal) return;

    const imgWrapper = modal.querySelector('.modal-img img');
    if(imgWrapper) {
        imgWrapper.src = resolverImagem(produto.caminho_imagem);
        // Se der erro, volta para a imagem padrão local
        imgWrapper.onerror = function() { this.src = 'img/imgex.png'; };
    }

    document.getElementById('modal-nome').innerText = produto.nome;
    const descEl = document.getElementById('modal-desc');
    if(descEl) descEl.innerText = produto.descricao || "Sem descrição.";
    
    document.getElementById('modal-preco').innerText = `R$ ${parseFloat(produto.preco).toFixed(2).replace('.', ',')}`;

    // Configura Botão Adicionar do Modal
    const btnAdd = document.getElementById('modal-btn-add');
    if(btnAdd) {
        const novoBtn = btnAdd.cloneNode(true);
        btnAdd.parentNode.replaceChild(novoBtn, btnAdd);
        
        novoBtn.onclick = () => {
            comprarDireto(produto.id);
        };
    }

    modal.style.display = 'flex';
}

function comprarDireto(id) {
    if(window.adicionarAoCarrinho) {
        window.adicionarAoCarrinho(id, 1);
    } else {
        console.error("Função adicionarAoCarrinho não encontrada!");
    }
}

function fecharModalProduto() {
    const modal = document.getElementById('modal-produto');
    if(modal) modal.style.display = 'none';
}

// Fecha modal clicando fora
window.onclick = function(event) {
    const modal = document.getElementById('modal-produto');
    if (event.target == modal) {
        modal.style.display = 'none';
    }
};

function toggleWishlist(event, id) {
    event.stopPropagation();
    let list = JSON.parse(localStorage.getItem('wishlist')) || [];
    const btn = event.currentTarget;
    const icon = btn.querySelector('i');

    if (list.includes(id)) {
        list = list.filter(i => i !== id);
        btn.classList.remove('active');
        icon.classList.replace('fas', 'far');
    } else {
        list.push(id);
        btn.classList.add('active');
        icon.classList.replace('far', 'fas');
    }
    localStorage.setItem('wishlist', JSON.stringify(list));
}

function renderizarVitrine(lista, id, filtro) {
    const div = document.getElementById(id);
    if (div) {
        const filtrados = lista.filter(filtro);
        if (filtrados.length === 0) {
            // div.innerHTML = '<p style="padding:20px; color:#999;">Em breve.</p>'; 
        } else {
            div.innerHTML = filtrados.map(gerarHTMLCardProduto).join('');
        }
    }
}

function ordenarProdutosGlobal(criterio) {
    if (!PRODUTOS_GLOBAIS.length) return;
    let ordenados = [...PRODUTOS_GLOBAIS];
    
    if (criterio === 'menor_preco') ordenados.sort((a, b) => parseFloat(a.preco) - parseFloat(b.preco));
    if (criterio === 'maior_preco') ordenados.sort((a, b) => parseFloat(b.preco) - parseFloat(a.preco));
    if (criterio === 'az') ordenados.sort((a, b) => a.nome.localeCompare(b.nome));
    
    for (let k in VITRINES) renderizarVitrine(ordenados, k, VITRINES[k].filter);
}

// Dropdown e UI
function toggleSortMenu() {
    const el = document.getElementById('dropdown-ordenacao');
    if(el) el.classList.toggle('active');
}
function aplicarOrdenacao(val, txt) {
    const el = document.getElementById('sort-text');
    if(el) el.innerText = txt;
    ordenarProdutosGlobal(val);
    toggleSortMenu();
}
function rolarPara(id) {
    const el = document.getElementById(id);
    if(el) el.scrollIntoView({behavior:'smooth', block:'center'});
}
document.addEventListener('click', e => {
    const el = document.getElementById('dropdown-ordenacao');
    if(el && !el.contains(e.target)) el.classList.remove('active');
});

// Inicialização
async function carregarProdutos() {
    try {
        const res = await fetch('/api/produtos'); 
        const dados = await res.json();
        PRODUTOS_GLOBAIS = dados;
        
        console.log("Produtos carregados:", dados.length);
        
        for (let k in VITRINES) {
            renderizarVitrine(dados, k, VITRINES[k].filter);
        }
    } catch(e) { console.error("Erro ao carregar vitrine:", e); }
}

document.addEventListener("DOMContentLoaded", carregarProdutos);
// --- FUNÇÃO QUE FALTAVA: PAGINAÇÃO ---
let produtosVisiveis = 8; // Começa mostrando 8

window.carregarProdutosExtras = function() {
    const grade = document.getElementById('grid-produtos-extras');
    if(!grade) return;
    
    // Lógica simples: Se já carregou tudo na inicialização, apenas avisa
    // Ou, se você quiser implementar paginação real, precisaria filtrar o array PRODUTOS_GLOBAIS
    
    // Como o seu carregarProdutos() já joga tudo na tela, vamos apenas ocultar o botão
    const btn = document.getElementById('btn-load-more');
    if(btn) {
        btn.innerText = "Todos os produtos exibidos";
        btn.disabled = true;
        btn.style.backgroundColor = "#ccc";
        btn.style.cursor = "default";
    }
};
// Exporta para o escopo global (window)
window.toggleWishlist = toggleWishlist;
window.gerarHTMLCardProduto = gerarHTMLCardProduto;
window.ordenarProdutosGlobal = ordenarProdutosGlobal;
window.abrirModalProduto = abrirModalProduto;
window.toggleSortMenu = toggleSortMenu;
window.aplicarOrdenacao = aplicarOrdenacao;
window.rolarPara = rolarPara;
window.comprarDireto = comprarDireto;
window.fecharModalProduto = fecharModalProduto;
