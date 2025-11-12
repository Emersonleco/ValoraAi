document.addEventListener("DOMContentLoaded", () => {
    // ===== CONFIGURAÇÃO =====
    const MARGEM_ADEQUADA_MINIMA = 40; // Em porcentagem (40%).

    // ===== BANCO DE DADOS =====
    let ingredientes = carregarDados('ingredientes');
    let pratos = carregarDados('pratos');

    function salvarDados(chave, dados) {
        localStorage.setItem(chave, JSON.stringify(dados));
    }

    function carregarDados(chave) {
        const dados = localStorage.getItem(chave);
        return dados ? JSON.parse(dados) : [];
    }

    // ===== CONTROLE DE ABAS =====
    const navTabs = document.querySelectorAll("#nav-tabs a");
    const tabContents = document.querySelectorAll(".tab-content");

    function showTab(index) {
        navTabs.forEach((tab, i) => tab.classList.toggle("active", i === index));
        tabContents.forEach((content, i) => content.classList.toggle("active-tab", i === index));
    }
    showTab(0);

    navTabs.forEach((tab, index) => {
        tab.addEventListener("click", (e) => {
            e.preventDefault();
            showTab(index);
        });
    });

    // ===== FUNÇÕES GERAIS =====
    function gerarId() { 
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
    }

    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // ===== FUNÇÃO DE ATUALIZAR DASHBOARD =====
    function atualizarDashboard() {
        const totalIngredientes = ingredientes.length;
        const totalPratos = pratos.length;
        
        let pratosMargemBoa = 0;
        let pratosMargemBaixa = 0;

        pratos.forEach(prato => {
            const custo = calcularCustoPrato(prato);
            const precoVenda = prato.precoVenda;
            let margem = 0;
            
            if (precoVenda > 0 && precoVenda > custo) {
                margem = ((precoVenda - custo) / precoVenda) * 100;
            }

            if (margem >= MARGEM_ADEQUADA_MINIMA) {
                pratosMargemBoa++;
            } else {
                pratosMargemBaixa++;
            }
        });

        document.getElementById("dashboard-total-ingredientes").textContent = totalIngredientes;
        document.getElementById("dashboard-total-pratos").textContent = totalPratos;
        document.getElementById("dashboard-pratos-margem-boa").textContent = pratosMargemBoa;
        document.getElementById("dashboard-pratos-margem-baixa").textContent = pratosMargemBaixa;
    }

    // ===== MODAL MANAGER =====
    function setupModal(modalId, addButtonSelector, onConfirm, onOpen = () => true) {
        const modal = document.getElementById(modalId);
        const addBtn = document.querySelector(addButtonSelector);
        const closeBtn = modal.querySelector(".close");
        const confirmBtn = modal.querySelector(".confirmAdd");

        addBtn.addEventListener("click", () => { if (onOpen()) modal.style.display = "block"; });
        closeBtn.addEventListener("click", () => modal.style.display = "none");
        window.addEventListener("click", (e) => { if (e.target === modal) modal.style.display = "none"; });
        confirmBtn.addEventListener("click", onConfirm);
        
        return modal;
    }
    
    // ===== ABA DE INGREDIENTES (REFEITA) =====
    const ingContent = document.querySelector("#tab-ingredientes .full-col");
    const searchIngredientesInput = document.getElementById("searchIngredientes");
    searchIngredientesInput.addEventListener('input', () => renderIngredientes(searchIngredientesInput.value));

    const ingModal = setupModal("modal-ingredientes", "#tab-ingredientes .add-item-btn", handleConfirmIngrediente, () => {
        resetIngredienteModal(true);
        return true;
    });

    function handleConfirmIngrediente() {
        const id = document.getElementById("ingId").value;
        const nome = document.getElementById("ingName").value.trim();
        const precoCompra = parseFloat(document.getElementById("ingPrecoCompra").value);
        const qtdCompra = parseFloat(document.getElementById("ingQtdCompra").value);
        const unidadeCompra = document.getElementById("ingUnidadeCompra").value;
        
        if (!nome || isNaN(precoCompra) || isNaN(qtdCompra) || !unidadeCompra || precoCompra <= 0 || qtdCompra <= 0) {
            return showToast("Preencha todos os campos com valores válidos!", "error");
        }
        
        let custoBase = 0;
        let unidadeBase = '';

        // Calcula o custo pela unidade base (g, mL ou un)
        if (unidadeCompra === 'kg') {
            unidadeBase = 'g';
            custoBase = precoCompra / (qtdCompra * 1000); // Custo por grama
        } else if (unidadeCompra === 'L') {
            unidadeBase = 'mL';
            custoBase = precoCompra / (qtdCompra * 1000); // Custo por mL
        } else { // 'un'
            unidadeBase = 'un';
            custoBase = precoCompra / qtdCompra; // Custo por unidade
        }
        
        const ingredienteData = { id: id || gerarId(), nome, precoCompra, qtdCompra, unidadeCompra, custoBase, unidadeBase };

        if (id) {
            const index = ingredientes.findIndex(i => i.id === id);
            if (index > -1) ingredientes[index] = ingredienteData;
            showToast("Ingrediente atualizado!");
        } else {
            ingredientes.push(ingredienteData);
            showToast("Ingrediente adicionado!");
        }

        salvarDados('ingredientes', ingredientes);
        searchIngredientesInput.value = '';
        renderIngredientes();
        atualizarDashboard();
        resetIngredienteModal(false);
    }
    
    function resetIngredienteModal(apenasLimpar = false) {
        if (!apenasLimpar) ingModal.style.display = "none";
        ingModal.querySelector('.modal-title').textContent = "Novo ingrediente";
        document.getElementById("ingId").value = "";
        document.getElementById("ingName").value = "";
        document.getElementById("ingPrecoCompra").value = "";
        document.getElementById("ingQtdCompra").value = "";
        document.getElementById("ingUnidadeCompra").value = "kg"; // Reseta para o padrão
    }

    function renderIngredientes(filtro = '') {
        ingContent.innerHTML = "";
        const template = document.getElementById("template-ingrediente-item");
        const filtroLC = filtro.toLowerCase();
        const ingredientesFiltrados = ingredientes.filter(ing => ing.nome.toLowerCase().includes(filtroLC));

        ingredientesFiltrados.forEach(i => {
            const item = template.content.cloneNode(true);
            item.querySelector("strong").textContent = i.nome;
            // Formata o custo base para exibir mais casas decimais 
            item.querySelector(".custo-base").textContent = i.custoBase.toFixed(4);
            item.querySelector(".unidade-base").textContent = i.unidadeBase;
            item.querySelector('.item').dataset.id = i.id;
            ingContent.appendChild(item);
        });
    }

    ingContent.addEventListener("click", e => {
        const id = e.target.closest('.item')?.dataset.id;
        if (!id) return;

        if (e.target.classList.contains("remove-btn")) {
            // Adiciona uma verificação para não excluir ingrediente em uso
            const emUso = pratos.some(p => p.ingredientes.some(i => i.idIngrediente === id));
            if (emUso) {
                return showToast("Este ingrediente está em uso em um prato e não pode ser removido.", "error");
            }
            
            ingredientes = ingredientes.filter(ing => ing.id !== id);
            salvarDados('ingredientes', ingredientes);
            renderIngredientes(searchIngredientesInput.value);
            atualizarDashboard();
            showToast("Ingrediente removido.", "info");

        } else if (e.target.classList.contains("edit-btn")) {
            const ingrediente = ingredientes.find(ing => ing.id === id);
            ingModal.querySelector('.modal-title').textContent = "Editar ingrediente";
            document.getElementById("ingId").value = ingrediente.id;
            document.getElementById("ingName").value = ingrediente.nome;
            document.getElementById("ingPrecoCompra").value = ingrediente.precoCompra;
            document.getElementById("ingQtdCompra").value = ingrediente.qtdCompra;
            document.getElementById("ingUnidadeCompra").value = ingrediente.unidadeCompra;
            ingModal.style.display = "block";
        }
    });

    // ===== ABA DE PRATOS =====
    const pratosContent = document.getElementById("pratos-list-container");
    const searchPratosInput = document.getElementById("searchPratos");
    searchPratosInput.addEventListener('input', () => renderPratos(searchPratosInput.value));

    const pratosModal = setupModal("modal-pratos", "#tab-pratos .add-item-btn", handleConfirmPrato, () => {
        if (ingredientes.length === 0) {
            showToast("Cadastre ingredientes antes de criar pratos!", "error");
            return false;
        }
        resetPratoModal(true);
        renderListaIngredientesModal();
        updateCustoPratoModal();
        return true;
    });
    
    // --- LÓGICA DE CÁLCULO DE PREÇO NO MODAL ---
    let isUpdatingPrice = false;
    const pratoPrecoInput = document.getElementById('pratoPreco');
    const pratoMargemInput = document.getElementById('pratoMargem');
    const custoPratoModalDiv = document.getElementById('custo-prato-modal');

    pratoMargemInput.addEventListener('input', () => updatePrecoFromMargem());
    pratoPrecoInput.addEventListener('input', () => updateMargemFromPreco());

    function updateCustoPratoModal() {
        const custo = calcularCustoPratoModal();
        custoPratoModalDiv.textContent = `Custo do prato: R$ ${custo.toFixed(2)}`;
        updatePrecoFromMargem();
        return custo;
    }
    
    function updatePrecoFromMargem() {
        if (isUpdatingPrice) return;
        isUpdatingPrice = true;
        const custo = calcularCustoPratoModal();
        const margem = parseFloat(pratoMargemInput.value);
        if (isNaN(margem) || margem >= 100) {
            pratoPrecoInput.value = '';
        } else {
            const preco = custo / (1 - (margem / 100));
            pratoPrecoInput.value = preco.toFixed(2);
        }
        isUpdatingPrice = false;
    }

    function updateMargemFromPreco() {
        if (isUpdatingPrice) return;
        isUpdatingPrice = true;
        const custo = calcularCustoPratoModal();
        const preco = parseFloat(pratoPrecoInput.value);
        if (isNaN(preco) || preco <= 0 || preco <= custo) {
            pratoMargemInput.value = '';
        } else {
            const margem = ((preco - custo) / preco) * 100;
            pratoMargemInput.value = margem.toFixed(1);
        }
        isUpdatingPrice = false;
    }

    function calcularCustoPratoModal() {
        let custoTotal = 0;
        pratosModal.querySelectorAll('.quantidadeIngrediente').forEach(input => {
            const id = input.dataset.id;
            const qtd = parseFloat(input.value) || 0;
            const ingrediente = ingredientes.find(i => i.id === id);
            // USA O CUSTO BASE (por g/mL/un)
            if(ingrediente) custoTotal += ingrediente.custoBase * qtd;
        });
        return custoTotal;
    }
    // --- FIM DA LÓGICA DE CÁLCULO ---

    document.getElementById("searchIngredientesModal").addEventListener('input', (e) => {
        const pratoId = document.getElementById('pratoId').value;
        const prato = pratos.find(p => p.id === pratoId);
        renderListaIngredientesModal(prato, e.target.value);
    });

    function handleConfirmPrato() {
        const id = document.getElementById("pratoId").value;
        const nome = document.getElementById("pratoName").value.trim();
        const precoVenda = parseFloat(document.getElementById("pratoPreco").value);
        if (!nome || isNaN(precoVenda) || precoVenda <= 0) return showToast("Preencha nome e preço de venda válido!", "error");

        const ingredientesUsados = [];
        pratosModal.querySelectorAll(".quantidadeIngrediente").forEach(input => {
            const ingId = input.dataset.id;
            const qtd = parseFloat(input.value);
            if (!isNaN(qtd) && qtd > 0) ingredientesUsados.push({ idIngrediente: ingId, quantidade: qtd });
        });

        if (ingredientesUsados.length === 0) return showToast("Informe ao menos um ingrediente!", "error");

        const pratoData = { id, nome, precoVenda, ingredientes: ingredientesUsados };
        if (id) {
            const index = pratos.findIndex(p => p.id === id);
            if (index > -1) pratos[index] = pratoData;
            showToast("Prato atualizado!");
        } else {
            pratoData.id = gerarId();
            pratos.push(pratoData);
            showToast("Prato adicionado!");
        }
        
        salvarDados('pratos', pratos);
        searchPratosInput.value = '';
        renderPratos();
        atualizarDashboard();
        resetPratoModal(false);
    }

    function resetPratoModal(apenasLimpar = false) {
        if (!apenasLimpar) pratosModal.style.display = "none";
        pratosModal.querySelector('.modal-title').textContent = "Novo prato";
        ['pratoId', 'pratoName', 'pratoPreco', 'pratoMargem', 'searchIngredientesModal'].forEach(id => document.getElementById(id).value = '');
        pratosModal.querySelector(".listaIngredientes").innerHTML = "";
    }
    
    function renderListaIngredientesModal(prato, filtro = '') {
        const listaDiv = pratosModal.querySelector(".listaIngredientes");
        listaDiv.innerHTML = "";
        
        const filtroLC = filtro.toLowerCase();
        const ingredientesFiltrados = ingredientes.filter(ing => ing.nome.toLowerCase().includes(filtroLC));
        
        ingredientesFiltrados.forEach(ing => {
            const ingUsado = prato?.ingredientes.find(i => i.idIngrediente === ing.id);
            const div = document.createElement("div");
            // ATUALIZADO: Mostra o custo por unidade base (g/mL/un)
            div.innerHTML = `
                <label>${ing.nome} - R$ ${ing.custoBase.toFixed(4)} por ${ing.unidadeBase}:</label>
                <input type="number" min="0" step="0.01" class="quantidadeIngrediente" data-id="${ing.id}" placeholder="Qtde. em ${ing.unidadeBase}" value="${ingUsado?.quantidade || ''}">
            `;
            listaDiv.appendChild(div);
        });

        listaDiv.removeEventListener('input', updateCustoPratoModal);
        listaDiv.addEventListener('input', updateCustoPratoModal);
    }

    // ===== RENDERPRATOS  =====
    function renderPratos(filtro = '') {
        pratosContent.innerHTML = "";
        const template = document.getElementById("template-prato-item");
        const filtroLC = filtro.toLowerCase();
        const pratosFiltrados = pratos.filter(p => p.nome.toLowerCase().includes(filtroLC));

        pratosFiltrados.forEach(p => {
            const custo = calcularCustoPrato(p);
            const margem = p.precoVenda > 0 ? ((p.precoVenda - custo) / p.precoVenda) * 100 : 0;
            const item = template.content.cloneNode(true);
            
            item.querySelector(".ficha-nome").textContent = p.nome;
            item.querySelector(".custo").textContent = custo.toFixed(2);
            item.querySelector(".venda").textContent = p.precoVenda.toFixed(2);
            item.querySelector(".margem").textContent = margem.toFixed(1);
            item.querySelector('.item-ficha').dataset.id = p.id;

            const tbody = item.querySelector("tbody");
            p.ingredientes.forEach(itemIngrediente => {
                const ing = ingredientes.find(i => i.id === itemIngrediente.idIngrediente);
                if (!ing) return; 

                const tr = document.createElement('tr');
                // ATUALIZADO: Mostra a unidade base (g/mL/un)
                tr.innerHTML = `
                    <td>${ing.nome}</td>
                    <td>${itemIngrediente.quantidade}</td>
                    <td>${ing.unidadeBase}</td>
                `;
                tbody.appendChild(tr);
            });
            
            pratosContent.appendChild(item);
        });
    }

    function calcularCustoPrato(prato) {
        return prato.ingredientes.reduce((total, item) => {
            const ing = ingredientes.find(i => i.id === item.idIngrediente);
            return total + (ing ? ing.custoBase * item.quantidade : 0);
        }, 0);
    }

    pratosContent.addEventListener("click", e => {
        const id = e.target.closest('.item-ficha')?.dataset.id;
        if (!id) return;
        
        if (e.target.classList.contains("remove-btn")) {
            pratos = pratos.filter(p => p.id !== id);
            salvarDados('pratos', pratos);
            renderPratos(searchPratosInput.value);
            atualizarDashboard();
            showToast("Prato removido.", "info");
        } else if (e.target.classList.contains("edit-btn")) {
            const prato = pratos.find(p => p.id === id);
            pratosModal.querySelector('.modal-title').textContent = "Editar prato";
            document.getElementById("pratoId").value = prato.id;
            document.getElementById("pratoName").value = prato.nome;
            document.getElementById("pratoPreco").value = prato.precoVenda;
            renderListaIngredientesModal(prato);
            updateCustoPratoModal();
            updateMargemFromPreco();
            pratosModal.style.display = "block";
        }
    });

    // ===== INICIALIZAÇÃO =====
    renderIngredientes();
    renderPratos();
    atualizarDashboard();
});