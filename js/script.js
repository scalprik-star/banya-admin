(function() {
    // ===== КОНФИГУРАЦИЯ =====
    // ⚠️ ЗАМЕНИТЕ НА ВАШ URL (тот же, что и для формы, но с GET-запросами)
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzQOUK1QbbgXidvGNN_sNySN3POSS8UFyn1AY0bvqjc6pCxytnbazKd754k1TmNzMNdoQ/exechttps://script.google.com/macros/s/AKfycbzQOUK1QbbgXidvGNN_sNySN3POSS8UFyn1AY0bvqjc6pCxytnbazKd754k1TmNzMNdoQ/exec';

    let allClients = [];
    let filteredClients = [];

    // ===== DOM-ЭЛЕМЕНТЫ =====
    const grid = document.getElementById('clientsGrid');
    const refreshBtn = document.getElementById('refreshBtn');
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('searchInput');

    const modal = document.getElementById('modal');
    const modalClose = document.getElementById('modalClose');
    const editForm = document.getElementById('editForm');
    const editRowIndex = document.getElementById('editRowIndex');
    const editName = document.getElementById('editName');
    const editPhone = document.getElementById('editPhone');
    const editStatus = document.getElementById('editStatus');
    const editComment = document.getElementById('editComment');
    const editDate = document.getElementById('editDate');
    const callLink = document.getElementById('callLink');
    const editStatusMessage = document.getElementById('editStatusMessage');

    // ===== ЗАГРУЗКА ДАННЫХ =====
    async function loadClients() {
        grid.innerHTML = '<div class="loading">⏳ Загрузка клиентов...</div>';

        try {
            const response = await fetch(`${SCRIPT_URL}?action=get`);
            if (!response.ok) throw new Error('Ошибка загрузки');

            const data = await response.json();
            allClients = data;

            // Обновляем статистику
            updateStats(allClients);

            // Фильтруем и отображаем
            applyFilters();

        } catch (error) {
            console.error('Ошибка:', error);
            grid.innerHTML = `
                <div class="loading" style="color:#721c24;">
                    ❌ Ошибка загрузки. Проверьте URL скрипта и доступ к таблице.
                    <br><small>${error.message}</small>
                </div>
            `;
        }
    }

    // ===== СТАТИСТИКА =====
    function updateStats(clients) {
        const total = clients.length;
        const newCount = clients.filter(c => c.status === 'Новый').length;
        const workCount = clients.filter(c => c.status === 'В работе').length;
        const doneCount = clients.filter(c => c.status === 'Выполнен').length;

        document.getElementById('totalOrders').textContent = total;
        document.getElementById('newOrders').textContent = newCount;
        document.getElementById('inProgressOrders').textContent = workCount;
        document.getElementById('completedOrders').textContent = doneCount;
    }

    // ===== ФИЛЬТРАЦИЯ =====
    function applyFilters() {
        const status = statusFilter.value;
        const search = searchInput.value.toLowerCase().trim();

        filteredClients = allClients.filter(client => {
            // Фильтр по статусу
            if (status !== 'all' && client.status !== status) return false;

            // Поиск по имени или телефону
            if (search) {
                const nameMatch = client.name.toLowerCase().includes(search);
                const phoneMatch = client.phone.includes(search);
                if (!nameMatch && !phoneMatch) return false;
            }

            return true;
        });

        renderClients(filteredClients);
    }

    // ===== ОТРИСОВКА КАРТОЧЕК =====
    function renderClients(clients) {
        if (clients.length === 0) {
            grid.innerHTML = '<div class="loading">😕 Клиентов не найдено</div>';
            return;
        }

        grid.innerHTML = clients.map((client, index) => {
            const statusClass = getStatusClass(client.status);
            const commentHtml = client.comment ? `<div class="comment">💬 ${escapeHtml(client.comment)}</div>` : '';

            return `
                <div class="client-card" data-index="${client.rowIndex || index}">
                    <div class="name">${escapeHtml(client.name)}</div>
                    <a href="tel:${client.phone}" class="phone">📞 ${escapeHtml(client.phone)}</a>
                    <span class="status ${statusClass}">${escapeHtml(client.status)}</span>
                    ${commentHtml}
                    <span class="date">📅 ${escapeHtml(client.date)} ${escapeHtml(client.time)}</span>
                </div>
            `;
        }).join('');

        // Добавляем обработчики кликов по карточкам
        document.querySelectorAll('.client-card').forEach(card => {
            card.addEventListener('click', function() {
                const index = parseInt(this.dataset.index);
                openModal(index);
            });
        });
    }

    function getStatusClass(status) {
        const map = {
            'Новый': 'status-new',
            'В работе': 'status-work',
            'Выполнен': 'status-done',
            'Отменён': 'status-cancel'
        };
        return map[status] || 'status-new';
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ===== МОДАЛЬНОЕ ОКНО =====
    function openModal(index) {
        const client = allClients[index];
        if (!client) return;

        editRowIndex.value = index;
        editName.value = client.name || '';
        editPhone.value = client.phone || '';
        editStatus.value = client.status || 'Новый';
        editComment.value = client.comment || '';
        editDate.textContent = `${client.date || ''} ${client.time || ''}`;

        // Настраиваем ссылку для звонка
        const phone = client.phone.replace(/\s/g, '');
        callLink.href = `tel:${phone}`;

        // Скрываем предыдущие сообщения
        editStatusMessage.className = 'status-message';
        editStatusMessage.style.display = 'none';

        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }

    // ===== СОХРАНЕНИЕ ИЗМЕНЕНИЙ =====
    editForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const index = parseInt(editRowIndex.value);
        const name = editName.value.trim();
        const status = editStatus.value;
        const comment = editComment.value.trim();

        if (!name) {
            showStatusMessage('Пожалуйста, введите имя', 'error');
            return;
        }

        const btn = this.querySelector('.btn-save');
        btn.disabled = true;
        btn.textContent = '⏳ Сохранение...';

        try {
            const response = await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'update',
                    rowIndex: index,
                    name: name,
                    status: status,
                    comment: comment
                })
            });

            // При no-cors мы не можем прочитать ответ, но данные отправлены
            // Обновляем локальные данные
            allClients[index].name = name;
            allClients[index].status = status;
            allClients[index].comment = comment;

            showStatusMessage('✅ Изменения сохранены!', 'success');

            // Обновляем статистику и список
            updateStats(allClients);
            applyFilters();

            // Закрываем модалку через секунду
            setTimeout(() => {
                closeModal();
            }, 1000);

        } catch (error) {
            console.error('Ошибка сохранения:', error);
            showStatusMessage('❌ Ошибка сохранения. Попробуйте ещё раз.', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = '💾 Сохранить изменения';
        }
    });

    function showStatusMessage(text, type) {
        editStatusMessage.textContent = text;
        editStatusMessage.className = 'status-message ' + type;
        editStatusMessage.style.display = 'block';
    }

    // ===== СОБЫТИЯ =====
    // Закрытие модалки
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });

    // Обновление
    refreshBtn.addEventListener('click', loadClients);

    // Фильтры
    statusFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);

    // Клик по ссылке "Позвонить" — открывается в новой вкладке с tel:
    // (браузер сам переключит на приложение для звонков)

    // ===== ЗАПУСК =====
    loadClients();

})();