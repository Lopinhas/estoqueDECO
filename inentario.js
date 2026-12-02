const CHAVE_ESTOQUE = "estoque_prateleiras_v2";
const CHAVE_INVENTARIO = "inventario_deco_v1";

let estoque = JSON.parse(localStorage.getItem(CHAVE_ESTOQUE) || "[]");
let contagens = JSON.parse(localStorage.getItem(CHAVE_INVENTARIO) || "{}");

function chave(item) {
    return [item.codigo, item.descricao, item.prateleira]
        .map(v => String(v || "").trim().toLowerCase())
        .join("|");
}

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[c]);
}

function salvarContagens() {
    localStorage.setItem(CHAVE_INVENTARIO, JSON.stringify(contagens));
}

function atualizarEstoque() {
    estoque = JSON.parse(localStorage.getItem(CHAVE_ESTOQUE) || "[]");
}

function iniciarContagem(item, valor) {
    if (valor === "" || !Number.isInteger(Number(valor)) || Number(valor) < 0) {
        alert("Informe uma quantidade inteira igual ou maior que zero.");
        return;
    }

    const id = chave(item);
    const quantidadeSistema = Number(item.quantidade) || 0;

    if (!contagens[id]) {
        contagens[id] = {
            baseQuantidade: quantidadeSistema,
            quantidadeFisica: Number(valor),
            data: new Date().toISOString()
        };
    } else {
        contagens[id].quantidadeFisica = Number(valor);
        contagens[id].data = new Date().toISOString();
    }

    salvarContagens();
    renderizar();
}

function renderizar() {
    atualizarEstoque();

    const busca = document.getElementById("busca").value.trim().toLowerCase();
    const filtro = document.getElementById("filtro").value;
    const lista = document.getElementById("lista");

    let contados = 0;
    let divergencias = 0;

    estoque.forEach(item => {
        const c = contagens[chave(item)];
        if (c) {
            contados++;
            if (Number(c.quantidadeFisica) !== Number(c.baseQuantidade)) {
                divergencias++;
            }
        }
    });

    document.getElementById("total").textContent = estoque.length;
    document.getElementById("contados").textContent = contados;
    document.getElementById("divergencias").textContent = divergencias;

    document.getElementById("statusInventario").textContent =
        contados === 0 ? "Nenhuma contagem iniciada." :
        `${contados} de ${estoque.length} produtos conferidos.`;

    const filtrados = estoque.filter(item => {
        const id = chave(item);
        const c = contagens[id];
        const texto = [
            item.codigo, item.descricao, item.prateleira
        ].join(" ").toLowerCase();

        const atendeBusca = texto.includes(busca);
        const diff = c ? Number(c.quantidadeFisica) - Number(c.baseQuantidade) : 0;

        const atendeFiltro =
            filtro === "todos" ||
            (filtro === "pendentes" && !c) ||
            (filtro === "contados" && !!c) ||
            (filtro === "divergencias" && !!c && diff !== 0);

        return atendeBusca && atendeFiltro;
    });

    if (filtrados.length === 0) {
        lista.innerHTML = '<div class="vazio">Nenhum produto encontrado.</div>';
        return;
    }

    lista.innerHTML = filtrados.map(item => {
        const id = chave(item);
        const c = contagens[id];
        const sistema = c ? Number(c.baseQuantidade) : Number(item.quantidade) || 0;
        const fisico = c ? Number(c.quantidadeFisica) : "";
        const diff = c ? fisico - sistema : 0;

        const classe = !c ? "" : diff === 0 ? "ok" : diff < 0 ? "falta" : "sobra";
        const resultado = !c ? "Aguardando contagem" :
            diff === 0 ? "✓ Sem divergência" :
            diff < 0 ? `▼ Faltam ${Math.abs(diff)} unidades` :
            `▲ Sobram ${diff} unidades`;

        return `
        <article class="produto ${classe}">
            <div class="info">📍 ${escapar(item.prateleira || "S/N")} · Código: ${escapar(item.codigo)}</div>
            <h3>${escapar(item.descricao)}</h3>
            <div class="info">Quantidade no sistema: <strong>${sistema}</strong></div>
            <div class="contagem">
                <input type="number" min="0" step="1"
                    id="qtd-${escapar(id)}"
                    placeholder="Quantidade física"
                    value="${c ? fisico : ""}">
                <button onclick="contarPorId('${encodeURIComponent(id)}')">Contar</button>
            </div>
            <div class="diferenca">${resultado}</div>
        </article>`;
    }).join("");
}

function contarPorId(idCodificado) {
    const id = decodeURIComponent(idCodificado);
    const item = estoque.find(p => chave(p) === id);
    if (!item) return alert("Produto não encontrado.");

    const campo = document.getElementById("qtd-" + id);
    iniciarContagem(item, campo.value);
}

function autorizarAjustes() {
    atualizarEstoque();

    const pendentes = [];
    let atualizados = 0;

    estoque.forEach(item => {
        const c = contagens[chave(item)];
        if (!c) return;

        const base = Number(c.baseQuantidade);
        const atual = Number(item.quantidade) || 0;
        const fisico = Number(c.quantidadeFisica);

        if (fisico === base) return;

        if (atual !== base) {
            pendentes.push(item.codigo);
            return;
        }

        item.quantidade = fisico;
        atualizados++;
    });

    if (atualizados === 0) {
        alert(pendentes.length
            ? "Nenhum ajuste realizado. Alguns produtos mudaram no estoque desde o início da contagem: " + pendentes.join(", ")
            : "Não existem divergências para ajustar.");
        return;
    }

    const mensagem = `Você autoriza atualizar ${atualizados} produto(s) no estoque?` +
        (pendentes.length ? `\n\n${pendentes.length} produto(s) foram ignorados porque o estoque mudou durante a contagem.` : "");

    if (!confirm(mensagem)) return;

    // Recarrega para evitar sobrescrever mudanças feitas em outra aba.
    atualizarEstoque();
    let aplicados = 0;
    const ignorados = [];

    estoque.forEach(item => {
        const c = contagens[chave(item)];
        if (!c) return;

        const base = Number(c.baseQuantidade);
        const fisico = Number(c.quantidadeFisica);
        if (fisico === base) return;

        if ((Number(item.quantidade) || 0) !== base) {
            ignorados.push(item.codigo);
            return;
        }

        item.quantidade = fisico;
        aplicados++;
    });

    if (aplicados === 0) {
        alert("O estoque mudou. Atualize a página e confira novamente.");
        return;
    }

    localStorage.setItem(CHAVE_ESTOQUE, JSON.stringify(estoque));

    const historico = JSON.parse(localStorage.getItem("historico_ajustes_deco") || "[]");
    historico.unshift({
        data: new Date().toISOString(),
        produtosAjustados: aplicados,
        produtosIgnorados: ignorados
    });
    localStorage.setItem("historico_ajustes_deco", JSON.stringify(historico));

    contagens = {};
    salvarContagens();
    renderizar();

    alert(`${aplicados} produto(s) atualizado(s) com sucesso!` +
        (ignorados.length ? `\nIgnorados: ${ignorados.join(", ")}` : ""));
}

function zerarContagem() {
    if (!confirm("Deseja apagar as contagens atuais? O estoque não será alterado.")) return;
    contagens = {};
    salvarContagens();
    renderizar();
}

function exportarRelatorio() {
    atualizarEstoque();

    const linhas = [
        ["Código", "Descrição", "Prateleira", "Estoque base", "Contagem física", "Diferença", "Situação"]
    ];

    estoque.forEach(item => {
        const c = contagens[chave(item)];
        const base = c ? Number(c.baseQuantidade) : Number(item.quantidade) || 0;
        const fisico = c ? Number(c.quantidadeFisica) : "";
        const diff = c ? fisico - base : "";
        const situacao = !c ? "Pendente" : diff === 0 ? "Conferido" : diff < 0 ? "Falta" : "Sobra";

        linhas.push([
            item.codigo, item.descricao, item.prateleira,
            base, fisico, diff, situacao
        ]);
    });

    const csv = "\uFEFF" + linhas.map(linha =>
        linha.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(";")
    ).join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventario-deco.csv";
    link.click();
    URL.revokeObjectURL(url);
}

function imprimirRelatorio() {
    exportarRelatorio();
    alert("O relatório CSV foi baixado. Abra-o para imprimir ou salvar em PDF.");
}

document.getElementById("busca").addEventListener("input", renderizar);
document.getElementById("filtro").addEventListener("change", renderizar);

renderizar();
