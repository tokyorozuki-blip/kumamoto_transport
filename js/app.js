/**
 * 翌日患者受入・搬送調整ポータルシステム - Main Application Logic (Realtime Cloud Synced)
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'kumamoto_transport_hospitals_v2';
  const THEME_KEY = 'kumamoto_transport_theme';
  const VIEW_KEY = 'kumamoto_transport_view_mode';

  // State
  let hospitals = [];
  let currentSearchQuery = '';
  let selectedArea = 'all';
  let selectedStatus = 'all';
  let currentSortBy = 'default';
  let currentViewMode = 'grid';
  let activeSelectedHospitalId = null;

  // DOM Elements
  const liveClockEl = document.getElementById('currentTime');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const btnBackToHome = document.getElementById('btnBackToHome');

  const portalLandingSection = document.getElementById('portalLandingSection');
  const hospitalEntrySection = document.getElementById('hospitalEntrySection');
  const hospitalOverviewSection = document.getElementById('hospitalOverviewSection');

  const choiceInputPortal = document.getElementById('choiceInputPortal');
  const btnSwitchToOverview = document.getElementById('btnSwitchToOverview');
  const btnSwitchToEntry = document.getElementById('btnSwitchToEntry');

  const selectHospitalDropdown = document.getElementById('selectHospitalDropdown');
  const entryFormCard = document.getElementById('entryFormCard');
  const selectedHospitalArea = document.getElementById('selectedHospitalArea');
  const selectedHospitalName = document.getElementById('selectedHospitalName');
  const selectedHospitalPhone = document.getElementById('selectedHospitalPhone');
  const selectedHospitalLastUpdated = document.getElementById('selectedHospitalLastUpdated');

  const standaloneEntryForm = document.getElementById('standaloneEntryForm');
  const formPageAvailabilitySelect = document.getElementById('formPageAvailabilitySelect');
  const formPageConditionalContainer = document.getElementById('formPageConditionalContainer');
  const formPageCapacityInput = document.getElementById('formPageCapacityInput');
  const formPageNoteInput = document.getElementById('formPageNoteInput');
  const formPageUpdaterNameInput = document.getElementById('formPageUpdaterNameInput');

  const statTotalCapacityEl = document.getElementById('statTotalCapacity');
  const statTotalAdjustedEl = document.getElementById('statTotalAdjusted');
  const statTotalRemainingEl = document.getElementById('statTotalRemaining');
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

  const toastContainer = document.getElementById('toastContainer');

  // Initialize
  function init() {
    loadTheme();
    loadViewMode();
    loadHospitalData();
    populateHospitalDropdown();
    populateAreaFilterOptions();
    setupClock();
    attachEventListeners();
    setupCloudSyncListener();
    showSection('portal');
  }

  // Setup Real-time Cloud Sync Listener
  function setupCloudSyncListener() {
    if (window.CloudSync) {
      window.CloudSync.onUpdate((newHospitalsData) => {
        hospitals = initialHospitalsData.map(initItem => {
          const match = newHospitalsData.find(p => p.id === initItem.id);
          return match ? { ...initItem, ...match } : initItem;
        });

        // 選択中病院の情報更新
        if (activeSelectedHospitalId) {
          handleHospitalDropdownChange(activeSelectedHospitalId, false);
        }

        // 一覧画面の表示中であればノーリロード自動再描画
        if (!hospitalOverviewSection.classList.contains('hidden')) {
          renderOverviewApp();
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

  // Section Switcher
  function showSection(sectionName) {
    portalLandingSection.classList.add('hidden');
    hospitalEntrySection.classList.add('hidden');
    hospitalOverviewSection.classList.add('hidden');
    btnBackToHome.classList.add('hidden');

    if (sectionName === 'portal') {
      portalLandingSection.classList.remove('hidden');
    } else if (sectionName === 'entry') {
      hospitalEntrySection.classList.remove('hidden');
      btnBackToHome.classList.remove('hidden');
    } else if (sectionName === 'overview') {
      hospitalOverviewSection.classList.remove('hidden');
      btnBackToHome.classList.remove('hidden');
      renderOverviewApp();
    }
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

  function populateHospitalDropdown() {
    selectHospitalDropdown.innerHTML = '<option value="">-- 全33施設から医療機関を選択してください --</option>';
    hospitals.forEach(h => {
      const option = document.createElement('option');
      option.value = h.id;
      option.textContent = `No.${String(h.id).padStart(2, '0')} : ${h.name} (${h.area})`;
      selectHospitalDropdown.appendChild(option);
    });
  }

  function handleHospitalDropdownChange(hospitalId, doScroll = true) {
    if (!hospitalId) {
      entryFormCard.classList.add('hidden');
      activeSelectedHospitalId = null;
      return;
    }

    const id = parseInt(hospitalId, 10);
    const target = hospitals.find(h => h.id === id);
    if (!target) return;

    activeSelectedHospitalId = id;
    selectedHospitalName.textContent = target.name;
    selectedHospitalArea.textContent = target.area;
    selectedHospitalPhone.innerHTML = `<i class="ri-phone-line"></i> TEL: ${target.phone}`;
    selectedHospitalLastUpdated.textContent = `最終更新: ${formatLastUpdated(target.lastUpdated)}`;

    const isPossible = target.isAvailable && target.availableCount > 0;
    formPageAvailabilitySelect.value = isPossible ? 'possible' : 'impossible';
    toggleConditionalFields(isPossible);

    formPageCapacityInput.value = isPossible ? target.availableCount : '';
    formPageNoteInput.value = (target.note && target.note !== 'なし') ? target.note : '';
    formPageUpdaterNameInput.value = target.updaterName || '';

    entryFormCard.classList.remove('hidden');
    if (doScroll) {
      entryFormCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (isPossible) {
      formPageCapacityInput.focus();
    } else {
      formPageUpdaterNameInput.focus();
    }
  }

  function toggleConditionalFields(isPossible) {
    if (isPossible) {
      formPageConditionalContainer.classList.remove('hidden');
    } else {
      formPageConditionalContainer.classList.add('hidden');
    }
  }

  function handleEntryFormSubmit(e) {
    if (e) e.preventDefault();
    if (!activeSelectedHospitalId) {
      showToast('対象の医療機関を選択してください', 'warning');
      return;
    }

    const target = hospitals.find(h => h.id === activeSelectedHospitalId);
    if (!target) return;

    const availabilityVal = formPageAvailabilitySelect.value;
    const updaterName = formPageUpdaterNameInput.value.trim();

    if (!updaterName) {
      showToast('入力者氏名を入力してください', 'warning');
      formPageUpdaterNameInput.focus();
      return;
    }

    if (availabilityVal === 'impossible') {
      target.isAvailable = false;
      target.availableCount = 0;
      target.note = 'なし';
      target.adjustedCount = 0;
    } else {
      const capacityVal = parseInt(formPageCapacityInput.value, 10);
      if (isNaN(capacityVal) || capacityVal < 1) {
        showToast('受入可能患者数を1以上の半角数字で入力してください', 'warning');
        formPageCapacityInput.focus();
        return;
      }
      target.isAvailable = true;
      target.availableCount = capacityVal;
      
      if ((target.adjustedCount || 0) > capacityVal) {
        target.adjustedCount = capacityVal;
      }

      const noteText = formPageNoteInput.value.trim();
      target.note = noteText !== '' ? noteText : 'なし';
    }

    target.updaterName = updaterName;
    const nowISO = new Date().toISOString();
    target.lastUpdated = nowISO;

    saveHospitalData();

    selectedHospitalLastUpdated.textContent = `最終更新: ${formatLastUpdated(nowISO)}`;

    const formattedTime = formatLastUpdated(nowISO);
    const statusText = target.isAvailable ? `可能 (${target.availableCount}名)` : '不可';
    showToast(`${target.name} の受入状況をクラウドDBへ更新送信しました（更新日時: ${formattedTime} / 管理画面へ即時反映）`, 'success');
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
      if (viewGridBtn) viewGridBtn.classList.add('active');
      if (viewTableBtn) viewTableBtn.classList.remove('active');
      if (hospitalGrid) hospitalGrid.classList.remove('hidden');
      if (hospitalTableContainer) hospitalTableContainer.classList.add('hidden');
    } else {
      if (viewTableBtn) viewTableBtn.classList.add('active');
      if (viewGridBtn) viewGridBtn.classList.remove('active');
      if (hospitalTableContainer) hospitalTableContainer.classList.remove('hidden');
      if (hospitalGrid) hospitalGrid.classList.add('hidden');
    }
  }

  function populateAreaFilterOptions() {
    if (!areaFilter) return;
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

      if (selectedStatus !== 'all') {
        if (selectedStatus === 'possible' && (!item.isAvailable || item.availableCount === 0)) return false;
        if (selectedStatus === 'impossible' && item.isAvailable && item.availableCount > 0) return false;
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
      if (currentSortBy === 'capacity-desc') {
        return (b.isAvailable ? b.availableCount : 0) - (a.isAvailable ? a.availableCount : 0);
      }
      if (currentSortBy === 'updated-desc') {
        const timeA = a.lastUpdated ? new Date(a.lastUpdated).getTime() : 0;
        const timeB = b.lastUpdated ? new Date(b.lastUpdated).getTime() : 0;
        return timeB - timeA;
      }
      if (currentSortBy === 'name-asc') {
        return a.name.localeCompare(b.name, 'ja');
      }
      return a.id - b.id;
    });
  }

  function renderOverviewApp() {
    renderOverviewStats();
    renderOverviewFilterChips();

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

  function renderOverviewStats() {
    const totalCap = hospitals.reduce((sum, h) => sum + (h.isAvailable ? (h.availableCount || 0) : 0), 0);
    const totalAdj = hospitals.reduce((sum, h) => sum + (h.adjustedCount || 0), 0);
    const totalRem = Math.max(0, totalCap - totalAdj);

    if (statTotalCapacityEl) statTotalCapacityEl.textContent = totalCap;
    if (statTotalAdjustedEl) statTotalAdjustedEl.textContent = totalAdj;
    if (statTotalRemainingEl) statTotalRemainingEl.textContent = totalRem;
  }

  function renderOverviewFilterChips() {
    if (!activeFilterChips) return;
    activeFilterChips.innerHTML = '';

    if (selectedArea !== 'all') {
      createChip(`地域: ${selectedArea}`, () => {
        selectedArea = 'all';
        areaFilter.value = 'all';
        renderOverviewApp();
      });
    }

    if (selectedStatus !== 'all') {
      const statusLabel = selectedStatus === 'possible' ? '受入可能' : '受入不可';
      createChip(`可否: ${statusLabel}`, () => {
        selectedStatus = 'all';
        statusFilter.value = 'all';
        renderOverviewApp();
      });
    }

    if (currentSearchQuery.trim() !== '') {
      createChip(`検索: "${currentSearchQuery}"`, () => {
        currentSearchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        renderOverviewApp();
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
      const isPossible = maxCap > 0;

      card.className = `hospital-card ${isPossible ? 'card-status-possible' : 'card-status-impossible'}`;
      card.dataset.id = h.id;

      const formattedTime = formatLastUpdated(h.lastUpdated);
      const statusBadge = getStatusBadgeHTML(h.isAvailable, maxCap);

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

          <div class="status-display-block">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); margin-bottom:0.2rem;">翌日受入可否</div>
              ${statusBadge}
            </div>
            <div class="capacity-count-display">
              ${isPossible ? maxCap : 0} <small>名 (上限)</small>
            </div>
          </div>

          <div class="admin-progress-block">
            <div class="progress-labels">
              <span>搬送調整済み: <strong>${adjusted}</strong> 名</span>
              <span class="remaining-badge ${remaining > 0 ? 'space-available' : 'space-full'}">
                残枠: <strong>${remaining}</strong> 名
              </span>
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
          <button class="btn btn-primary btn-jump-to-entry" data-id="${h.id}">
            <i class="ri-edit-box-line"></i> 受入状況を入力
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
      const statusBadge = getStatusBadgeHTML(h.isAvailable, maxCap);

      tr.innerHTML = `
        <td><strong>No.${h.id}</strong></td>
        <td><strong>${escapeHTML(h.name)}</strong></td>
        <td><span class="area-badge"><i class="ri-map-pin-2-line"></i> ${escapeHTML(h.area)}</span></td>
        <td><a href="tel:${h.phone}" style="color:var(--color-accent); text-decoration:none;">${h.phone}</a></td>
        <td>${statusBadge}</td>
        <td><strong style="font-size:1.05rem;">${maxCap}</strong> 名</td>
        <td><strong>${adjusted}</strong> 名</td>
        <td>
          <span class="remaining-badge ${remaining > 0 ? 'space-available' : 'space-full'}" style="font-size:0.85rem;">
            残 <strong>${remaining}</strong> 名
          </span>
        </td>
        <td><span class="note-text ${(!h.note || h.note === 'なし') ? 'empty' : ''}">${escapeHTML(h.note || 'なし')}</span></td>
        <td><strong>${escapeHTML(h.updaterName || '未登録')}</strong></td>
        <td><small>${formattedTime}</small></td>
        <td>
          <button class="btn btn-primary btn-jump-to-entry" data-id="${h.id}" style="padding:0.35rem 0.7rem; font-size:0.82rem;">
            <i class="ri-edit-box-line"></i> 入力
          </button>
        </td>
      `;

      hospitalTableBody.appendChild(tr);
    });
  }

  function getStatusBadgeHTML(isAvailable, availableCount) {
    if (isAvailable && availableCount > 0) {
      return '<span class="status-badge status-possible"><i class="ri-checkbox-circle-fill"></i> 【可能】</span>';
    }
    return '<span class="status-badge status-impossible"><i class="ri-close-circle-fill"></i> 【不可】</span>';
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

    btnBackToHome.addEventListener('click', () => showSection('portal'));
    choiceInputPortal.addEventListener('click', () => showSection('entry'));
    btnSwitchToOverview.addEventListener('click', () => showSection('overview'));
    btnSwitchToEntry.addEventListener('click', () => showSection('entry'));

    selectHospitalDropdown.addEventListener('change', (e) => {
      handleHospitalDropdownChange(e.target.value);
    });

    formPageAvailabilitySelect.addEventListener('change', (e) => {
      toggleConditionalFields(e.target.value === 'possible');
    });

    standaloneEntryForm.addEventListener('submit', handleEntryFormSubmit);

    if (viewGridBtn) viewGridBtn.addEventListener('click', () => switchViewMode('grid'));
    if (viewTableBtn) viewTableBtn.addEventListener('click', () => switchViewMode('table'));

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value;
        if (currentSearchQuery.trim() !== '') {
          clearSearchBtn.classList.remove('hidden');
        } else {
          clearSearchBtn.classList.add('hidden');
        }
        renderOverviewApp();
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        clearSearchBtn.classList.add('hidden');
        renderOverviewApp();
      });
    }

    if (areaFilter) {
      areaFilter.addEventListener('change', (e) => {
        selectedArea = e.target.value;
        renderOverviewApp();
      });
    }

    if (statusFilter) {
      statusFilter.addEventListener('change', (e) => {
        selectedStatus = e.target.value;
        renderOverviewApp();
      });
    }

    if (sortBySelect) {
      sortBySelect.addEventListener('change', (e) => {
        currentSortBy = e.target.value;
        renderOverviewApp();
      });
    }

    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener('click', () => {
        selectedArea = 'all';
        selectedStatus = 'all';
        currentSearchQuery = '';
        currentSortBy = 'default';
        if (areaFilter) areaFilter.value = 'all';
        if (statusFilter) statusFilter.value = 'all';
        if (sortBySelect) sortBySelect.value = 'default';
        if (searchInput) searchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
        renderOverviewApp();
      });
    }

    const mainArea = document.querySelector('.main-content');
    mainArea.addEventListener('click', (e) => {
      const btnJump = e.target.closest('.btn-jump-to-entry');
      if (btnJump && btnJump.dataset.id) {
        const id = parseInt(btnJump.dataset.id, 10);
        showSection('entry');
        selectHospitalDropdown.value = id;
        handleHospitalDropdownChange(id);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

})();
