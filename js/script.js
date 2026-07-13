(function() {
    // ===== КОНФИГУРАЦИЯ =====
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzQOUK1QbbgXidvGNN_sNySN3POSS8UFyn1AY0bvqjc6pCxytnbazKd754k1TmNzMNdoQ/exec';

    let allClients = [];
    let filteredClients = [];

    // ===== DOM-ЭЛЕМЕНТЫ =====
    const tbody = document.getElementById('clientsBody');
    const refreshBtn = document.getElementById('refreshBtn');
    const statusFilter = document.getElementById('statusFilter');
    const sortFilter = document.getElementById('sortFilter');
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
    const editStatusDate = document.getElementById('editStatusDate');
    const callLink = document.getElementById('callLink');
    const editStatusMessage = document.getElementById('editStatusMessage');

    // ===== ЗАГРУЗКА ДАННЫХ =====
    async function loadClients() {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">⏳ Загрузка клиентов...</td></tr>';

        try {
            const response = await fetch(`${SCRIPT_URL}?action=get`);

            if (!response.ok) {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error('Получены некорректные данные');
            }

            allClients = data;

            // Приводим данные к правильному типу
            allClients.forEach(c => {
                c.phone = String(c.phone || '');
                c.name = String(c.name || '');
                c.status = c.status || 'Новый';
                c.comment = String(c.comment || '');
                c.date = String(c.date || '');
                c.time = String(c.time || '');
                c.statusDate = c.statusDate || (c.date + ' ' + c.time);
                c.rowIndex = parseInt(c.rowIndex) || 0;
            });

            updateStats(allClients);
            applyFiltersAndSort();

        } catch (error) {
            console.error('Ошибка загрузки:', error);
            tbody.innerHTML = `
                <tr><td colspan="7" class="loading" style="color:#721c24; background:#f8d7da; padding:30px; border-radius:20px;">
                    <strong>❌ Ошибка загрузки данных</strong>
                    <br><br>
                    <span style="font-size:0.85rem; color:#555;">
                        Проверьте настройки Google Apps Script:<br>
                        1. Скрипт опубликован как «Все, даже анонимные»<br>
                        2. Таблица доступна для скрипта<br>
                        3. Откройте в браузере: <a href="${SCRIPT_URL}?action=get" target="_blank" style="color:#2b4e2b;">${SCRIPT_URL}?action=get</a>
                    </span>
                    <br><br>
                    <button onclick="location.reload()" style="padding:8px 20px; background:#2b4e2b; color:white; border:none; border-radius:40px; cursor:pointer;">
                        ⟳ Обновить
                    </button>
                </td></tr>
            `;
        }
    }

    // ===== СТАТИСТИКА =====
    function updateStats(clients) {
        const total = clients.length;
        const newCount = clients.filter(c => c.status === 'Новый').length;
        const workCount = clients.filter(c => c.status === 'В работе' || c.status === 'Заказ принят').length;
        const doneCount = clients.filter(c => c.status === 'Выполнен').length;

        document.getElementById('totalOrders').textContent = total;
        document.getElementById('newOrders').textContent = newCount;
        document.getElementById('workOrders').textContent = workCount;
        document.getElementById('doneOrders').textContent = doneCount;
    }

    // ===== ФИЛЬТРАЦИЯ + СОРТИРОВКА (ИСПРАВЛЕНО) =====
    function applyFiltersAndSort() {
        const status = statusFilter.value;
        const search = searchInput.value.toLowerCase().trim();
        const sort = sortFilter.value;

        // === Фильтрация ===
        filteredClients = allClients.filter(client => {
            if (status !== 'all' && client.status !== status) return false;
            if (search) {
                const nameMatch = client.name.toLowerCase().includes(search);
                const phoneMatch = client.phone.includes(search);
                if (!nameMatch && !phoneMatch) return false;
            }
            return true;
        });

        // === СОРТИРОВКА ПО ДАТЕ И ВРЕМЕНИ ===
        function parseDateTime(dateStr, timeStr) {
            if (!dateStr) return 0;
            
            const dateParts = dateStr.split('.');
            if (dateParts.length !== 3) return 0;
            
            const day = parseInt(dateParts[0]);
            const month = parseInt(dateParts[1]) - 1;
            const year = parseInt(dateParts[2]);
            
            let hours = 0, minutes = 0, seconds = 0;
            if (timeStr) {
                const timeParts = timeStr.split(':');
                hours = parseInt(timeParts[0]) || 0;
                minutes = parseInt(timeParts[1]) || 0;
                seconds = parseInt(timeParts[2]) || 0;
            }
            
            return new Date(year, month, day, hours, minutes, seconds).getTime();
        }

        if (sort === 'newest') {
            filteredClients.sort((a, b) => {
                const timeA = parseDateTime(a.date, a.time);
                const timeB = parseDateTime(b.date, b.time);
                return timeB - timeA;
            });
        } else {
            filteredClients.sort((a, b) => {
                const timeA = parseDateTime(a.date, a.time);
                const timeB = parseDateTime(b.date, b.time);
                return timeA - timeB;
            });
        }

        renderTable(filteredClients);
    }

    // ===== ОТРИСОВКА ТАБЛИЦЫ =====
    function renderTable(clients) {
        if (clients.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="loading">😕 Клиентов не найдено</td></tr>';
            return;
        }

        tbody.innerHTML = clients.map((client, index) => {
            const statusClass = getStatusClass(client.status);
            const commentShort = client.comment ? client.comment.substring(0, 50) + (client.comment.length > 50 ? '…' : '') : '';

            return `
                <tr data-rowindex="${client.rowIndex}">
                    <td>${index + 1}</td>
                    <td>${client.date || ''} ${client.time || ''}</td>
                    <td><strong>${escapeHtml(client.name)}</strong></td>
                    <td><a href="tel:${client.phone}" style="color:#1a4a7a; text-decoration:none;">${escapeHtml(client.phone)}</a></td>
                    <td><span class="status-badge ${statusClass}">${escapeHtml(client.status)}</span></td>
                    <td class="comment-cell" title="${escapeHtml(client.comment || '')}">${escapeHtml(commentShort)}</td>
                    <td><button class="btn-edit-row" data-rowindex="${client.rowIndex}">✏️</button></td>
                </tr>
            `;
        }).join('');

        document.querySelectorAll('.btn-edit-row').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const rowIndex = parseInt(this.dataset.rowindex);
                openModal(rowIndex);
            });
        });

        document.querySelectorAll('#clientsBody tr').forEach(row => {
            row.addEventListener('click', function() {
                const rowIndex = parseInt(this.dataset.rowindex);
                if (rowIndex) openModal(rowIndex);
            });
        });
    }

    function getStatusClass(status) {
        const map = {
            'Новый': 'status-new',
            'В работе': 'status-work',
            'Заказ принят': 'status-accepted',
            'Заказ отменен': 'status-canceled',
            'Отказ клиента': 'status-refused',
            'Выполнен': 'status-done'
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
    function openModal(rowIndex) {
        const client = allClients.find(c => c.rowIndex === rowIndex);
        if (!client) {
            alert('Ошибка: клиент не найден');
            return;
        }

        editRowIndex.value = client.rowIndex;
        editName.value = client.name || '';
        editPhone.value = String(client.phone || '');
        editStatus.value = client.status || 'Новый';
        editComment.value = client.comment || '';
        editDate.textContent = `${client.date || ''} ${client.time || ''}`;
        editStatusDate.textContent = client.statusDate || editDate.textContent;

        const phone = String(client.phone || '').replace(/\s/g, '');
        callLink.href = `tel:${phone}`;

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

        const rowIndex = parseInt(editRowIndex.value);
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

        const now = new Date();
        const statusDate = formatDate(now);

        try {
            await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'update',
                    rowIndex: rowIndex,
                    name: name,
                    status: status,
                    comment: comment,
                    statusDate: statusDate
                })
            });

            const client = allClients.find(c => c.rowIndex === rowIndex);
            if (client) {
                client.name = name;
                client.status = status;
                client.comment = comment;
                client.statusDate = statusDate;
            }

            showStatusMessage('✅ Изменения сохранены!', 'success');

            updateStats(allClients);
            applyFiltersAndSort();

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

    function formatDate(date) {
        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();
        const hh = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');
        const ss = String(date.getSeconds()).padStart(2, '0');
        return `${dd}.${mm}.${yyyy} ${hh}:${min}:${ss}`;
    }

    function showStatusMessage(text, type) {
        editStatusMessage.textContent = text;
        editStatusMessage.className = 'status-message ' + type;
        editStatusMessage.style.display = 'block';
    }

    // ===== СОБЫТИЯ =====
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });

    refreshBtn.addEventListener('click', loadClients);
    statusFilter.addEventListener('change', applyFiltersAndSort);
    sortFilter.addEventListener('change', applyFiltersAndSort);
    searchInput.addEventListener('input', applyFiltersAndSort);

    // ===== ЗАПУСК =====
    loadClients();

})();