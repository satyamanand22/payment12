// =============================================
//  PAYMENT TRACKER - app.js
//  Bilingual (EN/HI), LocalStorage, Screenshot
// =============================================

const STORAGE_KEY = 'paymentTracker_records';

// ─── State ────────────────────────────────────
let currentLang = 'hi';
let payments = loadPayments();
let screenshotBase64 = null;
let searchQuery = '';
let filterMonth = '';
let filterYear = '';

// ─── Translations ─────────────────────────────
const T = {
  en: {
    placeholderName: 'e.g. Ramesh Kumar',
    placeholderMobile: 'e.g. 9876543210',
    placeholderAmount: 'e.g. 500',
    placeholderRemarks: 'e.g. Advance payment for order',
    searchPlaceholder: 'Search by name or mobile…',
    saved: 'Payment saved successfully!',
    deleted: 'Payment deleted.',
    cleared: 'All records cleared.',
    confirmDelete: 'Delete this payment record?',
    confirmClear: 'Delete ALL payment records? This cannot be undone.',
    invalidMobile: 'Please enter a valid 10-digit mobile number.',
    fillRequired: 'Please fill all required fields.',
    noScreenshot: 'No screenshot',
    viewScreenshot: 'View Screenshot',
    mobile: 'Mobile',
    amount: 'Amount',
    month: 'Month',

    today: 'Today',
  },
  hi: {
    placeholderName: 'उदा. रमेश कुमार',
    placeholderMobile: 'उदा. 9876543210',
    placeholderAmount: 'उदा. 500',
    placeholderRemarks: 'उदा. ऑर्डर के लिए अग्रिम भुगतान',
    searchPlaceholder: 'नाम या मोबाइल से खोजें…',
    saved: 'भुगतान सफलतापूर्वक सहेजा गया!',
    deleted: 'भुगतान हटा दिया गया।',
    cleared: 'सभी रिकॉर्ड हटा दिए गए।',
    confirmDelete: 'इस भुगतान रिकॉर्ड को हटाएं?',
    confirmClear: 'सभी भुगतान रिकॉर्ड हटाएं? यह वापस नहीं किया जा सकता।',
    invalidMobile: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।',
    fillRequired: 'कृपया सभी आवश्यक फ़ील्ड भरें।',
    noScreenshot: 'कोई स्क्रीनशॉट नहीं',
    viewScreenshot: 'स्क्रीनशॉट देखें',
    mobile: 'मोबाइल',
    amount: 'राशि',
    month: 'महीना',

    today: 'आज',
  }
};

// ─── DOM References ────────────────────────────
const form = document.getElementById('paymentForm');
const payerName = document.getElementById('payerName');
const mobileNo = document.getElementById('mobileNo');
const amountEl = document.getElementById('amount');
const paymentDate = document.getElementById('paymentDate');

const submitBtn = document.getElementById('submitBtn');

const uploadZone = document.getElementById('uploadZone');
const uploadContent = document.getElementById('uploadContent');
const uploadPreview = document.getElementById('uploadPreview');
const screenshotInput = document.getElementById('screenshotInput');
const previewImg = document.getElementById('previewImg');
const removeImg = document.getElementById('removeImg');
const recordsGrid = document.getElementById('recordsGrid');
const emptyState = document.getElementById('emptyState');
const totalCount = document.getElementById('totalCount');
const totalAmount = document.getElementById('totalAmount');
const searchInput = document.getElementById('searchInput');
const exportBtn = document.getElementById('exportBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const modalImg = document.getElementById('modalImg');
const toast = document.getElementById('toast');
const langEN = document.getElementById('langEN');
const langHI = document.getElementById('langHI');
const filterMonthEl = document.getElementById('filterMonth');
const filterYearEl = document.getElementById('filterYear');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const monthSummary = document.getElementById('monthSummary');
const monthSummaryText = document.getElementById('monthSummaryText');

// ─── Init ──────────────────────────────────────
function init() {
  setDate();
  populateYears();
  applyLang(currentLang);
  renderRecords();
  updateStats();
}

function setDate() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  paymentDate.value = `${yyyy}-${mm}`;
  paymentDate.max = `${yyyy}-${mm}`;
}

// ─── Language ──────────────────────────────────
function applyLang(lang) {
  currentLang = lang;
  localStorage.setItem('pt_lang', lang);

  document.body.classList.toggle('lang-hi', lang === 'hi');
  document.documentElement.lang = lang;

  langEN.classList.toggle('active', lang === 'en');
  langHI.classList.toggle('active', lang === 'hi');

  const t = T[lang];

  // data-en / data-hi attributes
  document.querySelectorAll('[data-en]').forEach(el => {
    el.textContent = lang === 'hi' ? el.dataset.hi : el.dataset.en;
  });

  // Placeholders
  payerName.placeholder = t.placeholderName;
  mobileNo.placeholder = t.placeholderMobile;
  amountEl.placeholder = t.placeholderAmount;
  searchInput.placeholder = t.searchPlaceholder;

  // Re-render cards to update language labels
  renderRecords();
}

langEN.addEventListener('click', () => applyLang('en'));
langHI.addEventListener('click', () => applyLang('hi'));

// ─── Screenshot Upload ─────────────────────────
uploadZone.addEventListener('click', (e) => {
  if (e.target === removeImg) return;
  screenshotInput.click();
});

screenshotInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  handleFile(file);
});

uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('dragover');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  handleFile(file);
});

function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('⚠️ File too large. Max 5MB.', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    screenshotBase64 = e.target.result;
    previewImg.src = screenshotBase64;
    uploadContent.style.display = 'none';
    uploadPreview.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

removeImg.addEventListener('click', () => clearScreenshot());

function clearScreenshot() {
  screenshotBase64 = null;
  previewImg.src = '';
  uploadContent.style.display = 'block';
  uploadPreview.style.display = 'none';
  screenshotInput.value = '';
}

// ─── Form Submit ───────────────────────────────
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = T[currentLang];

  const name = payerName.value.trim();
  const mobile = mobileNo.value.trim();
  const amount = amountEl.value.trim();
  const date = paymentDate.value;

  if (!name || !mobile || !amount || !date) {
    showToast(t.fillRequired, 'error');
    return;
  }
  if (!/^[0-9]{10}$/.test(mobile)) {
    showToast(t.invalidMobile, 'error');
    return;
  }

  const record = {
    id: Date.now().toString(),
    name,
    mobile,
    amount: parseFloat(amount),
    date,
    screenshot: screenshotBase64,
    createdAt: new Date().toISOString()
  };

  payments.unshift(record);
  savePayments();
  populateYears();
  renderRecords();
  updateStats();
  showToast(t.saved, 'success');

  // Reset
  form.reset();
  clearScreenshot();
  setDate();
});


// ─── Render Records ────────────────────────────
function renderRecords() {
  const t = T[currentLang];
  const query = searchQuery.toLowerCase();

  let filtered = payments.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.mobile.includes(query)
  );

  // Apply month/year filter
  if (filterMonth || filterYear) {
    filtered = filtered.filter(p => {
      if (!p.date) return false;
      const [y, m] = p.date.split('-');
      if (filterMonth && m !== filterMonth) return false;
      if (filterYear && y !== filterYear) return false;
      return true;
    });
    // Update summary strip
    const total = filtered.reduce((s, p) => s + p.amount, 0);
    const monthNames = {
      en: ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      hi: ['', 'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
    };
    const mName = filterMonth ? monthNames[currentLang][parseInt(filterMonth)] : '';
    const label = currentLang === 'hi'
      ? `${mName}${filterYear ? ' ' + filterYear : ''}: ${filtered.length} भुगतान — ₹${total.toLocaleString('en-IN')}`
      : `${mName}${filterYear ? ' ' + filterYear : ''}: ${filtered.length} payment${filtered.length !== 1 ? 's' : ''} — ₹${total.toLocaleString('en-IN')}`;
    monthSummaryText.textContent = label;
    monthSummary.style.display = 'flex';
  } else {
    monthSummary.style.display = 'none';
  }

  recordsGrid.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.style.display = 'block';
    recordsGrid.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  recordsGrid.style.display = 'grid';

  filtered.forEach(p => {
    const card = createCard(p, t);
    recordsGrid.appendChild(card);
  });
}

function createCard(p, t) {
  const card = document.createElement('div');
  card.className = 'payment-card';
  card.dataset.id = p.id;

  const initials = p.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const formattedDate = formatDate(p.date);
  const formattedAmount = '₹' + p.amount.toLocaleString('en-IN');

  card.innerHTML = `
    <div class="card-header">
      <div class="card-avatar">${initials}</div>
      <div class="card-name" title="${p.name}">${p.name}</div>
      <div class="card-amount">${formattedAmount}</div>
    </div>
    <div class="card-body">
      <div class="card-row">
        <span class="label">${t.mobile}</span>
        <span class="value">+91 ${p.mobile}</span>
      </div>
      <div class="card-row">
        <span class="label">${t.month}</span>
        <span class="value">${formattedDate}</span>
      </div>

      ${p.screenshot
      ? `<div class="card-screenshot" data-id="${p.id}">
            <img src="${p.screenshot}" alt="Payment Screenshot" loading="lazy"/>
            <div class="view-overlay">${t.viewScreenshot}</div>
          </div>`
      : `<span class="no-screenshot-badge">${t.noScreenshot}</span>`
    }
    </div>
    <div class="card-footer">
      <div class="card-date">${formatDateTime(p.createdAt)}</div>
      <div class="card-actions">
    </div>
  `;

  // Screenshot viewer
  const screenshot = card.querySelector('.card-screenshot');
  if (screenshot) {
    screenshot.addEventListener('click', () => openModal(p.screenshot));
  }

  return card;
}

// ─── Search ────────────────────────────────────
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderRecords();
});

// ─── Month / Year Filter ───────────────────────
function populateYears() {
  const years = [...new Set(payments.map(p => p.date ? p.date.split('-')[0] : null).filter(Boolean))];
  const currentYear = new Date().getFullYear().toString();
  if (!years.includes(currentYear)) years.unshift(currentYear);
  years.sort((a, b) => b - a);

  filterYearEl.innerHTML = '<option value="">All Years</option>';
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    filterYearEl.appendChild(opt);
  });
  // Restore saved filter
  filterYearEl.value = filterYear;
  filterMonthEl.value = filterMonth;
}

filterMonthEl.addEventListener('change', () => {
  filterMonth = filterMonthEl.value;
  renderRecords();
});

filterYearEl.addEventListener('change', () => {
  filterYear = filterYearEl.value;
  renderRecords();
});

clearFilterBtn.addEventListener('click', () => {
  filterMonth = '';
  filterYear = '';
  filterMonthEl.value = '';
  filterYearEl.value = '';
  renderRecords();
});

// ─── Stats ─────────────────────────────────────
function updateStats() {
  totalCount.textContent = payments.length;
  totalAmount.textContent = '₹' + payments.reduce((s, p) => s + p.amount, 0).toLocaleString('en-IN');
}

// ─── Export CSV ────────────────────────────────
exportBtn.addEventListener('click', () => {
  if (payments.length === 0) return;
  const header = ['Name', 'Mobile', 'Amount (INR)', 'Date', 'Added At'];
  const rows = payments.map(p => [
    `"${p.name}"`,
    `"${p.mobile}"`,
    p.amount,
    p.date,

    `"${p.createdAt}"`
  ]);
  const csv = [header, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `payments_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// ─── Modal ─────────────────────────────────────
function openModal(src) {
  modalImg.src = src;
  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

function closeModal() {
  modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

// ─── Toast ─────────────────────────────────────
let toastTimeout;
function showToast(msg, type = '') {
  clearTimeout(toastTimeout);
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ─── Storage ───────────────────────────────────
function loadPayments() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function savePayments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
}

// ─── Helpers ───────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  const months = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    hi: ['जन', 'फ़र', 'मार्च', 'अप्र', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्ट', 'नव', 'दिस']
  };
  const mList = months[currentLang] || months.en;
  if (parts.length >= 2) {
    const mName = mList[parseInt(parts[1]) - 1];
    return parts.length === 2 ? `${mName} ${parts[0]}` : `${parts[2]} ${mName} ${parts[0]}`;
  }
  return dateStr;
}

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const h = d.getHours().toString().padStart(2, '0');
  const min = d.getMinutes().toString().padStart(2, '0');
  return `${formatDate(iso.split('T')[0])}, ${h}:${min}`;
}

// ─── Mobile number: digits only ────────────────
mobileNo.addEventListener('input', () => {
  mobileNo.value = mobileNo.value.replace(/\D/g, '').slice(0, 10);
});

// ─── Amount: positive only ─────────────────────
amountEl.addEventListener('input', () => {
  if (amountEl.value < 0) amountEl.value = 0;
});

// ─── Start ─────────────────────────────────────
init();
