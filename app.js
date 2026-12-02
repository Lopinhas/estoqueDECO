const STORAGE_KEY = 'estoque_prateleiras_v2';
const HISTORY_KEY = 'historico_pesquisa_sessao';

let estoque = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let historicoBusca = JSON.parse(sessionStorage.getItem(HISTORY_KEY)) || [];

document.addEventListener('DOMContentLoaded', () => {
    renderizarEstoque(estoque);
    renderizarHistorico();
});

function renderizarEstoque(dados) {
    const container = document.getElementById('listaEstoque');
    const badgeTotal = document.getElementById('totalItensBadge');
    container.innerHTML = '';

    badgeTotal.innerText = `Total: ${dados.length} itens encontrados`;

    if (dados.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; color:#64748b; padding:40px 20px;">
                <p>Nenhum produto encontrado.</p>
                <small>Importe sua planilha do Excel ou clique em "+ Novo Item".</small>
            </div>`;
        return;
    }

    dados.forEach((item) => {
        const indexReal = estoque.findIndex(el => el.codigo === item.codigo && el.descricao === item.descricao);

        const card = document.createElement('div');
        card.className = 'card-item';
        card.innerHTML = `
            <div class="card-top">
                <span class="badge-prateleira">📍 ${item.prateleira || 'S/N'}</span>
                <span class="card-codigo">Cód: <strong>${item.codigo}</strong></span>
            </div>
            <div class="card-descricao">${item.descricao}</div>
            <div class="card-bottom">
                <div class="qtd-control">
                    <button class="btn-qtd" onclick="alterarQtd(${indexReal}, -1)">-</button>
                    <span>Qtd: <strong>${item.quantidade || 0}</strong></span>
                    <button class="btn-qtd" onclick="alterarQtd(${indexReal}, 1)">+</button>
                </div>
                <div class="card-actions">
                    <button onclick="editarItem(${indexReal})" title="Editar">✏️</button>
                    <button onclick="deletarItem(${indexReal})" title="Excluir">🗑️</button>
                </div>
            </div>
            ${item.observacoes ? `<small style="color:#64748b; font-size:0.75rem;">Obs: ${item.observacoes}</small>` : ''}
        `;
        container.appendChild(card);
    });
}

function filtrarEstoque() {
    const inputEl = document.getElementById('searchInput');
    const termo = inputEl.value.toLowerCase().trim();

    const resultado = estoque.filter(item => 
        String(item.codigo).toLowerCase().includes(termo) ||
        String(item.descricao).toLowerCase().includes(termo) ||
        String(item.prateleira).toLowerCase().includes(termo) ||
        String(item.observacoes).toLowerCase().includes(termo)
    );
    renderizarEstoque(resultado);

    // Se houver texto digitado, armazena no histórico da sessão
    if (termo.length > 0) {
        adicionarAoHistorico(inputEl.value.trim());
    }
}

function adicionarAoHistorico(termo) {
    // Evita duplicatas consecutivas ou já existentes no topo
    if (!historicoBusca.includes(termo)) {
        historicoBusca.unshift(termo); // Adiciona no começo
        if (historicoBusca.length > 15) historicoBusca.pop(); // Limita a 15 itens
        sessionStorage.setItem(HISTORY_KEY, JSON.stringify(historicoBusca));
        renderizarHistorico();
    }
}

function renderizarHistorico() {
    const section = document.getElementById('historySection');
    const container = document.getElementById('historyChips');
    container.innerHTML = '';

    if (historicoBusca.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    historicoBusca.forEach(termo => {
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.innerText = termo;
        chip.onclick = () => {
            document.getElementById('searchInput').value = termo;
            filtrarEstoque();
        };
        container.appendChild(chip);
    });
}

function limparHistorico() {
    historicoBusca = [];
    sessionStorage.removeItem(HISTORY_KEY);
    renderizarHistorico();
}

function limparBuscaFiltro() {
    document.getElementById('searchInput').value = '';
    renderizarEstoque(estoque);
}

function alterarQtd(index, valor) {
    let atual = parseInt(estoque[index].quantidade) || 0;
    atual += valor;
    if (atual < 0) atual = 0;
    estoque[index].quantidade = atual;
    salvarEAtualizar();
}

function salvarItem(event) {
    event.preventDefault();
    const id = document.getElementById('itemId').value;
    const novoItem = {
        codigo: document.getElementById('codigoInput').value,
        descricao: document.getElementById('descricaoInput').value,
        prateleira: document.getElementById('prateleiraInput').value,
        quantidade: parseInt(document.getElementById('qtdInput').value) || 0,
        observacoes: document.getElementById('obsInput').value
    };

    if (id !== '') {
        estoque[id] = novoItem;
    } else {
        estoque.unshift(novoItem);
    }

    salvarEAtualizar();
    fecharModal();
}

function editarItem(index) {
    const item = estoque[index];
    document.getElementById('itemId').value = index;
    document.getElementById('codigoInput').value = item.codigo;
    document.getElementById('descricaoInput').value = item.descricao;
    document.getElementById('prateleiraInput').value = item.prateleira;
    document.getElementById('qtdInput').value = item.quantidade || 0;
    document.getElementById('obsInput').value = item.observacoes || '';
    
    document.getElementById('modalTitulo').innerText = 'Editar Item';
    document.getElementById('modalItem').style.display = 'flex';
}

function deletarItem(index) {
    if (confirm('Deseja realmente excluir este item do estoque?')) {
        estoque.splice(index, 1);
        salvarEAtualizar();
    }
}

function salvarEAtualizar() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estoque));
    filtrarEstoque();
}

function abrirModalCadastro() {
    document.getElementById('formItem').reset();
    document.getElementById('itemId').value = '';
    document.getElementById('modalTitulo').innerText = 'Cadastrar Novo Item';
    document.getElementById('modalItem').style.display = 'flex';
}

function fecharModal() {
    document.getElementById('modalItem').style.display = 'none';
}

function importarExcel(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        const sheetName = workbook.SheetNames.includes('Estoque') ? 'Estoque' : workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);

        const novosItens = json.map(row => ({
            prateleira: String(row['Prateleira'] || 'S/N'),
            codigo: String(row['Código'] || ''),
            descricao: String(row['Descrição do item'] || ''),
            quantidade: parseInt(row['Quantidade']) || 0,
            observacoes: String(row['Observações'] || '')
        }));

        estoque = [...novosItens, ...estoque];
        salvarEAtualizar();
        alert(`Sucesso! ${novosItens.length} itens da planilha foram carregados.`);
    };
    reader.readAsArrayBuffer(file);
}
