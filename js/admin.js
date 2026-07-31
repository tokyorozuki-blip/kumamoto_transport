/**
 * 翌日搬送調整 管理者用コントロールパネル - Admin Logic (Realtime Cloud Synced)
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'kumamoto_transport_hospitals_v2';
  const THEME_KEY = 'kumamoto_transport_theme';
  const VIEW_KEY = 'kumamoto_transport_admin_view_mode';
  const AUTH_STORAGE_KEY = 'kumamoto_transport_admin_authed_v1';
  const ADMIN_PASSWORD = 'dmat';

  // State
  let hospitals = [];
  let currentSearchQuery = '';
  let selectedArea = 'all';
  let selectedStatus = 'all';
  let currentSortBy = 'default';
  let currentViewMode = 'grid';
  let activeEditingHospitalId = null;

  // DOM Elements
  const liveClockEl = document.getElementById('currentTime');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');

  const adminStatTotalCapacityEl = document.getElementById('adminStatTotalCapacity');
  const adminStatTotalAdjustedEl = document.getElementById('adminStatTotalAdjusted');
  const adminStatTotalRemainingEl = document.getElementById('adminStatTotalRemaining');

  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const areaFilter = document.getElementById('areaFilter');
  const statusFilter = document.getElementById('statusFilter');
  const sortBySelect = document.getElementById('sortBy');
  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewTableBtn = document.getElementById('viewTableBtn');
  const activeFilterChips = document.getElementById('activeFilterChips');
  const resultCountEl = document.getElementById('resultCount');

  const hospitalGrid = document.getElementById('hospitalGrid');
  const hospitalTableContainer = document.getElementById('hospitalTableContainer');
  const hospitalTableBody = document.getElementById('hospitalTableBody');
  const emptyState = document.getElementById('emptyState');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  const adminAdjustModal = document.getElementById('adminAdjustModal');
  const adminModalHospitalName = document.getElementById('adminModalHospitalName');
  const adminModalHospitalArea = document.getElementById('adminModalHospitalArea');
  const adminModalCapLimit = document.getElementById('adminModalCapLimit');
  const adminModalCapLimitText = document.getElementById('adminModalCapLimitText');
  const adminModalNoteText = document.getElementById('adminModalNoteText');
  const formAdjustedInput = document.getElementById('formAdjustedInput');
  const adminModalRemainingPreview = document.getElementById('adminModalRemainingPreview');
  const closeAdminModalBtn = document.getElementById('closeAdminModalBtn');
  const cancelAdminModalBtn = document.getElementById('cancelAdminModalBtn');
  const adminAdjustForm = document.getElementById('adminAdjustForm');

  const authModal = document.getElementById('authModal');
  const authForm = document.getElementById('authForm');
  const authPasswordInput = document.getElementById('authPasswordInput');
  const authErrorMessage = document.getElementById('authErrorMessage');

  const toastContainer = document.getElementById('toastContainer');

  // Initialize
  function init() {
    loadTheme();
    loadViewMode();
    setupClock();
    attachEventListeners();
    setupCloudSyncListener();
    checkAuthentication();
  }

  // Setup Real-time Cloud Sync Listener
  function setupCloudSyncListener() {
    if (window.CloudSync) {
      window.CloudSync.onUpdate((newHospitalsData) => {
        hospitals = initialHospitalsData.map(initItem => {
          const match = newHospitalsData.find(p => p.id === initItem.id);
          return match ? { ...initItem, ...match } : initItem;
        });

        // 管理画面の表示をノーリロード自動更新
        const isAuthed = sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
        if (isAuthed) {
          renderApp();
          showToast('クラウドDBの受入状況が自動反映されました', 'info');
        }
      });
    }
  }

  function saveHospitalData() {
    if (window.CloudSync) {
      window.CloudSync.publish(hospitals);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hospitals));
    }
  }

  // Auth Check
  function checkAuthentication() {
    const isAuthed = sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
    if (isAuthed) {
      authModal.classList.add('hidden');
      loadHospitalData();
      populateAreaFilterOptions();
      renderApp();
    } else {
      authModal.classList.remove('hidden');
      authPasswordInput.value = '';
      authErrorMessage.classList.add('hidden');
      setTimeout(() => authPasswordInput.focus(), 100);
    }
  }

  function handleAuthSubmit(e) {
    if (e) e.preventDefault();
    const inputPass = authPasswordInput.value.trim().toLowerCase();

    if (inputPass === ADMIN_PASSWORD) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
      authModal.classList.add('hidden');
      authErrorMessage.classList.add('hidden');
      loadHospitalData();
      populateAreaFilterOptions();
      renderApp();
      showToast('管理者認証に成功しました', 'success');
    } else {
      authErrorMessage.classList.remove('hidden');
      authPasswordInput.value = '';
      authPasswordInput.focus();
      showToast('パスワードが正しくありません', 'danger');
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    showToast('管理者セッションを終了しました', 'warning');
    checkAuthentication();
  }

  // Setup Clock
  function setupClock() {
    function updateClock() {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      if (liveClockEl) {
        liveClockEl.textContent = `${hours}:${minutes}:${seconds}`;
      }
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  function loadHospitalData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        hospitals = initialHospitalsData.map(initItem => {
          const match = parsed.find(p => p.id === initItem.id);
          return match ? { ...initItem, ...match } : initItem;
        });
      } catch (e) {
        console.error('Failed to parse saved hospital data:', e);
        hospitals = [...initialHospitalsData];
      }
    } else {
      hospitals = [...initialHospitalsData];
    }
  }

  function loadTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'theme-dark';
    document.body.className = savedTheme;
    updateThemeIcon(savedTheme);
  }

  function toggleTheme() {
    const newTheme = document.body.classList.contains('theme-dark') ? 'theme-light' : 'theme-dark';
    document.body.className = newTheme;
    localStorage.setItem(THEME_KEY, newTheme);
    updateThemeIcon(newTheme);
  }

  function updateThemeIcon(theme) {
    if (themeIcon) {
      themeIcon.className = theme === 'theme-dark' ? 'ri-sun-line' : 'ri-moon-line';
    }
  }

  function loadViewMode() {
    currentViewMode = localStorage.getItem(VIEW_KEY) || 'grid';
    switchViewMode(currentViewMode);
  }

  function switchViewMode(mode) {
    currentViewMode = mode;
    localStorage.setItem(VIEW_KEY, mode);
    if (mode === 'grid') {
      viewGridBtn.classList.add('active');
      viewTableBtn.classList.remove('active');
      hospitalGrid.classList.remove('hidden');
      hospitalTableContainer.classList.add('hidden');
    } else {
      viewTableBtn.classList.add('active');
      viewGridBtn.classList.remove('active');
      hospitalTableContainer.classList.remove('hidden');
      hospitalGrid.classList.add('hidden');
    }
  }

  function populateAreaFilterOptions() {
    const areas = Array.from(new Set(initialHospitalsData.map(h => h.area)));
    areas.sort((a, b) => {
      if (a === '熊本市') return -1;
      if (b === '熊本市') return 1;
      return a.localeCompare(b, 'ja');
    });

    areaFilter.innerHTML = '<option value="all">すべての地域 (全33施設)</option>';
    areas.forEach(area => {
      const count = initialHospitalsData.filter(h => h.area === area).length;
      const option = document.createElement('option');
      option.value = area;
      option.textContent = `${area} (${count}施設)`;
      areaFilter.appendChild(option);
    });
  }

  function getFilteredHospitals() {
    return hospitals.filter(item => {
      if (selectedArea !== 'all' && item.area !== selectedArea) return false;

      const maxCap = item.isAvailable ? (item.availableCount || 0) : 0;
      const adjusted = item.adjustedCount || 0;
      const remaining = Math.max(0, maxCap - adjusted);

      if (selectedStatus !== 'all') {
        if (selectedStatus === 'has_space' && remaining === 0) return false;
        if (selectedStatus === 'full_adjusted' && (remaining > 0 || maxCap === 0)) return false;
        if (selectedStatus === 'impossible' && item.isAvailable && maxCap > 0) return false;
      }

      if (currentSearchQuery.trim() !== '') {
        const query = currentSearchQuery.toLowerCase().trim();
        const nameMatch = item.name.toLowerCase().includes(query);
        const phoneMatch = item.phone.includes(query);
        const areaMatch = item.area.toLowerCase().includes(query);
        const noteMatch = (item.note || '').toLowerCase().includes(query);
        const updaterMatch = (item.updaterName || '').toLowerCase().includes(query);
        if (!nameMatch && !phoneMatch && !areaMatch && !noteMatch && !updaterMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      const capA = a.isAvailable ? (a.availableCount || 0) : 0;
      const capB = b.isAvailable ? (b.availableCount || 0) : 0;
      const adjA = a.adjustedCount || 0;
      const adjB = b.adjustedCount || 0;
      const remA = Math.max(0, capA - adjA);
      const remB = Math.max(0, capB - adjB);

      if (currentSortBy === 'remaining-desc') return remB - remA;
      if (currentSortBy === 'adjusted-desc') return adjB - adjA;
      if (currentSortBy === 'capacity-desc') return capB - capA;
      if (currentSortBy === 'name-asc') return a.name.localeCompare(b.name, 'ja');
      return a.id - b.id;
    });
  }

  function renderApp() {
    renderStats();
    renderFilterChips();

    const filtered = getFilteredHospitals();
    resultCountEl.textContent = filtered.length;

    if (filtered.length === 0) {
      hospitalGrid.classList.add('hidden');
      hospitalTableContainer.classList.add('hidden');
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
      if (currentViewMode === 'grid') {
        hospitalGrid.classList.remove('hidden');
        renderGridCards(filtered);
      } else {
        hospitalTableContainer.classList.remove('hidden');
        renderTableRows(filtered);
      }
    }
  }

  function renderStats() {
    const totalCap = hospitals.reduce((sum, h) => sum + (h.isAvailable ? (h.availableCount || 0) : 0), 0);
    const totalAdj = hospitals.reduce((sum, h) => sum + (h.adjustedCount || 0), 0);
    const totalRem = Math.max(0, totalCap - totalAdj);

    adminStatTotalCapacityEl.textContent = totalCap;
    adminStatTotalAdjustedEl.textContent = totalAdj;
    adminStatTotalRemainingEl.textContent = totalRem;
  }

  function renderFilterChips() {
    activeFilterChips.innerHTML = '';

    if (selectedArea !== 'all') {
      createChip(`地域: ${selectedArea}`, () => {
        selectedArea = 'all';
        areaFilter.value = 'all';
        renderApp();
      });
    }

    if (selectedStatus !== 'all') {
      const statusLabels = {
        has_space: '残り枠あり',
        full_adjusted: '調整完了 (残0)',
        impossible: '受入不可施設'
      };
      createChip(`残枠状況: ${statusLabels[selectedStatus]}`, () => {
        selectedStatus = 'all';
        statusFilter.value = 'all';
        renderApp();
      });
    }

    if (currentSearchQuery.trim() !== '') {
      createChip(`検索: "${currentSearchQuery}"`, () => {
        currentSearchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        renderApp();
      });
    }
  }

  function createChip(text, onRemove) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = `<span>${text}</span> <i class="ri-close-circle-fill"></i>`;
    chip.querySelector('i').addEventListener('click', onRemove);
    activeFilterChips.appendChild(chip);
  }

  function renderGridCards(items) {
    hospitalGrid.innerHTML = '';
    items.forEach(h => {
      const card = document.createElement('article');
      const maxCap = h.isAvailable ? (h.availableCount || 0) : 0;
      const adjusted = Math.min(maxCap, h.adjustedCount || 0);
      const remaining = Math.max(0, maxCap - adjusted);
      const formattedTime = formatLastUpdated(h.lastUpdated);

      card.className = `hospital-card admin-card ${maxCap === 0 ? 'card-status-impossible' : (remaining > 0 ? 'card-status-possible' : '')}`;
      card.dataset.id = h.id;

      card.innerHTML = `
        <div class="card-header">
          <div class="card-title-group">
            <span class="hospital-id-tag">No.${String(h.id).padStart(2, '0')}</span>
            <h3 class="hospital-name">${escapeHTML(h.name)}</h3>
          </div>
          <span class="area-badge"><i class="ri-map-pin-2-line"></i> ${escapeHTML(h.area)}</span>
        </div>
        
        <div class="card-body">
          <div class="card-phone-line">
            <i class="ri-phone-line"></i>
            <a href="tel:${h.phone}">${h.phone}</a>
          </div>

          <div class="admin-progress-block">
            <div class="progress-labels">
              <span>受入上限: <strong>${maxCap}</strong>名</span>
              <span>調整済み: <strong>${adjusted}</strong>名</span>
              <span class="remaining-badge ${remaining > 0 ? 'space-available' : 'space-full'}">
                残: <strong>${remaining}</strong>名
              </span>
            </div>
          </div>

          <div class="admin-quick-adjust-bar">
            <label>搬送調整数入力:</label>
            <div class="adjust-stepper-group">
              <button class="btn-stepper btn-adj-minus" data-id="${h.id}" ${adjusted <= 0 ? 'disabled' : ''}>-</button>
              <input type="number" class="admin-adj-input" data-id="${h.id}" data-max="${maxCap}" value="${adjusted}" min="0" max="${maxCap}">
              <button class="btn-stepper btn-adj-plus" data-id="${h.id}" ${adjusted >= maxCap ? 'disabled' : ''}>+</button>
            </div>
          </div>

          <div class="card-note-box">
            <span class="note-label">備考・注意事項:</span>
            <span class="note-text ${(!h.note || h.note === 'なし') ? 'empty' : ''}">${escapeHTML(h.note || 'なし')}</span>
          </div>
        </div>

        <div class="card-footer">
          <div class="updater-info-tag">
            <span>入力者: <strong class="updater-name">${escapeHTML(h.updaterName || '未登録')}</strong></span>
            <span>更新日時: <strong>${formattedTime}</strong></span>
          </div>
          <button class="btn btn-secondary btn-open-admin-modal" data-id="${h.id}">
            <i class="ri-equalizer-line"></i> 調整入力
          </button>
        </div>
      `;

      hospitalGrid.appendChild(card);
    });
  }

  function renderTableRows(items) {
    hospitalTableBody.innerHTML = '';
    items.forEach(h => {
      const tr = document.createElement('tr');
      tr.dataset.id = h.id;
      const maxCap = h.isAvailable ? (h.availableCount || 0) : 0;
      const adjusted = Math.min(maxCap, h.adjustedCount || 0);
      const remaining = Math.max(0, maxCap - adjusted);
      const formattedTime = formatLastUpdated(h.lastUpdated);

      tr.innerHTML = `
        <td><strong>No.${h.id}</strong></td>
        <td><strong>${escapeHTML(h.name)}</strong></td>
        <td><span class="area-badge"><i class="ri-map-pin-2-line"></i> ${escapeHTML(h.area)}</span></td>
        <td><a href="tel:${h.phone}" style="color:var(--color-accent); text-decoration:none;">${h.phone}</a></td>
        <td><strong style="font-size:1.05rem;">${maxCap}</strong> 名</td>
        <td>
          <div class="adjust-stepper-group">
            <button class="btn-stepper btn-adj-minus" data-id="${h.id}" ${adjusted <= 0 ? 'disabled' : ''}>-</button>
            <input type="number" class="admin-adj-input" data-id="${h.id}" data-max="${maxCap}" value="${adjusted}" min="0" max="${maxCap}" style="width:48px; height:32px; font-size:1rem;">
            <button class="btn-stepper btn-adj-plus" data-id="${h.id}" ${adjusted >= maxCap ? 'disabled' : ''}>+</button>
          </div>
        </td>
        <td>
          <span class="remaining-badge ${remaining > 0 ? 'space-available' : 'space-full'}" style="font-size:0.9rem; padding:0.2rem 0.6rem;">
            残 <strong>${remaining}</strong> 名
          </span>
        </td>
        <td><span class="note-text ${(!h.note || h.note === 'なし') ? 'empty' : ''}">${escapeHTML(h.note || 'なし')}</span></td>
        <td><small>${formattedTime}</small></td>
        <td>
          <button class="btn btn-secondary btn-open-admin-modal" data-id="${h.id}" style="padding:0.35rem 0.65rem; font-size:0.8rem;">
            <i class="ri-equalizer-line"></i> 調整
          </button>
        </td>
      `;

      hospitalTableBody.appendChild(tr);
    });
  }

  function formatLastUpdated(isoString) {
    if (!isoString) return '未更新';
    const date = new Date(isoString);
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${m}/${d} ${h}:${min}`;
  }

  function setAdjustedCount(id, newAdjValue) {
    const target = hospitals.find(h => h.id === id);
    if (!target) return;

    const maxCap = target.isAvailable ? (target.availableCount || 0) : 0;
    let adj = parseInt(newAdjValue, 10);
    if (isNaN(adj) || adj < 0) adj = 0;

    if (adj > maxCap) {
      adj = maxCap;
      showToast(`搬送調整人数は受入可能上限（${maxCap}名）を超えることはできません`, 'warning');
    }

    target.adjustedCount = adj;
    saveHospitalData();
    renderApp();
  }

  function openAdminModal(id) {
    const target = hospitals.find(h => h.id === id);
    if (!target) return;

    activeEditingHospitalId = id;
    const maxCap = target.isAvailable ? (target.availableCount || 0) : 0;
    const currentAdj = Math.min(maxCap, target.adjustedCount || 0);

    adminModalHospitalName.textContent = target.name;
    adminModalHospitalArea.textContent = target.area;
    adminModalCapLimit.textContent = `${maxCap} 名`;
    adminModalCapLimitText.textContent = maxCap;
    adminModalNoteText.textContent = target.note || 'なし';

    formAdjustedInput.value = currentAdj;
    formAdjustedInput.max = maxCap;

    updateModalRemainingPreview(maxCap, currentAdj);
    adminAdjustModal.classList.remove('hidden');
    formAdjustedInput.focus();
  }

  function updateModalRemainingPreview(maxCap, adjVal) {
    const remaining = Math.max(0, maxCap - adjVal);
    adminModalRemainingPreview.textContent = `${remaining} 名`;
  }

  function closeAdminModal() {
    adminAdjustModal.classList.add('hidden');
    activeEditingHospitalId = null;
  }

  function handleAdminFormSubmit(e) {
    if (e) e.preventDefault();
    if (!activeEditingHospitalId) return;

    const target = hospitals.find(h => h.id === activeEditingHospitalId);
    if (!target) return;

    const maxCap = target.isAvailable ? (target.availableCount || 0) : 0;
    let inputVal = parseInt(formAdjustedInput.value, 10);
    if (isNaN(inputVal) || inputVal < 0) inputVal = 0;

    if (inputVal > maxCap) {
      showToast(`受入可能上限（${maxCap}名）を超える搬送調整人数は指定できません`, 'warning');
      formAdjustedInput.value = maxCap;
      inputVal = maxCap;
    }

    target.adjustedCount = inputVal;
    saveHospitalData();
    renderApp();
    closeAdminModal();

    const remaining = Math.max(0, maxCap - inputVal);
    showToast(`${target.name} の搬送調整人数を [ ${inputVal}名 ] に更新しました`, 'success');
  }

  function exportCSV() {
    const headers = ['ID', '医療機関名', '地域', '電話番号', '受入可否', '受入可能枠(上限)', '搬送調整済み人数', '残り搬送可能枠', '備考・注意事項', '医療機関最終更新者', '最終更新日時'];
    const rows = hospitals.map(h => {
      const maxCap = h.isAvailable ? (h.availableCount || 0) : 0;
      const adjusted = Math.min(maxCap, h.adjustedCount || 0);
      const remaining = Math.max(0, maxCap - adjusted);
      return [
        h.id,
        `"${h.name.replace(/"/g, '""')}"`,
        `"${h.area.replace(/"/g, '""')}"`,
        `"${h.phone}"`,
        (h.isAvailable && maxCap > 0) ? '可能' : '不可',
        maxCap,
        adjusted,
        remaining,
        `"${(h.note || 'なし').replace(/"/g, '""')}"`,
        `"${(h.updaterName || '未登録').replace(/"/g, '""')}"`,
        h.lastUpdated ? new Date(h.lastUpdated).toLocaleString('ja-JP') : '未更新'
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', `搬送調整進捗集計_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('搬送調整集計結果をCSVファイルで出力しました', 'success');
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const iconClass = type === 'success' ? 'ri-checkbox-circle-fill' : (type === 'warning' ? 'ri-alert-fill' : 'ri-information-fill');
    toast.innerHTML = `<i class="${iconClass}"></i> <span>${escapeHTML(message)}</span>`;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3500);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, match => {
      const escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return escapeMap[match];
    });
  }

  function attachEventListeners() {
    themeToggleBtn.addEventListener('click', toggleTheme);
    if (adminLogoutBtn) adminLogoutBtn.addEventListener('click', handleLogout);
    if (authForm) authForm.addEventListener('submit', handleAuthSubmit);

    viewGridBtn.addEventListener('click', () => switchViewMode('grid'));
    viewTableBtn.addEventListener('click', () => switchViewMode('table'));

    searchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value;
      if (currentSearchQuery.trim() !== '') {
        clearSearchBtn.classList.remove('hidden');
      } else {
        clearSearchBtn.classList.add('hidden');
      }
      renderApp();
    });

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      currentSearchQuery = '';
      clearSearchBtn.classList.add('hidden');
      renderApp();
    });

    areaFilter.addEventListener('change', (e) => {
      selectedArea = e.target.value;
      renderApp();
    });

    statusFilter.addEventListener('change', (e) => {
      selectedStatus = e.target.value;
      renderApp();
    });

    sortBySelect.addEventListener('change', (e) => {
      currentSortBy = e.target.value;
      renderApp();
    });

    resetFiltersBtn.addEventListener('click', () => {
      selectedArea = 'all';
      selectedStatus = 'all';
      currentSearchQuery = '';
      currentSortBy = 'default';
      areaFilter.value = 'all';
      statusFilter.value = 'all';
      sortBySelect.value = 'default';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      renderApp();
    });

    exportCsvBtn.addEventListener('click', exportCSV);

    formAdjustedInput.addEventListener('input', (e) => {
      if (!activeEditingHospitalId) return;
      const target = hospitals.find(h => h.id === activeEditingHospitalId);
      if (!target) return;
      const maxCap = target.isAvailable ? (target.availableCount || 0) : 0;
      let val = parseInt(e.target.value, 10);
      if (isNaN(val) || val < 0) val = 0;
      if (val > maxCap) {
        val = maxCap;
        e.target.value = maxCap;
        showToast(`受入可能上限（${maxCap}名）を超える数は指定できません`, 'warning');
      }
      updateModalRemainingPreview(maxCap, val);
    });

    adminAdjustForm.addEventListener('submit', handleAdminFormSubmit);

    const mainArea = document.querySelector('.main-content');
    mainArea.addEventListener('click', (e) => {
      const btnPlus = e.target.closest('.btn-adj-plus');
      if (btnPlus) {
        const id = parseInt(btnPlus.dataset.id, 10);
        const target = hospitals.find(h => h.id === id);
        if (target) {
          setAdjustedCount(id, (target.adjustedCount || 0) + 1);
        }
        return;
      }

      const btnMinus = e.target.closest('.btn-adj-minus');
      if (btnMinus) {
        const id = parseInt(btnMinus.dataset.id, 10);
        const target = hospitals.find(h => h.id === id);
        if (target) {
          setAdjustedCount(id, (target.adjustedCount || 0) - 1);
        }
        return;
      }

      const btnModal = e.target.closest('.btn-open-admin-modal');
      if (btnModal && btnModal.dataset.id) {
        const id = parseInt(btnModal.dataset.id, 10);
        openAdminModal(id);
        return;
      }
    });

    mainArea.addEventListener('change', (e) => {
      if (e.target.classList.contains('admin-adj-input')) {
        const id = parseInt(e.target.dataset.id, 10);
        setAdjustedCount(id, e.target.value);
      }
    });

    closeAdminModalBtn.addEventListener('click', closeAdminModal);
    cancelAdminModalBtn.addEventListener('click', closeAdminModal);
    adminAdjustModal.addEventListener('click', (e) => {
      if (e.target === adminAdjustModal) closeAdminModal();
    });
  }

  document.addEventListener('DOMContentLoaded', init);

})();
