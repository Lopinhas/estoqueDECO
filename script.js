// Carrega dados iniciais do LocalStorage
let produtos = JSON.parse(localStorage.getItem("stockpro") || "[]");

// Limite para aviso de estoque baixo
const LIMITE_ESTOQUE_BAIXO = 5;

function salvarLocal() {
    localStorage.setItem("stockpro", JSON.stringify(produtos));
    filtrar();
}

function cadastrar() {
    const codigoInput = document.getElementById("codigo");
    const nomeInput = document.getElementById("nome");
    const quantidadeInput = document.getElementById("quantidade");
    const prateleiraInput = document.getElementById("prateleira");
    const mensagem = document.getElementById("mensagem");

    const codigo = codigoInput.value.trim();
    const nome = nomeInput.value.trim();
    const quantidade = quantidadeInput.value;
    const prateleira = prateleiraInput.value;

    if (!codigo || !nome || quantidade === "" || Number(quantidade) < 0) {
        exibirMensagem("Preencha todos os campos corretamente.", "var(--danger)");
        return;
    }

    // Validação de duplicidade por código
    if (produtos.some(p => p.codigo.toLowerCase() === codigo.toLowerCase())) {
        exibirMensagem("Código já cadastrado no estoque.", "var(--danger)");
        return;
    }

    produtos.push({
        codigo,
        nome,
        quantidade: Number(quantidade),
        prateleira,
        dataCriacao: new Date().toISOString()
    });

    salvarLocal();
    exibirMensagem("Produto cadastrado com sucesso!", "var(--success)");

    // Reseta form
    codigoInput.value = "";
    nomeInput.value = "";
    quantidadeInput.value = "";
    codigoInput.focus();
}

function alterarQuantidade(codigo, delta) {
    const p = produtos.find(item => item.codigo === codigo);
    if (p) {
        const novaQtd = p.quantidade + delta;
        if (novaQtd >= 0) {
            p.quantidade = novaQtd;
            salvarLocal();
        }
    }
}

function editarPrateleira(codigo) {
    const p = produtos.find(item => item.codigo === codigo);
    if (!p) return;

    const novaPrateleira = prompt(`Mudar prateleira para o item "${p.nome}":\n(Opções: A1, A2, A3, A4, A5, A6, A7)`, p.prateleira);
    if (novaPrateleira) {
        const formatada = novaPrateleira.trim().toUpperCase();
        if (["A1", "A2", "A3", "A4", "A5", "A6", "A7"].includes(formatada)) {
            p.prateleira = formatada;
            salvarLocal();
        } else {
            alert("Prateleira inválida. Use valores de A1 até A7.");
        }
    }
}

function excluir(codigo) {
    const p = produtos.find(item => item.codigo === codigo);
    if (!p) return;

    if (confirm(`Remover "${p.nome}" do estoque?`)) {
        produtos = produtos.filter(item => item.codigo !== codigo);
        salvarLocal();
    }
}

function filtrar() {
    const termo = document.getElementById("pesquisa").value.trim().toLowerCase();
    const prateleiraFiltro = document.getElementById("filtro-prateleira").value;
    const lista = document.getElementById("lista");
    const totalSpan = document.getElementById("total-itens");

    let filtrados = produtos.filter(p => {
        const atendeTexto = p.codigo.toLowerCase().includes(termo) || p.nome.toLowerCase().includes(termo);
        const atendePrateleira = prateleiraFiltro === "TODAS" || p.prateleira === prateleiraFiltro;
        return atendeTexto && atendePrateleira;
    });

    totalSpan.textContent = `(${filtrados.length} de ${produtos.length})`;

    if (filtrados.length === 0) {
        lista.innerHTML = `<div class="empty-state">Nenhum produto encontrado.</div>`;
        return;
    }

    lista.innerHTML = filtrados.map(p => {
        let statusClass = "status-ok";
        if (p.quantidade === 0) statusClass = "status-zero";
        else if (p.quantidade <= LIMITE_ESTOQUE_BAIXO) statusClass = "status-baixo";

        return `
            <div class="produto-item ${statusClass}">
                <div class="produto-header">
                    <div class="produto-nome">${escapar(p.nome)}</div>
                    <span class="badge-prateleira" onclick="editarPrateleira('${escapar(p.codigo)}')" title="Clique para trocar prateleira">
                        📍 ${escapar(p.prateleira)} ✏️
                    </span>
                </div>

                <div class="produto-info">
                    Código: <span>${escapar(p.codigo)}</span> | Qtd Atual: <span>${p.quantidade}</span>
                </div>

                <div class="acoes-estoque">
                    <div class="qtd-control">
                        <button class="btn-qtd" onclick="alterarQuantidade('${escapar(p.codigo)}', -1)">-</button>
                        <button class="btn-qtd" onclick="alterarQuantidade('${escapar(p.codigo)}', 1)">+</button>
                    </div>
                    <button class="btn-del" onclick="excluir('${escapar(p.codigo)}')">Excluir</button>
                </div>
            </div>
        `;
    }).join("");
}

function exibirMensagem(texto, cor) {
    const msg = document.getElementById("mensagem");
    msg.style.color = cor;
    msg.textContent = texto;
    setTimeout(() => { msg.textContent = ""; }, 3000);
}

function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[c]);
}

// Inicializa a renderização
filtrar();
