
async function carregarProdutosPorCategoria(categoriaDesejada, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = '<p style="text-align: center;">Carregando...</p>';

    try {
        const response = await fetch(`${API_BASE_URL}/produtos`);
        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }
        
        const todosProdutos = await response.json();
        
        // Filtra pelo nome da categoria (ignorando maiúsculas/minúsculas)
        const produtosFiltrados = todosProdutos.filter(p => 
            p.categoria.toLowerCase() === categoriaDesejada.toLowerCase()
        );
        
        if (produtosFiltrados.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666;">Nenhum produto encontrado nesta categoria.</p>';
            return;
        }

        // Renderiza
        container.innerHTML = produtosFiltrados.map(criarCardProduto).join('');

    } catch (error) {
        console.error(`Falha ao carregar produtos para ${categoriaDesejada}:`, error);
        container.innerHTML = '<p class="erro" style="text-align: center; color: red;">Erro ao carregar produtos.</p>';
    }
}
// Adicione esta função ao final do integracao_categoria.js
async function carregarCategorias() {
    try {
        // Usa API_BASE_URL definido em interfase.js
        const response = await fetch(`${API_BASE_URL}/categorias`); 
        const categorias = await response.json();

        // 1. Popula o menu lateral (painel mobile)
        const panelBody = document.getElementById('categorias-panel-body');
        if (panelBody) {
            panelBody.innerHTML = categorias.map(c => `
                <a href="categoria.html?nome=${c.nome}" class="categoria-item">
                    ${c.nome}
                </a>
            `).join('');
        }
        
        // 2. Popula o menu horizontal (desktop)
        const desktopMenu = document.querySelector('.menu-links'); 
        if (desktopMenu) {
            desktopMenu.innerHTML = categorias.map(c => `
                <a href="categoria.html?nome=${c.nome}">${c.nome}</a>
            `).join('');
        }

    } catch (error) {
        console.error("Erro ao carregar categorias:", error);
    }
}

// Inicializa o carregamento das categorias assim que o script é carregado
carregarCategorias();
// Chame a função certa dependendo da página
// No page-1.html, rode: carregarProdutosPorCategoria('Masculino', 'produtos-masculinos');
// No page-2.html, rode: carregarProdutosPorCategoria('Feminino', 'produtos-femininos');
