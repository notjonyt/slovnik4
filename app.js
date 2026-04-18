// ============================================================================
// SLOVNÍK AJ - Vyčištěná verze 1.3 FINAL
// ============================================================================

const AppState = {
    tables: [],
    currentTableId: null,
    czechHidden: false,
    englishHidden: false,
    speechRate: 0.8, // Pomalejší výchozí rychlost
    isOnline: navigator.onLine,
    translationTimers: {}
};

// ============================================================================
// INICIALIZACE
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    checkOnlineStatus();
});

async function initializeApp() {
    await loadDataFromStorage();
    
    if (AppState.tables.length === 0) {
        const defaultTable = {
            id: generateId(),
            name: 'Test',
            rows: [{ id: generateId(), czech: 'Ahoj', english: 'Hi' }]
        };
        AppState.tables.push(defaultTable);
        AppState.currentTableId = defaultTable.id;
        await saveDataToStorage();
    } else {
        AppState.currentTableId = AppState.tables[0].id;
    }
    
    renderCurrentTable();
    renderTablesList();
}

function loadDataFromStorage() {
    try {
        const data = localStorage.getItem('slovnikAJ');
        if (data) {
            const parsed = JSON.parse(data);
            AppState.tables = parsed.tables || [];
            AppState.speechRate = parsed.speechRate || 0.8;
        }
    } catch (e) {
        console.error('Chyba při načítání:', e);
    }
}

function saveDataToStorage() {
    try {
        const data = {
            tables: AppState.tables,
            speechRate: AppState.speechRate
        };
        localStorage.setItem('slovnikAJ', JSON.stringify(data));
    } catch (e) {
        console.error('Chyba při ukládání:', e);
    }
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getCurrentTable() {
    return AppState.tables.find(t => t.id === AppState.currentTableId);
}

// ============================================================================
// VYKRESLOVÁNÍ
// ============================================================================

function renderCurrentTable() {
    const table = getCurrentTable();
    if (!table) return;
    
    document.getElementById('currentTableName').textContent = table.name;
    const tbody = document.getElementById('vocabularyBody');
    tbody.innerHTML = '';
    
    table.rows.forEach(row => tbody.appendChild(createTableRow(row)));
}

function createTableRow(row) {
    const tr = document.createElement('tr');
    tr.dataset.rowId = row.id;
    
    // České pole
    const td1 = document.createElement('td');
    const input1 = document.createElement('input');
    input1.type = 'text';
    input1.className = 'cell-input' + (AppState.czechHidden ? ' hidden-text' : '');
    input1.value = row.czech || '';
    input1.placeholder = 'České slovo...';
    input1.addEventListener('input', (e) => handleCzechInput(row.id, e.target.value));
    input1.addEventListener('blur', () => saveDataToStorage());
    td1.appendChild(input1);
    
    // Anglické pole
    const td2 = document.createElement('td');
    const input2 = document.createElement('input');
    input2.type = 'text';
    input2.className = 'cell-input' + (AppState.englishHidden ? ' hidden-text' : '');
    input2.value = row.english || '';
    input2.placeholder = 'English word...';
    input2.addEventListener('input', (e) => handleEnglishInput(row.id, e.target.value));
    input2.addEventListener('blur', () => saveDataToStorage());
    td2.appendChild(input2);
    
    // Akce
    const td3 = document.createElement('td');
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'action-buttons';
    
    const speakerBtn = document.createElement('button');
    speakerBtn.className = 'action-btn';
    speakerBtn.innerHTML = '🔊';
    speakerBtn.title = 'Přečíst';
    speakerBtn.addEventListener('click', () => speakText(row.english));
    
    const micBtn = document.createElement('button');
    micBtn.className = 'action-btn';
    micBtn.innerHTML = '🎤';
    micBtn.title = 'Test výslovnosti';
    micBtn.addEventListener('click', (e) => testPronunciation(row.id, row.english, e.target));
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn';
    deleteBtn.innerHTML = '×';
    deleteBtn.title = 'Smazat';
    deleteBtn.style.color = '#dc3545';
    deleteBtn.addEventListener('click', () => deleteRow(row.id));
    
    actionsDiv.appendChild(speakerBtn);
    actionsDiv.appendChild(micBtn);
    actionsDiv.appendChild(deleteBtn);
    td3.appendChild(actionsDiv);
    
    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);
    
    return tr;
}

// ============================================================================
// PŘEKLAD S DEBOUNCING
// ============================================================================

function handleCzechInput(rowId, value) {
    const table = getCurrentTable();
    const row = table.rows.find(r => r.id === rowId);
    if (!row) return;
    
    row.czech = value;
    
    if (AppState.translationTimers[rowId + '_cs']) {
        clearTimeout(AppState.translationTimers[rowId + '_cs']);
    }
    
    if (value.trim() && (!row.english || row.english === 'Offline čekej' || row.english === '[čeká na překlad]')) {
        AppState.translationTimers[rowId + '_cs'] = setTimeout(async () => {
            const translation = await translateText(value, 'cs', 'en');
            if (translation) {
                row.english = translation;
                renderCurrentTable();
                saveDataToStorage();
            }
        }, 800);
    }
}

function handleEnglishInput(rowId, value) {
    const table = getCurrentTable();
    const row = table.rows.find(r => r.id === rowId);
    if (!row) return;
    
    row.english = value;
    
    if (AppState.translationTimers[rowId + '_en']) {
        clearTimeout(AppState.translationTimers[rowId + '_en']);
    }
    
    if (value.trim() && (!row.czech || row.czech === 'Offline čekej' || row.czech === '[čeká na překlad]')) {
        AppState.translationTimers[rowId + '_en'] = setTimeout(async () => {
            const translation = await translateText(value, 'en', 'cs');
            if (translation) {
                row.czech = translation;
                renderCurrentTable();
                saveDataToStorage();
            }
        }, 800);
    }
}

// ============================================================================
// PŘEKLAD - Google Translate priorita
// ============================================================================

async function translateText(text, sourceLang, targetLang) {
    if (!AppState.isOnline) return 'Offline čekej';
    
    // 1. PRIMÁRNÍ: Lingva (Google Translate proxy)
    try {
        const url = `https://lingva.ml/api/v1/${sourceLang}/${targetLang}/${encodeURIComponent(text)}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.translation && data.translation !== text) {
            return data.translation;
        }
    } catch (error) {
        console.log('Lingva nedostupná');
    }
    
    // 2. ZÁLOHA: MyMemory
    try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.responseStatus === 200 && data.responseData.translatedText && data.responseData.translatedText !== text) {
            return data.responseData.translatedText;
        }
    } catch (error) {
        console.log('MyMemory selhalo');
    }
    
    // 3. LOKÁLNÍ SLOVNÍK
    return getLocalTranslation(text, sourceLang, targetLang) || '[čeká na překlad]';
}

function getLocalTranslation(text, from, to) {
    const lower = text.toLowerCase().trim();
    
    const czToEn = {
        'já': 'I', 'ty': 'you', 'on': 'he', 'ona': 'she', 'ono': 'it',
        'my': 'we', 'vy': 'you', 'oni': 'they', 'ony': 'they',
        'ahoj': 'hello', 'nazdar': 'hi', 'čau': 'bye',
        'dobrý den': 'good day', 'dobré ráno': 'good morning',
        'dobrý večer': 'good evening', 'dobrou noc': 'good night',
        'na shledanou': 'goodbye',
        'děkuji': 'thank you', 'díky': 'thanks', 'prosím': 'please',
        'promiňte': 'excuse me', 'ano': 'yes', 'ne': 'no',
        'nevím': "I don't know", 'možná': 'maybe',
        'nula': 'zero', 'jeden': 'one', 'dva': 'two', 'tři': 'three',
        'čtyři': 'four', 'pět': 'five', 'šest': 'six', 'sedm': 'seven',
        'osm': 'eight', 'devět': 'nine', 'deset': 'ten',
        'červený': 'red', 'modrý': 'blue', 'zelený': 'green',
        'žlutý': 'yellow', 'černý': 'black', 'bílý': 'white',
        'být': 'be', 'mít': 'have', 'dělat': 'do', 'jít': 'go',
        'vidět': 'see', 'říkat': 'say', 'chtít': 'want'
    };
    
    if (from === 'cs' && to === 'en') {
        return czToEn[lower] || null;
    }
    
    if (from === 'en' && to === 'cs') {
        for (let [key, value] of Object.entries(czToEn)) {
            if (value.toLowerCase() === lower) return key;
        }
    }
    
    return null;
}

// ============================================================================
// VÝSLOVNOST
// ============================================================================

function speakText(text) {
    if (!text) return;
    
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = AppState.speechRate;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    window.speechSynthesis.speak(utterance);
}

// ============================================================================
// TEST VÝSLOVNOSTI
// ============================================================================

async function testPronunciation(rowId, expectedText, button) {
    if (!AppState.isOnline) {
        alert('Test výslovnosti není dostupný offline');
        return;
    }
    
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Váš prohlížeč nepodporuje rozpoznávání řeči');
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    
    button.classList.add('recording');
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase().trim();
        const expected = expectedText.toLowerCase().trim();
        const accuracy = calculateAccuracy(transcript, expected);
        
        button.classList.remove('recording');
        showAccuracyScore(button, accuracy);
    };
    
    recognition.onerror = () => {
        button.classList.remove('recording');
        alert('Chyba při rozpoznávání řeči');
    };
    
    recognition.onend = () => {
        button.classList.remove('recording');
    };
    
    recognition.start();
}

function calculateAccuracy(spoken, expected) {
    const spokenWords = spoken.split(/\s+/);
    const expectedWords = expected.split(/\s+/);
    
    let matches = 0;
    expectedWords.forEach(word => {
        if (spokenWords.includes(word)) matches++;
    });
    
    const wordAccuracy = (matches / expectedWords.length) * 100;
    const distance = levenshteinDistance(spoken, expected);
    const maxLen = Math.max(spoken.length, expected.length);
    const textAccuracy = maxLen > 0 ? (1 - distance / maxLen) * 100 : 100;
    
    return Math.round((wordAccuracy + textAccuracy) / 2);
}

function levenshteinDistance(str1, str2) {
    const matrix = Array(str1.length + 1).fill(null).map(() => Array(str2.length + 1).fill(0));
    
    for (let i = 0; i <= str1.length; i++) matrix[i][0] = i;
    for (let j = 0; j <= str2.length; j++) matrix[0][j] = j;
    
    for (let i = 1; i <= str1.length; i++) {
        for (let j = 1; j <= str2.length; j++) {
            if (str1[i - 1] === str2[j - 1]) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
            }
        }
    }
    
    return matrix[str1.length][str2.length];
}

function showAccuracyScore(button, accuracy) {
    const score = document.createElement('div');
    score.className = 'accuracy-score';
    score.textContent = accuracy + '%';
    score.style.position = 'fixed';
    
    const rect = button.getBoundingClientRect();
    score.style.left = rect.left + 'px';
    score.style.top = (rect.top - 30) + 'px';
    
    document.body.appendChild(score);
    setTimeout(() => score.remove(), 3000);
}

// ============================================================================
// ŘÁDKY
// ============================================================================

function deleteRow(rowId) {
    const table = getCurrentTable();
    table.rows = table.rows.filter(r => r.id !== rowId);
    saveDataToStorage();
    renderCurrentTable();
}

function addNewRow() {
    const table = getCurrentTable();
    const newRow = { id: generateId(), czech: '', english: '' };
    table.rows.push(newRow);
    saveDataToStorage();
    renderCurrentTable();
    
    setTimeout(() => {
        const lastRow = document.querySelector(`tr[data-row-id="${newRow.id}"]`);
        if (lastRow) lastRow.querySelector('input').focus();
    }, 100);
}

function toggleCzechVisibility() {
    AppState.czechHidden = !AppState.czechHidden;
    renderCurrentTable();
}

function toggleEnglishVisibility() {
    AppState.englishHidden = !AppState.englishHidden;
    renderCurrentTable();
}

// ============================================================================
// TABULKY
// ============================================================================

function renderTablesList() {
    const list = document.getElementById('tableList');
    list.innerHTML = '';
    
    AppState.tables.forEach(table => {
        const li = document.createElement('li');
        li.className = 'table-item' + (table.id === AppState.currentTableId ? ' active' : '');
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = table.name;
        nameSpan.addEventListener('click', () => selectTable(table.id));
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-table-btn';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTable(table.id);
        });
        
        li.appendChild(nameSpan);
        li.appendChild(deleteBtn);
        list.appendChild(li);
    });
}

function selectTable(tableId) {
    AppState.currentTableId = tableId;
    AppState.czechHidden = false;
    AppState.englishHidden = false;
    renderCurrentTable();
    renderTablesList();
    closeModal('tablesModal');
}

function addNewTable() {
    const input = document.getElementById('newTableInput');
    const name = input.value.trim();
    
    if (!name) {
        alert('Zadejte název tabulky');
        return;
    }
    
    const newTable = { id: generateId(), name: name, rows: [] };
    AppState.tables.push(newTable);
    AppState.currentTableId = newTable.id;
    saveDataToStorage();
    
    input.value = '';
    renderCurrentTable();
    renderTablesList();
}

async function deleteTable(tableId) {
    const table = AppState.tables.find(t => t.id === tableId);
    if (!table) return;
    
    const confirmed = await showConfirmDialog(`Opravdu smazat "${table.name}"?`);
    if (!confirmed) return;
    
    AppState.tables = AppState.tables.filter(t => t.id !== tableId);
    
    if (AppState.currentTableId === tableId) {
        AppState.currentTableId = AppState.tables.length > 0 ? AppState.tables[0].id : null;
    }
    
    if (AppState.tables.length === 0) {
        const defaultTable = { id: generateId(), name: 'Nová tabulka', rows: [] };
        AppState.tables.push(defaultTable);
        AppState.currentTableId = defaultTable.id;
    }
    
    saveDataToStorage();
    renderCurrentTable();
    renderTablesList();
}

// ============================================================================
// IMPORT/EXPORT
// ============================================================================

function exportData() {
    const blob = new Blob([JSON.stringify(AppState.tables, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'slovnik-aj-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importData() {
    const fileInput = document.getElementById('fileInput');
    fileInput.click();
    
    fileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const importedTables = JSON.parse(await file.text());
            
            if (!Array.isArray(importedTables)) {
                alert('Neplatný formát souboru');
                return;
            }
            
            const confirmed = await showConfirmDialog('Importovat data?');
            if (!confirmed) return;
            
            importedTables.forEach(importedTable => {
                const existing = AppState.tables.find(t => t.name === importedTable.name);
                if (existing) {
                    importedTable.rows.forEach(row => {
                        const existingRow = existing.rows.find(r => r.czech === row.czech || r.english === row.english);
                        if (!existingRow) {
                            existing.rows.push({ ...row, id: generateId() });
                        }
                    });
                } else {
                    AppState.tables.push({ ...importedTable, id: generateId() });
                }
            });
            
            saveDataToStorage();
            renderCurrentTable();
            renderTablesList();
            alert('Data importována');
            
        } catch (error) {
            alert('Chyba při importu');
        }
        
        fileInput.value = '';
    };
}

// ============================================================================
// MODALY
// ============================================================================

function showModal(modalId) {
    document.getElementById(modalId).classList.add('show');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

function showConfirmDialog(message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirmModal');
        const messageEl = document.getElementById('confirmMessage');
        const okBtn = document.getElementById('confirmOk');
        const cancelBtn = document.getElementById('confirmCancel');
        
        messageEl.textContent = message;
        modal.classList.add('show');
        
        const handleOk = () => {
            modal.classList.remove('show');
            okBtn.removeEventListener('click', handleOk);
            cancelBtn.removeEventListener('click', handleCancel);
            resolve(true);
        };
        
        const handleCancel = () => {
            modal.classList.remove('show');
            okBtn.removeEventListener('click', handleOk);
            cancelBtn.removeEventListener('click', handleCancel);
            resolve(false);
        };
        
        okBtn.addEventListener('click', handleOk);
        cancelBtn.addEventListener('click', handleCancel);
    });
}

// ============================================================================
// ONLINE/OFFLINE
// ============================================================================

function checkOnlineStatus() {
    updateOnlineStatus();
    window.addEventListener('online', () => {
        AppState.isOnline = true;
        updateOnlineStatus();
    });
    window.addEventListener('offline', () => {
        AppState.isOnline = false;
        updateOnlineStatus();
    });
}

function updateOnlineStatus() {
    const statusEl = document.getElementById('statusText');
    statusEl.textContent = AppState.isOnline ? 'Zařízení ON line' : 'Zařízení OFF line';
    statusEl.className = AppState.isOnline ? 'status-online' : 'status-offline';
}

// ============================================================================
// RYCHLOST ČTENÍ
// ============================================================================

function showSpeedControl(e) {
    const existing = document.querySelector('.speed-control');
    if (existing) {
        existing.remove();
        return;
    }
    
    const control = document.createElement('div');
    control.className = 'speed-control';
    control.innerHTML = `
        <div class="speed-label">Rychlost čtení (%)</div>
        <input type="number" class="speed-input" min="50" max="150" step="10" value="${Math.round(AppState.speechRate * 100)}">
    `;
    
    const input = control.querySelector('input');
    input.addEventListener('change', () => {
        const value = parseInt(input.value);
        if (value >= 50 && value <= 150) {
            AppState.speechRate = value / 100;
            saveDataToStorage();
        }
    });
    
    const rect = e.target.getBoundingClientRect();
    control.style.position = 'fixed';
    control.style.left = rect.left + 'px';
    control.style.top = (rect.bottom + 5) + 'px';
    
    document.body.appendChild(control);
    
    setTimeout(() => {
        document.addEventListener('click', function closeControl(e) {
            if (!control.contains(e.target)) {
                control.remove();
                document.removeEventListener('click', closeControl);
            }
        });
    }, 100);
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

function setupEventListeners() {
    document.getElementById('helpBtn').addEventListener('click', () => showModal('helpModal'));
    document.getElementById('tablesBtn').addEventListener('click', () => {
        renderTablesList();
        showModal('tablesModal');
    });
    document.getElementById('minimizeBtn').addEventListener('click', () => window.blur());
    document.getElementById('closeBtn').addEventListener('click', async () => {
        if (await showConfirmDialog('Zavřít aplikaci?')) window.close();
    });
    
    document.getElementById('closeHelpModal').addEventListener('click', () => closeModal('helpModal'));
    document.getElementById('closeTablesModal').addEventListener('click', () => closeModal('tablesModal'));
    
    document.getElementById('helpModal').addEventListener('click', (e) => {
        if (e.target.id === 'helpModal') closeModal('helpModal');
    });
    document.getElementById('tablesModal').addEventListener('click', (e) => {
        if (e.target.id === 'tablesModal') closeModal('tablesModal');
    });
    
    document.getElementById('addRowBtn').addEventListener('click', addNewRow);
    document.getElementById('czechHeader').addEventListener('click', toggleCzechVisibility);
    document.getElementById('englishHeader').addEventListener('click', toggleEnglishVisibility);
    document.getElementById('speedBtn').addEventListener('click', showSpeedControl);
    document.getElementById('addTableBtn').addEventListener('click', addNewTable);
    document.getElementById('newTableInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addNewTable();
    });
    
    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('importBtn').addEventListener('click', importData);
}
