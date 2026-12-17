/* =========================================================
   PRINT INSYA - Sistem Kasir POS
   ========================================================= */

/* ---------- KONFIGURASI LOGIN GOOGLE (Firebase) ----------
   Isi dari Firebase Console > Project settings > Your apps > Web app.
   Selama masih "ISI_...", layar login menampilkan petunjuk pengaturan. */
const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyBu4cyQ_hE3z6ZdMTqaQj4GAHrft0AIGSY',
    authDomain: 'kasir-81f9e.firebaseapp.com',
    projectId: 'kasir-81f9e',
    appId: '1:36507233313:web:68328fb86a2f13434d8760'
};
// Daftar email yang boleh masuk. Kosongkan [] jika semua akun Google yang login boleh mengakses.
// Contoh: ['achqds@gmail.com', 'ibnjury@gmail.com', 'abdrozaq407@gmail.com']
const ALLOWED_EMAILS = ['achqds@gmail.com', 'ibnjury@gmail.com', 'abdrozaq407@gmail.com'];

// Sinkron Firestore AKTIF. Desain baru: lokal tetap utama, tidak pernah menimpa data lokal dengan cloud kosong.
const CLOUD_SYNC = true;
let db = null;

const DEFAULT_PRODUCTS = [
    { id: 'p1', name: 'Print Biasa (B&W)', category: 'Layanan Print & Fotocopy', price: 500, unit: 'lembar', stock: 1000, minStock: 50 },
    { id: 'p2', name: 'Print 2 Sisi / Buku', category: 'Layanan Print & Fotocopy', price: 800, unit: 'lembar', stock: 1000, minStock: 50 },
    { id: 'p3', name: 'Print Warna 50%', category: 'Layanan Print & Fotocopy', price: 1000, unit: 'lembar', stock: 500, minStock: 30 },
    { id: 'p4', name: 'Print Warna 100% (Full)', category: 'Layanan Print & Fotocopy', price: 2000, unit: 'lembar', stock: 500, minStock: 30 },
    { id: 'p5', name: 'Scan Dokumen', category: 'Layanan Print & Fotocopy', price: 1000, unit: 'lembar', stock: 9999, minStock: 0 },
    { id: 'p6', name: 'Fotocopy 1 Sisi', category: 'Layanan Print & Fotocopy', price: 300, unit: 'lembar', stock: 2000, minStock: 100 },
    { id: 'p7', name: 'Fotocopy 2 Sisi', category: 'Layanan Print & Fotocopy', price: 500, unit: 'lembar', stock: 2000, minStock: 100 },
    { id: 'p8', name: 'Jilid Dokumen', category: 'Layanan Print & Fotocopy', price: 5000, unit: 'buku', stock: 150, minStock: 10 },
    { id: 'p9', name: 'Ketik DOCX', category: 'Layanan Pengetikan', price: 3000, unit: 'halaman', stock: 999, minStock: 0 },
    { id: 'p10', name: 'Edit Layout DOCX', category: 'Layanan Pengetikan', price: 2000, unit: 'halaman', stock: 999, minStock: 0 },
    { id: 'p11', name: 'Ketik & Edit Layout DOCX', category: 'Layanan Pengetikan', price: 4000, unit: 'halaman', stock: 999, minStock: 0 },
    { id: 'p12', name: 'Kertas Folio Bergaris', category: 'Kertas & Amplop', price: 500, unit: 'lembar', stock: 450, minStock: 50 },
    { id: 'p13', name: 'Kertas Stiker', category: 'Kertas & Amplop', price: 3000, unit: 'lembar', stock: 120, minStock: 20 },
    { id: 'p14', name: 'Amplop Kecil', category: 'Kertas & Amplop', price: 1000, unit: 'pcs', stock: 80, minStock: 15 },
    { id: 'p15', name: 'Amplop Sedang', category: 'Kertas & Amplop', price: 2000, unit: 'pcs', stock: 65, minStock: 15 },
    { id: 'p16', name: 'Amplop Besar', category: 'Kertas & Amplop', price: 3000, unit: 'pcs', stock: 40, minStock: 10 },
    { id: 'p17', name: 'Pena / Pulpen', category: 'Alat Tulis & Perlengkapan', price: 3000, unit: 'pcs', stock: 35, minStock: 10 },
    { id: 'p18', name: 'Spidol', category: 'Alat Tulis & Perlengkapan', price: 8000, unit: 'pcs', stock: 18, minStock: 5 },
    { id: 'p19', name: 'Materai 10000', category: 'Alat Tulis & Perlengkapan', price: 12000, unit: 'pcs', stock: 25, minStock: 5 },
    { id: 'p20', name: 'Documen Binder (Map)', category: 'Alat Tulis & Perlengkapan', price: 5000, unit: 'pcs', stock: 22, minStock: 5 },
];

// Warna kategori mengikuti banner: navy / emas bergantian
const CAT_STYLE = {
    'Layanan Print & Fotocopy': { badge: 'bg-navy-900 text-white', bar: 'bg-navy-900' },
    'Layanan Pengetikan': { badge: 'bg-gold-500 text-navy-900', bar: 'bg-gold-500' },
    'Kertas & Amplop': { badge: 'bg-navy-900 text-white', bar: 'bg-navy-900' },
    'Alat Tulis & Perlengkapan': { badge: 'bg-gold-500 text-navy-900', bar: 'bg-gold-500' },
    'Minuman & Snack': { badge: 'bg-slate-200 text-slate-700', bar: 'bg-slate-300' }
};

const CAPITAL_SOURCES = ['Modal Toko', 'Modal Pribadi', 'Pinjaman Bank / Koperasi', 'Pinjaman Keluarga / Teman', 'Investor / Patungan', 'Hibah / Bantuan', 'Dari Laba Usaha', 'Lainnya'];
const CAPITAL_USES = ['Beli Stok Barang', 'Beli Mesin / Peralatan', 'Sewa / Operasional', 'Listrik / Internet', 'Gaji / Upah', 'Prive (Ambil Pribadi)', 'Lainnya'];
// Pengeluaran yang dihitung sebagai BIAYA (mengurangi laba). Beli stok = persediaan (jadi HPP saat terjual), peralatan = aset, prive = ambil pribadi.
const EXPENSE_CATS = ['Sewa / Operasional', 'Listrik / Internet', 'Gaji / Upah', 'Lainnya'];

/* ---------- Helper ---------- */
function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rupiah(n) {
    const v = Number(n) || 0;
    return (v < 0 ? '-' : '') + 'Rp ' + Math.abs(v).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}
function pad(n) { return String(n).padStart(2, '0'); }
// Kunci tanggal LOKAL (bukan UTC)
function dateKey(d) {
    const x = new Date(d);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}
function isService(p) { return String(p.category || '').startsWith('Layanan'); }
function catBadge(cat) {
    const s = CAT_STYLE[cat];
    return `<span class="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${s ? s.badge : 'bg-slate-200 text-slate-700'}">${esc(cat)}</span>`;
}
function fmtDateTime(iso) {
    const d = new Date(iso);
    return `${d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function loadJSON(key, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return Array.isArray(v) ? v : fallback;
    } catch (e) { return fallback; }
}
function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { alert('Gagal menyimpan data (penyimpanan browser penuh atau diblokir).'); return false; }
}
function saveProducts() { if (typeof stampChanged === 'function') stampChanged('products', products); const r = kvSet('products', products); cloudPushProducts(); return r; }

/* ---------- Penyimpanan: IndexedDB (kapasitas besar), cadangan ke localStorage bila tidak tersedia ---------- */
let idb = null;
let storageMode = 'local';
let storageErrShown = false;

function openDB() {
    return new Promise(resolve => {
        if (!window.indexedDB) return resolve(null);
        try {
            const rq = indexedDB.open('insya_db', 1);
            rq.onupgradeneeded = () => { const d = rq.result; d.createObjectStore('kv'); d.createObjectStore('trx', { keyPath: 'id' }); };
            rq.onsuccess = () => resolve(rq.result);
            rq.onerror = () => resolve(null);
            rq.onblocked = () => resolve(null);
        } catch (e) { resolve(null); }
    });
}
function idbReq(store, mode, fn) {
    return new Promise((resolve, reject) => {
        const tx = idb.transaction(store, mode);
        let result;
        const r = fn(tx.objectStore(store));
        if (r) r.onsuccess = () => { result = r.result; };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaksi database dibatalkan'));
    });
}
function storageFail(e) {
    console.error(e);
    if (!storageErrShown) {
        storageErrShown = true;
        notify('Gagal menyimpan data ke browser. Segera unduh cadangan di menu Pengaturan.', { type: 'danger', title: 'Penyimpanan Bermasalah', duration: 12000 });
    }
}
function kvSet(key, val) {
    if (idb) return idbReq('kv', 'readwrite', s => s.put(val, key)).catch(storageFail);
    try { localStorage.setItem('insya_' + key, JSON.stringify(val)); } catch (e) { storageFail(e); }
    return Promise.resolve();
}
async function kvGet(key) {
    if (idb) return idbReq('kv', 'readonly', s => s.get(key));
    try { return JSON.parse(localStorage.getItem('insya_' + key)); } catch (e) { return undefined; }
}
function localSaveTrx(t) {
    if (idb) return idbReq('trx', 'readwrite', s => s.put(t)).catch(storageFail);
    return kvSet('transactions', transactions);
}
function localRemoveTrx(id) {
    if (idb) return idbReq('trx', 'readwrite', s => s.delete(id)).catch(storageFail);
    return kvSet('transactions', transactions);
}
function saveTrx(t) { const r = localSaveTrx(t); cloudPushTrx(t); return r; }
function removeTrx(id) { const r = localRemoveTrx(id); cloudDeleteTrx(id); return r; }
function legacyGet(key) {
    try { const v = JSON.parse(localStorage.getItem('insya_' + key)); return Array.isArray(v) ? v : undefined; } catch (e) { return undefined; }
}

async function initStorage() {
    idb = await openDB();
    storageMode = idb ? 'idb' : 'local';

    const loadKey = async (key, fallback) => {
        let v = await kvGet(key);
        if (!Array.isArray(v) && idb) {            // pindahkan data lama dari localStorage ke IndexedDB
            const old = legacyGet(key);
            if (old) {
                await kvSet(key, old);
                if (Array.isArray(await kvGet(key))) localStorage.removeItem('insya_' + key);
                v = old;
            }
        }
        return Array.isArray(v) ? v : fallback;
    };

    const savedProducts = await loadKey('products', null);
    products = savedProducts || JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    capital = await loadKey('capital', []);
    trxLog = await loadKey('trx_deleted', []);
    qrisFiles = await loadKey('qris_files', []);

    if (idb) {
        let list = await idbReq('trx', 'readonly', s => s.getAll());
        if (!list.length) {
            const old = legacyGet('transactions');
            if (old && old.length) {
                await idbReq('trx', 'readwrite', s => { old.forEach(t => s.put(t)); });
                const n = await idbReq('trx', 'readonly', s => s.count());
                if (n >= old.length) localStorage.removeItem('insya_transactions');
                list = old;
            }
        }
        transactions = list;
    } else {
        transactions = await loadKey('transactions', []);
    }
    transactions.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
    normalizeProducts();
    primeLocalSig();
}

function normalizeProducts() {
    products.forEach(p => {
        p.price = Number(p.price) || 0;
        p.stock = Number(p.stock) || 0;
        p.minStock = Number(p.minStock) || 0;
        p.buyPrice = Number(p.buyPrice) || 0;
        p.buyQty = Number(p.buyQty) > 0 ? Number(p.buyQty) : 1;
        p.buyUnit = p.buyUnit || '';
        p.extraCost = Number(p.extraCost) || 0;
        p.materialId = p.materialId || '';
        p.materialQty = Number(p.materialQty) || 0;
    });
}

/* ---------- Notifikasi layar ---------- */
function notify(msg, opts = {}) {
    const { type = 'info', title = '', duration = 4500 } = opts;
    const stack = document.getElementById('toast-stack');
    const colors = {
        info: 'bg-navy-900 text-white',
        success: 'bg-emerald-600 text-white',
        warn: 'bg-gold-500 text-navy-900',
        danger: 'bg-rose-600 text-white'
    };
    const icons = { info: 'fa-circle-info', success: 'fa-circle-check', warn: 'fa-triangle-exclamation', danger: 'fa-circle-exclamation' };
    const el = document.createElement('div');
    el.className = `pointer-events-auto rounded-xl shadow-2xl px-4 py-3 text-xs flex items-start gap-3 ${colors[type] || colors.info}`;
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-base mt-0.5"></i>
        <div class="flex-1 min-w-0">${title ? `<p class="font-extrabold text-sm">${esc(title)}</p>` : ''}<p class="font-semibold">${esc(msg)}</p></div>
        <button class="opacity-70 hover:opacity-100"><i class="fa-solid fa-xmark"></i></button>`;
    el.querySelector('button').onclick = () => el.remove();
    stack.appendChild(el);
    if (duration > 0) setTimeout(() => el.remove(), duration);
}
function toast(msg) { notify(msg, { type: 'success', duration: 2800 }); }

/* ---------- State ---------- */
let products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
let transactions = [];
let capital = [];
let trxLog = [];                 // jejak transaksi yang dihapus (untuk audit kebocoran)
let qrisFiles = [];
let activeQrisId = localStorage.getItem('insya_qris_active') || '';
let cart = [];
let paymentMethod = 'cash';
let waList = loadJSON('insya_wa_list', null);
let waSelectedId = localStorage.getItem('insya_wa_selected') || '';
let pendingDeleteTrx = null;
let appStarted = false;
let auth = null;
let historyLimit = 100;
let auditLimit = 200;

// Migrasi nomor WA lama (satu nomor) menjadi daftar nomor
if (!waList) {
    waList = [];
    const oldWa = localStorage.getItem('insya_wa_no');
    if (oldWa) waList.push({ id: 'w-' + Date.now(), label: 'Utama', number: oldWa });
    saveJSON('insya_wa_list', waList);
}

/* =========================================================
   LOGIN GOOGLE
   ========================================================= */
function authConfigured() {
    return typeof firebase !== 'undefined' && FIREBASE_CONFIG.apiKey && !/^ISI_/.test(FIREBASE_CONFIG.apiKey);
}
function authMsg(text) {
    const el = document.getElementById('auth-msg');
    el.textContent = text;
    el.classList.toggle('hidden', !text);
}
function isAllowed(user) {
    if (!ALLOWED_EMAILS.length) return true;
    return ALLOWED_EMAILS.map(e => e.toLowerCase()).includes((user.email || '').toLowerCase());
}

function initAuth() {
    if (!authConfigured()) {
        document.getElementById('auth-setup').classList.remove('hidden');
        document.getElementById('btn-google').disabled = true;
        document.getElementById('btn-google').classList.add('opacity-40', 'cursor-not-allowed');
        return;
    }
    if (location.protocol === 'file:') {
        authMsg('Login Google tidak bisa dari file langsung. Buka lewat https:// atau http://localhost.');
    }
    try {
        firebase.initializeApp(FIREBASE_CONFIG);
        auth = firebase.auth();
    } catch (e) {
        authMsg('Konfigurasi Firebase tidak valid: ' + e.message);
        return;
    }
    auth.getRedirectResult().catch(e => authMsg('Login gagal: ' + e.message));
    auth.onAuthStateChanged(user => {
        if (!user) return showLogin();
        if (!isAllowed(user)) {
            authMsg(`Akun ${user.email} tidak memiliki izin akses.`);
            auth.signOut();
            return;
        }
        startApp({ name: user.displayName, email: user.email, photo: user.photoURL });
    });
}

function loginGoogle() {
    if (!auth) return;
    authMsg('');
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(provider).catch(e => {
        if (e.code === 'auth/popup-blocked') return auth.signInWithRedirect(provider);
        if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
        authMsg('Login gagal: ' + (e.message || e.code));
    });
}

function enterDemoMode() {
    startApp({ name: 'Mode Uji Coba', email: 'tanpa login', photo: '' });
}

function logout() {
    if (auth) auth.signOut().then(() => location.reload());
    else location.reload();
}

function showLogin() {
    document.getElementById('auth-screen').classList.remove('hidden');
    const app = document.getElementById('app');
    app.classList.add('hidden'); app.classList.remove('flex');
}

function startApp(user) {
    document.getElementById('auth-screen').classList.add('hidden');
    const app = document.getElementById('app');
    app.classList.remove('hidden'); app.classList.add('flex');
    document.getElementById('user-name').textContent = user.name || 'Pengguna';
    document.getElementById('user-email').textContent = user.email || '';
    const photo = document.getElementById('user-photo');
    if (user.photo) { photo.src = user.photo; photo.classList.remove('hidden'); }
    if (!appStarted) {
        appStarted = true;
        initApp().then(() => initCloudDatabase())
            .catch(e => { console.error(e); notify('Gagal memuat data: ' + e.message, { type: 'danger', duration: 0 }); });
    }
}

/* =========================================================
   INISIALISASI APLIKASI
   ========================================================= */
document.addEventListener('DOMContentLoaded', initAuth);

async function initApp() {
    await initStorage();
    updateClock();
    setInterval(updateClock, 1000);
    initPrintServicesSelect();
    renderPosCatalog();
    renderCart();
    await migrateOldQris();
    renderQrisCart();
    renderQrisManager();
    renderWaSaved();
    updateStockBadge();
    updateNotifPermStatus();
    setPayMethod('cash');
    renderStorageInfo();

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeProductModal(); closeCapitalModal(); closeDeleteTrxModal(); closeRestockModal(); closeQrisBill(); skipReceipt(true); }
        if ((e.key === 'p' || e.key === 'P') && !document.getElementById('receipt-modal').classList.contains('hidden')) { e.preventDefault(); printPendingReceipt(); }
    });
    ['product-modal', 'capital-modal', 'delete-trx-modal', 'restock-modal'].forEach(id => {
        document.getElementById(id).addEventListener('click', e => {
            if (e.target.id === id) e.target.classList.add('hidden');
        });
    });
    window.addEventListener('afterprint', () => { document.getElementById('print-area').innerHTML = ''; });
    // Alur cepat dengan keyboard: Enter di Nominal Bayar -> pilih tombol Proses; Enter lagi -> proses; Enter lagi -> Lewati struk
    document.getElementById('cart-pay-amount').addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const b = document.getElementById('checkout-btn');
        if (b) b.focus();
    });

    const low = getLowStock();
    if (low.length) {
        notify(`${low.length} barang stok menipis/habis. Klik lonceng untuk melihat.`, { type: 'warn', title: 'Peringatan Stok', duration: 9000 });
    }
    initKeyboard();
    checkBackupReminder();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(renderStorageInfo).catch(() => {});
}
function updateClock() {
    const now = new Date();
    document.getElementById('current-date').innerText = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('current-time').innerText = now.toLocaleTimeString('id-ID') + ' WIB';
}

/* ---------- Navigasi ---------- */
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`tab-${tabId}`).classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('nav-active', btn.id === `nav-${tabId}`));

    if (tabId === 'laporan-harian') { renderDailyReport(); fillWaSelects(); }
    if (tabId === 'laporan-audit') { auditLimit = 200; renderAuditReport(); fillWaSelects(); }
    if (tabId === 'riwayat') { historyLimit = 100; renderHistory(); }
    if (tabId === 'produk') renderProductsTable();
    if (tabId === 'modal') renderCapital();
    if (tabId === 'ekspor') initExportTab();
    if (tabId === 'pengaturan') { initResetTool(); fillReceiptMode(); renderQrisManager(); renderWaSaved(); updateNotifPermStatus(); renderStorageInfo(); renderCloudStatus(); }
}
function switchPosMode(mode) {
    const isPrint = mode === 'print';
    document.getElementById('pos-mode-print').classList.toggle('hidden', !isPrint);
    document.getElementById('pos-mode-beli').classList.toggle('hidden', isPrint);
    document.getElementById('mode-btn-print').classList.toggle('mode-active', isPrint);
    document.getElementById('mode-btn-beli').classList.toggle('mode-active', !isPrint);
    if (!isPrint) renderPosCatalog();
}

/* ---------- Mode Print / Layanan ---------- */
function initPrintServicesSelect() {
    const select = document.getElementById('print-service-select');
    const previous = select.value;
    const items = products.filter(isService);
    select.innerHTML = items.map(p =>
        `<option value="${esc(p.id)}">${esc(p.name)} - ${rupiah(p.price)}/${esc(p.unit)} (Stok: ${availableStock(p)})</option>`
    ).join('');
    if (previous && items.some(p => p.id === previous)) select.value = previous;
    updatePrintPrice();
}

function getPrintQty() { return Math.max(1, parseInt(document.getElementById('print-qty').value) || 1); }

function updatePrintPrice() {
    const id = document.getElementById('print-service-select').value;
    const item = products.find(p => p.id === id);
    if (!item) {
        document.getElementById('print-unit-price').innerText = 'Rp 0';
        document.getElementById('print-total-price').innerText = 'Rp 0';
        return;
    }
    document.getElementById('print-unit-price').innerText = rupiah(item.price);
    document.getElementById('print-total-price').innerText = rupiah(item.price * getPrintQty());
}

function addPrintToCart() {
    const id = document.getElementById('print-service-select').value;
    const item = products.find(p => p.id === id);
    if (!item) return alert('Belum ada layanan yang dipilih.');
    addItemToCart(item, getPrintQty());
}

/* ---------- Mode Beli Barang ---------- */
function renderPosCatalog() {
    const search = document.getElementById('pos-search').value.toLowerCase().trim();
    const grid = document.getElementById('pos-catalog-grid');
    const goods = products.filter(p => !isService(p) && p.name.toLowerCase().includes(search));

    if (goods.length === 0) {
        grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">${search ? `Tidak ada barang yang cocok dengan "${esc(search)}"` : 'Belum ada barang di katalog'}</div>`;
        return;
    }
    grid.innerHTML = goods.map(item => {
        const st = stockStatus(item);
        const s = CAT_STYLE[item.category];
        return `
        <div tabindex="0" role="button" onclick="addToCart('${esc(item.id)}')" class="relative overflow-hidden p-3 pt-4 bg-white border ${st === 'low' ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'} ${st === 'out' ? 'opacity-50' : ''} hover:border-navy-800 hover:shadow-md rounded-xl cursor-pointer transition shadow-sm flex flex-col justify-between">
            <span class="absolute top-0 left-0 right-0 h-1.5 ${s ? s.bar : 'bg-slate-300'}"></span>
            <div>
                <span class="text-[10px] text-slate-400 block">${esc(item.category)}</span>
                <h4 class="font-bold text-slate-800 text-xs mt-1">${esc(item.name)}</h4>
            </div>
            <div class="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center">
                <span class="text-xs font-extrabold text-navy-900">${rupiah(item.price)}</span>
                <span class="text-[10px] ${st !== 'ok' ? 'text-amber-600 font-bold' : 'text-slate-500'}">${st === 'out' ? 'Habis' : 'Stok: ' + availableStock(item)}</span>
            </div>
        </div>`;
    }).join('');
}

function addToCart(id) {
    const item = products.find(p => p.id === id);
    if (item) addItemToCart(item, 1);
}

/* ---------- Keranjang ---------- */
function addItemToCart(item, qty) {
    if (availableStock(item) <= 0) return alert(`Maaf, stok "${item.name}" sudah habis!`);
    const existing = cart.find(c => c.id === item.id);
    const proposed = existing ? cart.map(c => c.id === item.id ? { ...c, qty: c.qty + qty } : c) : [...cart, { id: item.id, qty }];
    const sh = findShortage(proposed);
    if (sh) return alert(`Stok tidak mencukupi! "${sh.p.name}" tersisa ${sh.p.stock} ${sh.p.unit}, dibutuhkan ${sh.need}.`);
    if (existing) existing.qty += qty;
    else cart.push({ id: item.id, name: item.name, category: item.category, price: item.price, unit: item.unit, qty });
    renderCart();
}
function changeQty(id, delta) {
    const ci = cart.find(c => c.id === id);
    if (ci) setQty(id, ci.qty + delta);
}

function setQty(id, value) {
    const ci = cart.find(c => c.id === id);
    if (!ci) return;
    const qty = parseInt(value);
    if (isNaN(qty) || qty <= 0) return removeFromCart(id);
    const sh = findShortage(cart.map(c => c.id === id ? { ...c, qty } : c));
    if (sh) {
        alert(`Stok tidak mencukupi! "${sh.p.name}" tersisa ${sh.p.stock} ${sh.p.unit}.`);
    } else {
        ci.qty = qty;
    }
    renderCart();
}
function removeFromCart(id) { cart = cart.filter(c => c.id !== id); renderCart(); }

function clearCart() {
    if (cart.length && !confirm('Kosongkan semua isi keranjang?')) return;
    cart = [];
    renderCart();
}

function syncCartWithProducts() {
    cart = cart.reduce((acc, ci) => {
        const p = products.find(x => x.id === ci.id);
        if (!p || availableStock(p) <= 0) return acc;
        acc.push({ ...ci, name: p.name, category: p.category, price: p.price, unit: p.unit, qty: Math.min(ci.qty, availableStock(p)) });
        return acc;
    }, []);
}
function renderCart() {
    const container = document.getElementById('cart-items-container');
    document.getElementById('cart-count').innerText = `${cart.reduce((s, i) => s + i.qty, 0)} item`;
    if (cart.length === 0) {
        container.innerHTML = `<div class="h-full min-h-[120px] flex flex-col items-center justify-center text-slate-300 gap-2"><i class="fa-solid fa-cart-shopping text-4xl"></i><p class="text-sm font-semibold">Keranjang kosong</p></div>`;
    } else {
        container.innerHTML = cart.map(i => `
        <div tabindex="0" data-cart-id="${esc(i.id)}" class="py-3 flex items-center gap-3 text-sm rounded-lg">
            <div class="min-w-0 flex-1">
                <p class="font-bold text-slate-800 truncate">${esc(i.name)}</p>
                <p class="text-xs text-slate-500">${rupiah(i.price)} / ${esc(i.unit)}</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button onclick="changeQty('${esc(i.id)}', -1)" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700">−</button>
                <input type="number" min="1" value="${i.qty}" onchange="setQty('${esc(i.id)}', this.value)" class="w-16 text-center px-1 py-1.5 border border-slate-200 rounded-lg text-sm font-bold">
                <button onclick="changeQty('${esc(i.id)}', 1)" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700">+</button>
            </div>
            <span class="w-28 text-right font-extrabold text-navy-900 shrink-0">${rupiah(i.qty * i.price)}</span>
            <button onclick="removeFromCart('${esc(i.id)}')" title="Hapus" class="w-8 h-8 text-rose-500 hover:bg-rose-50 rounded-lg shrink-0"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('');
    }
    calculateCartTotal();
}

function getTotals() {
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const rawDiscount = parseFloat(document.getElementById('cart-discount').value) || 0;
    const discount = Math.min(Math.max(0, rawDiscount), subtotal);
    return { subtotal, discount, total: subtotal - discount };
}

function calculateCartTotal() {
    const { subtotal, total } = getTotals();
    document.getElementById('cart-subtotal').innerText = rupiah(subtotal);
    document.getElementById('cart-total').innerText = rupiah(total);
    updateCheckoutButton();
    calculateChange();
}

function calculateChange() {
    const { total } = getTotals();
    const pay = parseFloat(document.getElementById('cart-pay-amount').value) || 0;
    document.getElementById('cart-change').innerText = rupiah(Math.max(0, pay - total));
}

function setPayMethod(method) {
    paymentMethod = method;
    const isQris = method === 'qris';
    document.getElementById('qris-display-area').classList.toggle('hidden', !isQris);
    document.getElementById('cash-payment-fields').classList.toggle('hidden', isQris);
    document.getElementById('pay-method-qris').classList.toggle('pay-active', isQris);
    document.getElementById('pay-method-cash').classList.toggle('pay-active', !isQris);
    updateCheckoutButton();
}

function updateCheckoutButton() {
    const label = document.getElementById('checkout-label');
    if (!label) return;
    const { total } = getTotals();
    label.innerHTML = paymentMethod === 'qris' ? `TAGIH QRIS · ${rupiah(total)}` : 'PROSES TRANSAKSI';
}

function onCheckoutClick() {
    if (paymentMethod === 'qris') openQrisBill();
    else processCheckout();
}

/* =========================================================
   QRIS: baca QR, ubah jadi dinamis (nominal), tampilkan besar
   ========================================================= */
function crc16(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

function parseTLV(str) {
    const out = [];
    let i = 0;
    while (i < str.length) {
        const id = str.substr(i, 2);
        const len = parseInt(str.substr(i + 2, 2), 10);
        if (!/^\d{2}$/.test(id) || isNaN(len) || i + 4 + len > str.length) return null;
        out.push({ id, val: str.substr(i + 4, len) });
        i += 4 + len;
    }
    return out;
}

function isValidQris(payload) {
    if (!payload || !payload.startsWith('000201') || payload.length < 30) return false;
    if (payload.substr(payload.length - 8, 4) !== '6304') return false;
    if (!parseTLV(payload)) return false;
    return crc16(payload.slice(0, -4)) === payload.slice(-4).toUpperCase();
}

// Ubah QRIS statis menjadi QRIS dinamis dengan nominal tertentu
function makeDynamicPayload(payload, amount) {
    const tlv = parseTLV(payload);
    if (!tlv) return null;
    let list = tlv.filter(t => t.id !== '63' && t.id !== '54').map(t => t.id === '01' ? { id: '01', val: '12' } : t);
    const amt = { id: '54', val: String(Math.round(amount)) };
    let idx = list.findIndex(t => parseInt(t.id, 10) > 54);
    if (idx < 0) idx = list.length;
    list.splice(idx, 0, amt);
    const body = list.map(t => t.id + String(t.val.length).padStart(2, '0') + t.val).join('') + '6304';
    return body + crc16(body);
}

function qrDataUrl(text) {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createDataURL(10, 4);
}

function readAsDataURL(file) {
    return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(new Error('Gagal membaca file'));
        r.readAsDataURL(file);
    });
}
function loadImageEl(src) {
    return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => rej(new Error('File bukan gambar yang valid'));
        img.src = src;
    });
}

// Perkecil gambar + coba baca isi QR-nya
async function processQrisSource(dataUrl, name, size) {
    const img = await loadImageEl(dataUrl);
    const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let payload = null;
    if (typeof jsQR === 'function') {
        try {
            const data = ctx.getImageData(0, 0, w, h);
            const r = jsQR(data.data, w, h, { inversionAttempts: 'attemptBoth' });
            if (r && r.data && isValidQris(r.data.trim())) payload = r.data.trim();
        } catch (e) { /* abaikan, pakai gambar statis */ }
    }
    return {
        id: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: name || 'QRIS',
        dataUrl: canvas.toDataURL('image/jpeg', 0.9),
        payload,
        size: size || 0,
        addedAt: new Date().toISOString()
    };
}

function saveQrisState() {
    kvSet('qris_files', qrisFiles);
    localStorage.setItem('insya_qris_active', activeQrisId || '');
    return true;
}
async function migrateOldQris() {
    const old = localStorage.getItem('insya_qris_img');
    if (!old) return;
    if (!qrisFiles.length) {
        try {
            const f = await processQrisSource(old, 'QRIS (file lama)', 0);
            qrisFiles.push(f);
            activeQrisId = f.id;
            saveQrisState();
        } catch (e) { return; }
    }
    localStorage.removeItem('insya_qris_img');
}

async function handleQrisUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const file of files) {
        if (!file.type.startsWith('image/')) { alert(`"${file.name}" bukan file gambar.`); continue; }
        if (file.size > 8 * 1024 * 1024) { alert(`"${file.name}" terlalu besar (maks. 8 MB).`); continue; }
        try {
            const dataUrl = await readAsDataURL(file);
            const f = await processQrisSource(dataUrl, file.name, file.size);
            qrisFiles.push(f);
            if (!activeQrisId || !qrisFiles.some(q => q.id === activeQrisId)) activeQrisId = f.id;
            if (!saveQrisState()) { qrisFiles.pop(); break; }
            notify(f.payload ? `${file.name}: QR terbaca, nominal otomatis aktif.` : `${file.name}: tersimpan sebagai gambar (QR tidak terbaca, nominal tidak otomatis).`,
                { type: f.payload ? 'success' : 'warn', duration: 5000 });
        } catch (err) {
            alert(`Gagal memproses "${file.name}": ${err.message}`);
        }
    }
    renderQrisManager();
    renderQrisCart();
}

function getActiveQris() {
    return qrisFiles.find(q => q.id === activeQrisId) || qrisFiles[0] || null;
}

function setActiveQris(id) {
    activeQrisId = id;
    saveQrisState();
    renderQrisManager();
    renderQrisCart();
}

function deleteQrisFile(id) {
    const f = qrisFiles.find(q => q.id === id);
    if (!f || !confirm(`Hapus file QRIS "${f.name}"?`)) return;
    qrisFiles = qrisFiles.filter(q => q.id !== id);
    if (activeQrisId === id) activeQrisId = qrisFiles[0] ? qrisFiles[0].id : '';
    saveQrisState();
    renderQrisManager();
    renderQrisCart();
}

function renderQrisManager() {
    const list = document.getElementById('qris-files-list');
    if (!list) return;
    if (!qrisFiles.length) {
        list.innerHTML = `<div class="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400">Belum ada file QRIS. Klik <b>Tambah File</b> untuk mengunggah.</div>`;
        return;
    }
    const act = getActiveQris();
    list.innerHTML = qrisFiles.map(f => {
        const isActive = act && act.id === f.id;
        return `
        <div class="rounded-2xl border-2 ${isActive ? 'border-gold-500 bg-amber-50/40' : 'border-slate-200'} p-3 flex gap-3">
            <img src="${f.dataUrl}" alt="QRIS" onclick="previewQris('${esc(f.id)}')" class="w-24 h-24 object-contain bg-white border border-slate-200 rounded-lg cursor-zoom-in shrink-0">
            <div class="flex-1 min-w-0 text-xs space-y-1.5">
                <p class="font-bold text-slate-800 truncate">${esc(f.name)}</p>
                <p class="text-slate-500">${f.size ? Math.round(f.size / 1024) + ' KB · ' : ''}${fmtDateTime(f.addedAt)}</p>
                <p>${f.payload
                    ? '<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold"><i class="fa-solid fa-circle-check"></i> Nominal otomatis aktif</span>'
                    : '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-700 font-bold"><i class="fa-solid fa-image"></i> Gambar statis (nominal tidak otomatis)</span>'}</p>
                <div class="flex flex-wrap gap-2 pt-1">
                    ${isActive
                        ? '<span class="px-3 py-1 rounded-lg bg-gold-500 text-navy-900 font-extrabold">Dipakai di Kasir</span>'
                        : `<button onclick="setActiveQris('${esc(f.id)}')" class="px-3 py-1 rounded-lg bg-navy-900 text-white font-bold hover:bg-navy-800">Jadikan Aktif</button>`}
                    <button onclick="deleteQrisFile('${esc(f.id)}')" class="px-3 py-1 rounded-lg border border-rose-200 text-rose-600 font-bold hover:bg-rose-50"><i class="fa-solid fa-trash-can"></i> Hapus</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function renderQrisCart() {
    const img = document.getElementById('qris-image-preview');
    const empty = document.getElementById('qris-image-empty');
    const status = document.getElementById('qris-status');
    if (!img) return;
    const f = getActiveQris();
    if (!f) {
        img.classList.add('hidden'); empty.classList.remove('hidden');
        status.textContent = 'Unggah QRIS di menu Pengaturan.';
        return;
    }
    img.src = f.dataUrl;
    img.classList.remove('hidden'); empty.classList.add('hidden');
    status.textContent = f.payload ? 'Siap menagih nominal otomatis.' : 'Gambar statis: pelanggan input nominal sendiri.';
}

/* ---- Layar tagihan QRIS ---- */
function showQrisOverlay({ amount, file, customer }) {
    const hasAmount = amount != null;
    let src = file.dataUrl, dynamic = false;
    if (hasAmount && file.payload && typeof qrcode === 'function') {
        try {
            const dyn = makeDynamicPayload(file.payload, amount);
            if (dyn) { src = qrDataUrl(dyn); dynamic = true; }
        } catch (e) { /* jatuh ke gambar statis */ }
    }
    const img = document.getElementById('qb-img');
    img.src = src;
    img.style.imageRendering = dynamic ? 'pixelated' : 'auto';
    document.getElementById('qb-label').innerText = hasAmount ? 'Total Tagihan' : 'Scan QRIS Untuk Membayar';
    document.getElementById('qb-amount').innerText = hasAmount ? rupiah(amount) : 'QRIS';
    document.getElementById('qb-cust').innerText = hasAmount && customer ? `a.n. ${customer}` : '';
    document.getElementById('qb-note').innerText = !hasAmount ? 'Pelanggan memasukkan nominal sendiri.'
        : dynamic ? 'QR sudah berisi nominal. Pelanggan cukup scan lalu konfirmasi pembayaran.'
        : 'QR ini statis: minta pelanggan mengetik nominal sesuai tagihan di atas.';
    document.getElementById('qb-actions').classList.toggle('hidden', !hasAmount);
    document.getElementById('qris-bill').classList.remove('hidden');
    // fokus awal di "Kembali" (bukan "Pembayaran Diterima") agar Enter refleks tidak mengonfirmasi uang yang belum masuk
    setTimeout(() => { const b = document.getElementById(hasAmount ? 'qb-back' : 'qb-close'); if (b) b.focus(); }, 450);
}

function noQrisAlert() {
    alert('Belum ada file QRIS. Unggah dulu di menu Pengaturan.');
    switchTab('pengaturan');
}

function openQrisBill() {
    if (cart.length === 0) return alert('Keranjang kosong!');
    const { total } = getTotals();
    if (total <= 0) return processCheckout();
    const f = getActiveQris();
    if (!f) return noQrisAlert();
    showQrisOverlay({ amount: total, file: f, customer: document.getElementById('cart-customer').value.trim() });
}

function openQrisBig() {
    const f = getActiveQris();
    if (!f) return noQrisAlert();
    showQrisOverlay({ amount: null, file: f });
}

function previewQris(id) {
    const f = qrisFiles.find(q => q.id === id);
    if (f) showQrisOverlay({ amount: null, file: f });
}

function closeQrisBill() { document.getElementById('qris-bill').classList.add('hidden'); }

function confirmQrisPaid() {
    closeQrisBill();
    processCheckout();
}

/* =========================================================
   STOK & PERINGATAN
   ========================================================= */
function stockStatus(p) {
    const s = availableStock(p);
    if (s <= 0) return 'out';
    if (getMaterial(p)) return 'ok';          // layanan berbahan: peringatan ada di stok bahannya
    if (s <= p.minStock) return 'low';
    return 'ok';
}
function getLowStock() { return products.filter(p => stockStatus(p) !== 'ok'); }

function updateStockBadge() {
    const n = getLowStock().length;
    const badge = document.getElementById('low-badge');
    badge.textContent = n;
    badge.classList.toggle('hidden', n === 0);
    const bell = document.getElementById('bell-btn');
    bell.classList.toggle('text-rose-600', n > 0);
    renderNotifPanel();
}

function renderNotifPanel() {
    const list = document.getElementById('notif-list');
    const low = getLowStock().sort((a, b) => availableStock(a) - availableStock(b));
    if (!low.length) {
        list.innerHTML = `<p class="p-5 text-center text-xs text-slate-400"><i class="fa-solid fa-circle-check text-emerald-500 text-2xl block mb-2"></i>Semua stok aman</p>`;
        return;
    }
    list.innerHTML = low.map(p => {
        const out = availableStock(p) <= 0;
        return `<div class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${out ? 'bg-rose-50' : 'bg-amber-50/60'}">
            <div class="min-w-0"><p class="font-bold text-slate-800 truncate">${esc(p.name)}</p><p class="text-slate-500">${getMaterial(p) ? 'Bahan: ' + esc(getMaterial(p).name) : 'Batas peringatan: ' + p.minStock + ' ' + esc(p.unit)}</p></div>
            <span class="shrink-0 px-2 py-1 rounded-md font-extrabold ${out ? 'bg-rose-600 text-white' : 'bg-gold-500 text-navy-900'}">${out ? 'HABIS' : 'Sisa ' + availableStock(p)}</span>
        </div>`;
    }).join('');
}
function toggleNotifPanel() { document.getElementById('notif-panel').classList.toggle('hidden'); }

function updateNotifPermStatus() {
    const el = document.getElementById('notif-perm-status');
    if (!el) return;
    if (!('Notification' in window)) { el.textContent = 'Browser tidak mendukung.'; return; }
    el.textContent = { granted: '✓ Aktif', denied: 'Diblokir di browser', default: 'Belum diaktifkan' }[Notification.permission];
}

function requestNotifPermission() {
    if (!('Notification' in window)) return alert('Browser ini tidak mendukung notifikasi.');
    Notification.requestPermission().then(() => {
        updateNotifPermStatus();
        if (Notification.permission === 'granted') notify('Notifikasi browser aktif.', { type: 'success' });
    });
}

function browserNotify(title, body) {
    try {
        if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
    } catch (e) { /* abaikan */ }
}

/* =========================================================
   CHECKOUT & STRUK
   ========================================================= */
function newTrxId() {
    const d = new Date();
    const base = `TRX-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    let id = base, n = 1;
    while (transactions.some(t => t.id === id)) id = `${base}-${n++}`;
    return id;
}

function processCheckout() {
    if (cart.length === 0) return alert('Keranjang kosong!');
    for (const ci of cart) {
        if (!products.find(x => x.id === ci.id)) return alert(`Item "${ci.name}" sudah tidak ada di katalog. Hapus dari keranjang.`);
    }
    const sh = findShortage(cart);
    if (sh) return alert(`Stok "${sh.p.name}" tidak mencukupi! Sisa: ${sh.p.stock} ${sh.p.unit}, dibutuhkan: ${sh.need}.`);

    const { subtotal, discount, total } = getTotals();
    let paid = total, change = 0;
    if (paymentMethod === 'cash') {
        paid = parseFloat(document.getElementById('cart-pay-amount').value) || 0;
        if (paid < total) return alert(`Nominal bayar kurang! Total yang harus dibayar ${rupiah(total)}.`);
        change = paid - total;
    }

    // Bekukan HPP (harga pokok) saat transaksi, supaya laba lama tidak berubah ketika harga beli berubah
    const items = cart.map(ci => {
        const p = products.find(x => x.id === ci.id);
        const m = getMaterial(p);
        return { ...ci, cost: unitCost(p), matId: m ? m.id : '', matQty: m ? p.materialQty : 0 };
    });

    const before = new Map(products.map(p => [p.id, stockStatus(p)]));
    consumptionOf(cart).forEach((amt, id) => {
        const p = products.find(x => x.id === id);
        if (p) p.stock = Math.max(0, p.stock - amt);
    });
    const stockAlerts = [];
    products.forEach(p => {
        const now = stockStatus(p);
        if (now !== before.get(p.id) && now !== 'ok' && !getMaterial(p)) stockAlerts.push({ name: p.name, unit: p.unit, stock: availableStock(p), status: now });
    });

    const trx = {
        id: newTrxId(),
        timestamp: new Date().toISOString(),
        customer: document.getElementById('cart-customer').value.trim(),
        items, subtotal, discount, total, paid, change,
        method: paymentMethod
    };
    transactions.unshift(trx);
    saveProducts();
    saveTrx(trx);

    cart = [];
    document.getElementById('cart-discount').value = 0;
    document.getElementById('cart-pay-amount').value = '';
    document.getElementById('cart-customer').value = '';
    renderCart();
    renderPosCatalog();
    initPrintServicesSelect();
    updateStockBadge();

    toast(`Transaksi ${trx.id} berhasil`);
    stockAlerts.forEach(a => {
        const msg = a.status === 'out' ? `${a.name} HABIS. Segera restok!` : `${a.name} menipis, sisa ${a.stock} ${a.unit}.`;
        notify(msg, { type: a.status === 'out' ? 'danger' : 'warn', title: 'Peringatan Stok', duration: 9000 });
        browserNotify('Peringatan Stok PRINT INSYA', msg);
    });
    afterCheckoutReceipt(trx);
}
function buildReceipt(t) {
    const rows = t.items.map(i => `
        <div class="r-item">${esc(i.name)}</div>
        <div class="r-row"><span>${i.qty} x ${Number(i.price).toLocaleString('id-ID')}</span><span>${Number(i.qty * i.price).toLocaleString('id-ID')}</span></div>`).join('');
    const subtotal = t.subtotal ?? t.items.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = t.discount ?? Math.max(0, subtotal - t.total);
    const methodLabel = t.method === 'qris' ? 'QRIS' : 'TUNAI';
    return `
    <div class="receipt">
        <div class="r-center r-bold r-title">PRINT INSYA</div>
        <div class="r-center">Cetak Mudah, Hasil Rapi</div>
        <div class="r-line"></div>
        <div class="r-row"><span>No</span><span>${esc(t.id)}</span></div>
        <div class="r-row"><span>Tgl</span><span>${new Date(t.timestamp).toLocaleString('id-ID')}</span></div>
        ${t.customer ? `<div class="r-row"><span>Pelanggan</span><span>${esc(t.customer)}</span></div>` : ''}
        <div class="r-line"></div>
        ${rows}
        <div class="r-line"></div>
        <div class="r-row"><span>Subtotal</span><span>${subtotal.toLocaleString('id-ID')}</span></div>
        ${discount > 0 ? `<div class="r-row"><span>Diskon</span><span>-${discount.toLocaleString('id-ID')}</span></div>` : ''}
        <div class="r-row r-bold"><span>TOTAL</span><span>${t.total.toLocaleString('id-ID')}</span></div>
        <div class="r-row"><span>Bayar (${methodLabel})</span><span>${Number(t.paid ?? t.total).toLocaleString('id-ID')}</span></div>
        ${t.method === 'cash' ? `<div class="r-row"><span>Kembali</span><span>${Number(t.change ?? 0).toLocaleString('id-ID')}</span></div>` : ''}
        <div class="r-line"></div>
        <div class="r-center">Terima kasih atas kunjungan Anda</div>
    </div>`;
}

function printReceipt(t) {
    document.getElementById('print-area').innerHTML = buildReceipt(t);
    setTimeout(() => window.print(), 150);
}
function reprintReceipt(id) {
    const t = transactions.find(x => x.id === id);
    if (t) printReceipt(t);
}

/* =========================================================
   LAPORAN
   ========================================================= */
function getTodayTransactions() {
    const today = dateKey(new Date());
    return transactions.filter(t => dateKey(t.timestamp) === today);
}

function aggregateRows(rows) {
    const result = {};
    rows.forEach(({ i, rev, cogs, profit }) => {
        const cat = i.category || 'Lainnya';
        if (!result[cat]) result[cat] = { qty: 0, rev: 0, cogs: 0, profit: 0 };
        result[cat].qty += i.qty;
        result[cat].rev += rev;
        result[cat].cogs += cogs;
        result[cat].profit += profit;
    });
    return result;
}
function renderDailyReport() {
    const d = getTodayTransactions();
    const sum = list => list.reduce((s, t) => s + t.total, 0);
    const pl = calcPL(d, []);
    document.getElementById('daily-omset').innerText = rupiah(sum(d));
    document.getElementById('daily-count').innerText = `${d.length} Nota`;
    document.getElementById('daily-items').innerText = `${d.reduce((s, t) => s + t.items.reduce((a, i) => a + i.qty, 0), 0)} pcs`;
    document.getElementById('daily-cash').innerText = rupiah(sum(d.filter(t => t.method === 'cash')));
    document.getElementById('daily-qris').innerText = rupiah(sum(d.filter(t => t.method === 'qris')));
    const gp = document.getElementById('daily-profit');
    gp.innerText = rupiah(pl.gross);
    gp.className = 'text-2xl font-extrabold mt-1 ' + (pl.gross < 0 ? 'text-rose-600' : 'text-emerald-600');
}
/* ---- Audit: pencarian + tabel waktu ---- */
function getAuditRows() {
    const q = document.getElementById('audit-search').value.toLowerCase().trim();
    const { from, to } = parseRange();
    const rows = [];
    trxInRange(from, to).forEach(t => {
        const ratio = trxRatio(t);
        t.items.forEach(i => {
            const hay = [t.id, t.customer, i.name, i.category, t.method].join(' ').toLowerCase();
            if (q && !hay.includes(q)) return;
            const cost = Number(i.cost) || 0;
            const rev = i.price * i.qty * ratio;
            const cogs = cost * i.qty;
            rows.push({ t, i, rev, cogs, profit: rev - cogs, noCost: !(cost > 0) });
        });
    });
    return rows;
}
function resetAuditFilter() {
    document.getElementById('audit-search').value = '';
    document.getElementById('audit-from').value = '';
    document.getElementById('audit-to').value = '';
    renderAuditReport();
}

function renderAuditReport() {
    const { from, to } = parseRange();
    renderPL(calcPL(trxInRange(from, to), opexInRange(from, to)), from, to);

    const rows = getAuditRows();
    const audit = aggregateRows(rows);
    const cats = Object.keys(audit);
    const tot = cats.reduce((a, c) => ({ qty: a.qty + audit[c].qty, rev: a.rev + audit[c].rev, cogs: a.cogs + audit[c].cogs, profit: a.profit + audit[c].profit }), { qty: 0, rev: 0, cogs: 0, profit: 0 });
    const colorOf = v => v < 0 ? 'text-rose-600' : 'text-emerald-600';
    const mg = (p, r) => r > 0 ? (p / r * 100).toFixed(1) + '%' : '-';
    document.getElementById('audit-info').innerText = rows.length ? `${rows.length} baris` : '';

    document.getElementById('audit-category-table').innerHTML = cats.length ? cats.map(cat => `
        <tr>
            <td class="py-3 font-semibold text-slate-800">${catBadge(cat)}</td>
            <td class="py-3 text-center font-semibold text-slate-600">${audit[cat].qty} pcs</td>
            <td class="py-3 text-right">${rupiah(audit[cat].rev)}</td>
            <td class="py-3 text-right text-slate-500">${rupiah(audit[cat].cogs)}</td>
            <td class="py-3 text-right font-bold ${colorOf(audit[cat].profit)}">${rupiah(audit[cat].profit)}</td>
            <td class="py-3 text-right text-xs font-semibold ${colorOf(audit[cat].profit)}">${mg(audit[cat].profit, audit[cat].rev)}</td>
        </tr>`).join('') + `
        <tr class="bg-slate-50 font-extrabold">
            <td class="py-3 px-1">TOTAL</td><td class="py-3 text-center">${tot.qty} pcs</td>
            <td class="py-3 text-right">${rupiah(tot.rev)}</td><td class="py-3 text-right text-slate-500">${rupiah(tot.cogs)}</td>
            <td class="py-3 text-right ${colorOf(tot.profit)}">${rupiah(tot.profit)}</td><td class="py-3 text-right text-xs ${colorOf(tot.profit)}">${mg(tot.profit, tot.rev)}</td>
        </tr>`
        : `<tr><td colspan="6" class="py-4 text-center text-slate-400">Tidak ada data yang cocok.</td></tr>`;

    const shown = rows.slice(0, auditLimit);
    let html = shown.map(({ t, i, rev, cogs, profit, noCost }) => `
        <tr class="hover:bg-slate-50">
            <td class="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">${fmtDateTime(t.timestamp)}</td>
            <td class="py-2.5 px-4 text-xs font-bold text-navy-900 whitespace-nowrap">#${esc(t.id)}</td>
            <td class="py-2.5 px-4 text-xs">${esc(t.customer) || '-'}</td>
            <td class="py-2.5 px-4 font-semibold">${esc(i.name)}</td>
            <td class="py-2.5 px-4">${catBadge(i.category)}</td>
            <td class="py-2.5 px-4 text-center">${i.qty}</td>
            <td class="py-2.5 px-4 text-right">${rupiah(rev)}</td>
            <td class="py-2.5 px-4 text-right text-slate-500">${noCost ? '<span title="HPP belum diisi" class="text-amber-500">?</span> ' : ''}${rupiah(cogs)}</td>
            <td class="py-2.5 px-4 text-right font-bold ${profit < 0 ? 'text-rose-600' : 'text-emerald-600'}">${rupiah(profit)}</td>
        </tr>`).join('');
    if (rows.length > shown.length) {
        html += `<tr><td colspan="9" class="py-3 text-center"><button onclick="auditLimit+=300;renderAuditReport()" class="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy-900">Tampilkan lebih banyak (${shown.length} dari ${rows.length})</button></td></tr>`;
    }
    document.getElementById('audit-detail-table').innerHTML = rows.length ? html
        : `<tr><td colspan="9" class="py-6 text-center text-slate-400">${transactions.length ? 'Tidak ada data yang cocok dengan pencarian.' : 'Belum ada data transaksi untuk diaudit.'}</td></tr>`;
}
/* ---- WhatsApp ---- */
function openWhatsApp(msg, number) { window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`, '_blank'); }

function sendDailyReportToWA() {
    const num = getSelectedWaNumber();
    if (!num) return alert('Belum ada nomor WhatsApp tersimpan. Tambahkan di menu Pengaturan.');
    const d = getTodayTransactions();
    const pl = calcPL(d, []);
    const items = d.reduce((s, t) => s + t.items.reduce((a, i) => a + i.qty, 0), 0);
    openWhatsApp(`*LAPORAN HARIAN PRINT INSYA*\nTanggal: ${new Date().toLocaleDateString('id-ID')}\nTotal Omset: ${rupiah(pl.revenue)}\nHPP (modal barang terjual): ${rupiah(pl.cogs)}\n*Laba Kotor: ${rupiah(pl.gross)}*\nTotal Transaksi: ${d.length} Nota\nItem Terjual: ${items} pcs`, num);
}
function sendAuditReportToWA() {
    const num = getSelectedWaNumber();
    if (!num) return alert('Belum ada nomor WhatsApp tersimpan. Tambahkan di menu Pengaturan.');
    const { from, to } = parseRange();
    const pl = calcPL(trxInRange(from, to), opexInRange(from, to));
    if (!pl.count && !pl.opexTotal) return alert('Belum ada data audit untuk dikirim!');
    const audit = aggregateRows(getAuditRows());
    const details = Object.keys(audit).map(c => `• *${c}*: ${audit[c].qty} pcs, omset ${rupiah(audit[c].rev)}, laba ${rupiah(audit[c].profit)}`).join('\n');
    const periode = (from || to) ? `Periode: ${from || '...'} s/d ${to || '...'}\n` : 'Periode: Semua waktu\n';
    const hasil = pl.net > 0 ? 'LABA BERSIH' : pl.net < 0 ? 'RUGI BERSIH' : 'IMPAS';
    openWhatsApp(`*LAPORAN LABA RUGI PRINT INSYA*\n${periode}\nPendapatan: ${rupiah(pl.revenue)}\nHPP: ${rupiah(pl.cogs)}\nLaba Kotor: ${rupiah(pl.gross)} (${pl.margin.toFixed(1)}%)\nBiaya Operasional: ${rupiah(pl.opexTotal)}\n*${hasil}: ${rupiah(pl.net)}*\n\n*Rincian Per Kategori:*\n${details}`, num);
}
/* ---- Pengaturan WA ---- */
function formatWa(num) {
    if (!num) return '';
    return '+' + num.replace(/^(\d{2})(\d{3,4})(\d{3,4})(\d*)$/, (m, a, b, c, d) => [a, b, c, d].filter(Boolean).join(' '));
}
function saveWaList() { saveJSON('insya_wa_list', waList); localStorage.setItem('insya_wa_selected', waSelectedId || ''); cloudPushWa(); }
function getSelectedWaNumber() {
    const w = waList.find(x => x.id === waSelectedId) || waList[0];
    return w ? w.number : '';
}
function onWaSelectChange(sel) {
    waSelectedId = sel.value;
    saveWaList();
    fillWaSelects();
}
function fillWaSelects() {
    ['wa-select-harian', 'wa-select-audit'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (!waList.length) {
            el.innerHTML = '<option value="">Belum ada nomor tersimpan</option>';
            el.disabled = true;
            return;
        }
        el.disabled = false;
        const cur = waList.find(x => x.id === waSelectedId) || waList[0];
        el.innerHTML = waList.map(w => `<option value="${esc(w.id)}" ${w.id === cur.id ? 'selected' : ''}>${esc(w.label)} · ${esc(formatWa(w.number))}</option>`).join('');
    });
}
function renderWaSaved() {
    const box = document.getElementById('wa-list');
    if (!box) return;
    box.innerHTML = waList.length ? waList.map(w => `
        <div class="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
            <div class="text-sm min-w-0"><p class="font-extrabold text-slate-800 truncate">${esc(w.label)}</p><p class="text-xs text-slate-600">${esc(formatWa(w.number))}</p></div>
            <button onclick="deleteWaNumber('${esc(w.id)}')" class="shrink-0 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200"><i class="fa-solid fa-trash-can"></i> Hapus</button>
        </div>`).join('')
        : '<p class="text-xs text-slate-400">Belum ada nomor tersimpan.</p>';
    fillWaSelects();
}
function saveWaNumber() {
    const label = document.getElementById('setting-wa-name').value.trim();
    let num = document.getElementById('setting-wa-no').value.replace(/\D/g, '');
    if (num.startsWith('0')) num = '62' + num.slice(1);
    if (num.length < 9) return alert('Nomor WhatsApp tidak valid.');
    if (waList.some(w => w.number === num)) return alert('Nomor ini sudah tersimpan.');
    const w = { id: 'w-' + Date.now(), label: label || 'Nomor ' + (waList.length + 1), number: num };
    waList.push(w);
    waSelectedId = w.id;
    saveWaList();
    document.getElementById('setting-wa-name').value = '';
    document.getElementById('setting-wa-no').value = '';
    renderWaSaved();
    toast('Nomor WhatsApp tersimpan');
}
function deleteWaNumber(id) {
    const w = waList.find(x => x.id === id);
    if (!w || !confirm(`Hapus nomor "${w.label}"?`)) return;
    waList = waList.filter(x => x.id !== id);
    if (waSelectedId === id) waSelectedId = waList[0] ? waList[0].id : '';
    saveWaList();
    renderWaSaved();
}
/* =========================================================
   RIWAYAT + HAPUS TRANSAKSI
   ========================================================= */
function renderHistory() {
    const tbody = document.getElementById('history-table-body');
    if (transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada riwayat transaksi</td></tr>`;
        return;
    }
    const shown = transactions.slice(0, historyLimit);
    let html = shown.map(t => `
        <tr class="hover:bg-slate-50">
            <td class="py-3 px-4 font-bold text-navy-900">#${esc(t.id)}</td>
            <td class="py-3 px-4 text-xs text-slate-500">${fmtDateTime(t.timestamp)}</td>
            <td class="py-3 px-4 text-xs text-slate-600">${esc(t.customer) || '-'}</td>
            <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-md text-[11px] font-bold ${t.method === 'qris' ? 'bg-gold-500 text-navy-900' : 'bg-navy-900 text-white'}">${esc(String(t.method).toUpperCase())}</span></td>
            <td class="py-3 px-4 text-right font-bold text-slate-800">${rupiah(t.total)}</td>
            <td class="py-3 px-4 text-center whitespace-nowrap">
                <button onclick="reprintReceipt('${esc(t.id)}')" title="Cetak ulang struk" class="p-1.5 text-navy-800 hover:bg-slate-100 rounded"><i class="fa-solid fa-print"></i></button>
                <button onclick="askDeleteTransaction('${esc(t.id)}')" title="Hapus transaksi" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        </tr>`).join('');
    if (transactions.length > shown.length) {
        html += `<tr><td colspan="6" class="py-3 text-center"><button onclick="historyLimit+=200;renderHistory()" class="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-navy-900">Tampilkan lebih banyak (${shown.length} dari ${transactions.length})</button></td></tr>`;
    }
    tbody.innerHTML = html;
}
function askDeleteTransaction(id) {
    const t = transactions.find(x => x.id === id);
    if (!t) return;
    pendingDeleteTrx = id;
    document.getElementById('del-trx-info').innerHTML = `
        <p><b>#${esc(t.id)}</b> · ${fmtDateTime(t.timestamp)}</p>
        <p>${t.items.map(i => `${esc(i.name)} ×${i.qty}`).join(', ')}</p>
        <p class="font-extrabold text-navy-900">${rupiah(t.total)} (${esc(String(t.method).toUpperCase())})</p>`;
    document.getElementById('del-restore-stock').checked = true;
    document.getElementById('delete-trx-modal').classList.remove('hidden');
    setTimeout(() => { const b = document.getElementById('del-cancel'); if (b) b.focus(); }, 60);   // fokus awal di Batal (aman)
}
function closeDeleteTrxModal() {
    pendingDeleteTrx = null;
    document.getElementById('delete-trx-modal').classList.add('hidden');
}
function confirmDeleteTransaction() {
    const t = transactions.find(x => x.id === pendingDeleteTrx);
    if (!t) return closeDeleteTrxModal();
    if (document.getElementById('del-restore-stock').checked) {
        t.items.forEach(i => {
            if (i.matId) {
                const m = products.find(x => x.id === i.matId);
                if (m) m.stock += i.qty * (i.matQty || 1);
            } else {
                const p = products.find(x => x.id === i.id);
                if (p) p.stock += i.qty;
            }
        });
        saveProducts();
    }
    trxLog.push({
        id: t.id, trxAt: t.timestamp, deletedAt: new Date().toISOString(),
        by: (typeof auth !== 'undefined' && auth && auth.currentUser && auth.currentUser.email) || '-',
        customer: t.customer || '', method: t.method, total: t.total,
        items: t.items.map(i => `${i.name} ×${i.qty}`).join(', '),
        restored: !!document.getElementById('del-restore-stock').checked
    });
    kvSet('trx_deleted', trxLog);
    transactions = transactions.filter(x => x.id !== t.id);
    removeTrx(t.id);
    closeDeleteTrxModal();
    renderHistory();
    renderPosCatalog();
    initPrintServicesSelect();
    updateStockBadge();
    toast(`Transaksi ${t.id} dihapus`);
}
/* =========================================================
   KELOLA PRODUK
   ========================================================= */
function renderProductsTable() {
    // Ringkasan nilai
    const inv = products.reduce((s, p) => getMaterial(p) ? s : s + Math.max(0, p.stock) * ownUnitCost(p), 0);
    const sale = products.reduce((s, p) => isService(p) ? s : s + Math.max(0, p.stock) * p.price, 0);
    const noCost = products.filter(p => !(unitCost(p) > 0) && !isService(p)).length;
    document.getElementById('prod-inv-value').innerText = rupiah(inv);
    document.getElementById('prod-sale-value').innerText = rupiah(sale);
    document.getElementById('prod-nocost').innerText = `${noCost} item`;

    const tbody = document.getElementById('products-table-body');
    if (products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-slate-400 text-xs">Katalog kosong. Klik "+ Tambah Item".</td></tr>`;
        return;
    }
    tbody.innerHTML = products.map(item => {
        const st = stockStatus(item);
        const m = getMaterial(item);
        const cost = unitCost(item);
        const profit = item.price - cost;
        const margin = item.price > 0 ? profit / item.price * 100 : 0;
        const profitHtml = cost > 0
            ? `<span class="font-bold ${profit < 0 ? 'text-rose-600' : 'text-emerald-600'}">${rupiah(profit)}</span> <span class="text-[10px] text-slate-400">(${margin.toFixed(0)}%)</span>${profit < 0 ? ' <span class="text-[10px] font-extrabold text-rose-600">RUGI</span>' : ''}`
            : '<span class="text-[11px] text-amber-600 font-semibold">isi HPP</span>';
        return `
        <tr class="hover:bg-slate-50 ${st === 'out' ? 'bg-rose-50/60' : st === 'low' ? 'bg-amber-50/60' : ''}">
            <td class="py-3 px-4 font-bold text-slate-800">
                ${esc(item.name)}
                ${st === 'low' ? '<span class="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[10px] rounded font-semibold"><i class="fa-solid fa-triangle-exclamation"></i> Menipis</span>' : ''}
                ${st === 'out' ? '<span class="ml-2 px-1.5 py-0.5 bg-rose-600 text-white text-[10px] rounded font-semibold">HABIS</span>' : ''}
                ${m ? `<span class="block text-[10px] font-medium text-slate-400">memakai ${item.materialQty} ${esc(m.unit)} ${esc(m.name)}</span>` : ''}
            </td>
            <td class="py-3 px-4">${catBadge(item.category)}</td>
            <td class="py-3 px-4 font-bold text-navy-900">${rupiah(item.price)}</td>
            <td class="py-3 px-4 text-slate-600">${cost > 0 ? rupiah(cost) : '-'}</td>
            <td class="py-3 px-4 text-xs">${profitHtml}</td>
            <td class="py-3 px-4 text-center font-bold ${st !== 'ok' ? 'text-amber-600' : 'text-slate-700'}">${availableStock(item)} ${esc(item.unit)}</td>
            <td class="py-3 px-4 text-center text-xs text-slate-500">${m ? '-' : item.minStock + ' ' + esc(item.unit)}</td>
            <td class="py-3 px-4 text-center whitespace-nowrap">
                ${m ? '' : `<button onclick="openRestockModal('${esc(item.id)}')" title="Beli / tambah stok" class="p-1 text-emerald-700 hover:bg-emerald-50 rounded"><i class="fa-solid fa-cart-plus"></i></button>`}
                <button onclick="openProductModal('${esc(item.id)}')" title="Edit" class="p-1 text-navy-800 hover:bg-slate-100 rounded"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="deleteProduct('${esc(item.id)}')" title="Hapus" class="p-1 text-rose-600 hover:bg-rose-50 rounded"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        </tr>`;
    }).join('');
}
function refreshAfterProductChange() {
    saveProducts();
    syncCartWithProducts();
    renderProductsTable();
    renderPosCatalog();
    initPrintServicesSelect();
    renderCart();
    updateStockBadge();
}
function deleteProduct(id) {
    const p = products.find(x => x.id === id);
    if (!p || !confirm(`Hapus "${p.name}" dari katalog?`)) return;
    products = products.filter(x => x.id !== id);
    cloudDeleteDoc('products', id);
    refreshAfterProductChange();
}

function fillMaterialOptions(selfId, selected) {
    const sel = document.getElementById('prod-material');
    const goods = products.filter(p => !isService(p) && p.id !== selfId && !getMaterial(p));
    sel.innerHTML = '<option value="">- Tidak memakai bahan -</option>' +
        goods.map(p => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.name)} (${esc(p.unit)})</option>`).join('');
}

function openProductModal(id) {
    document.getElementById('product-form').reset();
    document.getElementById('prod-id').value = '';
    document.getElementById('modal-product-title').innerText = 'Tambah Item Baru';
    const p = id ? products.find(x => x.id === id) : null;
    fillMaterialOptions(p ? p.id : '', p ? p.materialId : '');
    if (p) {
        document.getElementById('modal-product-title').innerText = 'Edit Item';
        document.getElementById('prod-id').value = p.id;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-category').value = p.category;
        document.getElementById('prod-price').value = p.price;
        document.getElementById('prod-unit').value = p.unit;
        document.getElementById('prod-stock').value = p.stock;
        document.getElementById('prod-min-stock').value = p.minStock;
        document.getElementById('prod-buy-price').value = p.buyPrice || '';
        document.getElementById('prod-buy-unit').value = p.buyUnit || '';
        document.getElementById('prod-buy-qty').value = p.buyQty || 1;
        document.getElementById('prod-extra-cost').value = p.extraCost || 0;
        document.getElementById('prod-material-qty').value = p.materialQty || 1;
    }
    updateProductPreview();
    document.getElementById('product-modal').classList.remove('hidden');
    document.getElementById('prod-name').focus();
}
function closeProductModal() { document.getElementById('product-modal').classList.add('hidden'); }

function readProductForm() {
    const num = (id, def = 0) => { const v = parseFloat(document.getElementById(id).value); return isNaN(v) ? def : v; };
    return {
        name: document.getElementById('prod-name').value.trim(),
        category: document.getElementById('prod-category').value,
        price: Math.max(0, num('prod-price')),
        unit: document.getElementById('prod-unit').value.trim(),
        stock: Math.max(0, Math.round(num('prod-stock'))),
        minStock: Math.max(0, Math.round(num('prod-min-stock'))),
        buyPrice: Math.max(0, num('prod-buy-price')),
        buyUnit: document.getElementById('prod-buy-unit').value.trim(),
        buyQty: Math.max(1, num('prod-buy-qty', 1)),
        extraCost: Math.max(0, num('prod-extra-cost')),
        materialId: document.getElementById('prod-material').value,
        materialQty: Math.max(0, num('prod-material-qty', 1))
    };
}

function updateProductPreview() {
    const d = readProductForm();
    const el = document.getElementById('prod-preview');
    const own = d.buyPrice > 0 ? d.buyPrice / d.buyQty : 0;
    const mat = d.materialId ? products.find(p => p.id === d.materialId) : null;
    const matCost = mat && d.materialQty > 0 ? ownUnitCost(mat) * d.materialQty : 0;
    const cost = own + d.extraCost + matCost;
    const unit = d.unit || 'satuan';
    document.getElementById('prod-unit-hint').innerText = unit;

    if (!(cost > 0)) {
        el.innerHTML = '<span class="text-slate-500">Isi harga beli agar modal &amp; laba per satuan terhitung otomatis.</span>';
    } else {
        const profit = d.price - cost;
        const margin = d.price > 0 ? profit / d.price * 100 : 0;
        const parts = [];
        if (own > 0) parts.push(`beli ${rupiah(own)}`);
        if (matCost > 0) parts.push(`bahan ${rupiah(matCost)}`);
        if (d.extraCost > 0) parts.push(`tambahan ${rupiah(d.extraCost)}`);
        el.innerHTML = `<p>Modal (HPP) per ${esc(unit)}: <b>${rupiah(cost)}</b> <span class="text-slate-400">(${parts.join(' + ')})</span></p>
            <p>Laba per ${esc(unit)}: <b class="${profit < 0 ? 'text-rose-600' : 'text-emerald-600'}">${rupiah(profit)} (${margin.toFixed(1)}%)</b>${profit < 0 ? ' <b class="text-rose-600">- RUGI, harga jual di bawah modal!</b>' : ''}</p>`;
    }

    // Opsi catat stok awal sebagai pembelian (hanya item baru)
    const isNew = !document.getElementById('prod-id').value;
    const amount = Math.round(d.stock * own);
    const wrap = document.getElementById('prod-log-wrap');
    const show = isNew && amount > 0 && !mat;
    wrap.classList.toggle('hidden', !show);
    if (show) document.getElementById('prod-log-text').innerHTML = `Catat stok awal (<b>${rupiah(amount)}</b>) sebagai pembelian di menu <b>Modal</b>`;
}

function handleProductSubmit(e) {
    e.preventDefault();
    const data = readProductForm();
    if (!data.name || !data.unit) return alert('Nama dan satuan wajib diisi.');
    if (data.materialId && !(data.materialQty > 0)) return alert('Isi jumlah bahan yang terpakai per 1 satuan.');

    const editId = document.getElementById('prod-id').value;
    const existing = editId ? products.find(p => p.id === editId) : null;
    let item;
    if (existing) { Object.assign(existing, data); item = existing; }
    else {
        item = { id: 'p-' + Date.now(), ...data };
        products.push(item);
        const own = data.buyPrice > 0 ? data.buyPrice / data.buyQty : 0;
        const amount = Math.round(data.stock * own);
        if (document.getElementById('prod-log-purchase').checked && amount > 0 && !data.materialId) {
            capital.push({
                id: 'c-' + Date.now(), date: dateKey(new Date()), type: 'keluar', category: 'Beli Stok Barang',
                note: `Stok awal ${data.stock} ${data.unit} ${data.name}`, amount, auto: true, productId: item.id, wallet: 'laci', createdAt: new Date().toISOString()
            });
            saveCapital();
        }
    }
    closeProductModal();
    refreshAfterProductChange();
    toast(existing ? 'Item diperbarui' : 'Item ditambahkan');
    if (stockStatus(item) !== 'ok') {
        notify(`${item.name}: stok ${availableStock(item) <= 0 ? 'habis' : 'menipis (' + availableStock(item) + ')'}.`, { type: 'warn', title: 'Peringatan Stok', duration: 6000 });
    }
}
/* =========================================================
   MODAL USAHA
   ========================================================= */
function saveCapital() { if (typeof stampChanged === 'function') stampChanged('capital', capital); const r = kvSet('capital', capital); cloudPushCapital(); return r; }

function renderCapital() {
    const masuk = capital.filter(c => c.type === 'masuk');
    const keluar = capital.filter(c => c.type === 'keluar');
    const sum = l => l.reduce((s, c) => s + c.amount, 0);
    const inT = sum(masuk), outT = sum(keluar);
    const sales = transactions.reduce((s, t) => s + t.total, 0);
    const cash = inT + sales - outT;
    const inventory = products.reduce((s, p) => getMaterial(p) ? s : s + Math.max(0, p.stock) * ownUnitCost(p), 0);
    const pl = calcPL(transactions, opexInRange('', ''));
    const payback = inT > 0 ? Math.max(0, pl.net) / inT * 100 : 0;

    document.getElementById('cap-in').innerText = rupiah(inT);
    document.getElementById('cap-sales').innerText = rupiah(sales);
    document.getElementById('cap-out').innerText = rupiah(outT);
    const cashEl = document.getElementById('cap-cash');
    cashEl.innerText = rupiah(cash);
    cashEl.className = 'text-3xl font-extrabold mt-1 ' + (cash < 0 ? 'text-rose-600' : 'text-navy-900');
    document.getElementById('cap-inv').innerText = rupiah(inventory);
    const netEl = document.getElementById('cap-net');
    netEl.innerText = rupiah(pl.net);
    netEl.className = 'text-2xl font-extrabold mt-1 ' + (pl.net < 0 ? 'text-rose-600' : 'text-emerald-600');
    document.getElementById('cap-payback-text').innerText = inT > 0 ? `Balik modal ${payback.toFixed(1)}% dari modal masuk` : 'Catat modal masuk untuk melihat balik modal';
    document.getElementById('cap-payback-bar').style.width = Math.min(100, payback) + '%';

    const breakdown = (list, total, color) => {
        const by = {};
        list.forEach(c => { by[c.category] = (by[c.category] || 0) + c.amount; });
        const keys = Object.keys(by).sort((a, b) => by[b] - by[a]);
        if (!keys.length) return '<p class="text-xs text-slate-400">Belum ada data.</p>';
        return keys.map(k => {
            const pct = total ? Math.round(by[k] / total * 100) : 0;
            return `<div><div class="flex justify-between"><span class="font-semibold text-slate-700">${esc(k)}</span><span class="font-bold text-navy-900">${rupiah(by[k])} <span class="text-xs text-slate-400">(${pct}%)</span></span></div>
                <div class="h-2 bg-slate-100 rounded-full mt-1 overflow-hidden"><div class="h-full ${color} rounded-full" style="width:${pct}%"></div></div></div>`;
        }).join('');
    };
    document.getElementById('cap-sources').innerHTML = breakdown(masuk, inT, 'bg-emerald-500');
    document.getElementById('cap-uses').innerHTML = breakdown(keluar, outT, 'bg-rose-500');

    const tbody = document.getElementById('cap-table-body');
    const sorted = [...capital].sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
    tbody.innerHTML = sorted.length ? sorted.map(c => `
        <tr class="hover:bg-slate-50">
            <td class="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">${new Date(c.date + 'T00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
            <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-md text-[11px] font-bold ${c.type === 'masuk' ? 'bg-emerald-100 text-emerald-700' : c.type === 'transfer' ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'}">${c.type === 'masuk' ? 'Modal Masuk' : c.type === 'transfer' ? 'Pindah Dana' : 'Pengeluaran'}</span></td>
            <td class="py-3 px-4 font-semibold">${esc(c.type === 'transfer' ? (WALLET_LABEL[c.from === 'rekening' ? 'rekening' : 'laci'] + ' → ' + WALLET_LABEL[c.to === 'laci' ? 'laci' : 'rekening']) : c.category)}${c.type !== 'transfer' ? ` <span class="ml-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-bold">${esc(WALLET_LABEL[walletOf(c)])}${c.wallet ? '' : '*'}</span>` : ''}${c.auto ? ' <span class="ml-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-bold">dari Barang &amp; Stok</span>' : ''}</td>
            <td class="py-3 px-4 text-xs text-slate-600">${esc(c.note) || '-'}</td>
            <td class="py-3 px-4 text-right font-bold ${c.type === 'masuk' ? 'text-emerald-600' : c.type === 'transfer' ? 'text-sky-700' : 'text-rose-600'}">${c.type === 'masuk' ? '+' : c.type === 'transfer' ? '⇄' : '−'} ${rupiah(c.amount)}</td>
            <td class="py-3 px-4 text-center"><button onclick="deleteCapital('${esc(c.id)}')" title="Hapus" class="p-1 text-rose-600 hover:bg-rose-50 rounded"><i class="fa-solid fa-trash-can"></i></button></td>
        </tr>`).join('')
        : `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada catatan modal. Klik "+ Catat Modal".</td></tr>`;
}
function fillCapitalCategories() {
    const type = document.getElementById('cap-type').value;
    const list = type === 'masuk' ? CAPITAL_SOURCES : type === 'keluar' ? CAPITAL_USES : ['Pindah Dana'];
    document.getElementById('cap-cat-label').innerText = type === 'masuk' ? 'Asal Modal' : type === 'keluar' ? 'Dipakai Untuk' : 'Jenis';
    document.getElementById('cap-category').innerHTML = list.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    const tr = type === 'transfer';
    document.getElementById('cap-wallet-wrap').classList.toggle('hidden', tr);
    document.getElementById('cap-transfer-wrap').classList.toggle('hidden', !tr);
    document.getElementById('cap-wallet-label').innerText = type === 'masuk' ? 'Uang masuk ke mana?' : 'Dibayar dari mana?';
}

function openCapitalModal() {
    document.getElementById('capital-form').reset();
    document.getElementById('cap-date').value = dateKey(new Date());
    fillCapitalCategories();
    document.getElementById('capital-modal').classList.remove('hidden');
    setTimeout(() => { const b = document.getElementById('cap-type'); if (b) b.focus(); }, 60);
}
function closeCapitalModal() { document.getElementById('capital-modal').classList.add('hidden'); }

function handleCapitalSubmit(e) {
    e.preventDefault();
    const amount = Math.round(parseFloat(document.getElementById('cap-amount').value) || 0);
    if (amount <= 0) return alert('Nominal harus lebih dari 0.');
    const type = document.getElementById('cap-type').value;
    const entry = {
        id: 'c-' + Date.now(),
        date: document.getElementById('cap-date').value || dateKey(new Date()),
        type,
        category: document.getElementById('cap-category').value,
        note: document.getElementById('cap-note').value.trim(),
        amount,
        createdAt: new Date().toISOString()
    };
    if (type === 'transfer') {
        entry.from = document.getElementById('cap-from').value;
        entry.to = document.getElementById('cap-to').value;
        if (entry.from === entry.to) return alert('Asal dan tujuan pindah dana tidak boleh sama.');
    } else {
        entry.wallet = document.getElementById('cap-wallet').value;
    }
    capital.push(entry);
    saveCapital();
    closeCapitalModal();
    renderCapital();
    toast('Catatan modal tersimpan');
}

function deleteCapital(id) {
    const c = capital.find(x => x.id === id);
    if (!c) return;
    const extra = c.auto ? '\n\nCatatan ini dibuat otomatis dari pembelian stok. Menghapusnya TIDAK mengurangi stok barang.' : '';
    if (!confirm(`Hapus catatan "${c.category}" sebesar ${rupiah(c.amount)}?${extra}`)) return;
    capital = capital.filter(x => x.id !== id);
    cloudDeleteDoc('capital', id);
    saveCapital();
    renderCapital();
}

/* =========================================================
   HPP, LABA RUGI, STOK BAHAN
   ========================================================= */
// Bahan yang dipakai layanan (mis. Print memakai Kertas A4 x1 per lembar)
function getMaterial(p) {
    if (!p || !p.materialId || !(p.materialQty > 0)) return null;
    return products.find(x => x.id === p.materialId && x.id !== p.id) || null;
}
// Stok yang bisa dijual: dari stok sendiri, atau dari stok bahan bila layanan berbahan
function availableStock(p) {
    const m = getMaterial(p);
    return m ? Math.floor(Math.max(0, m.stock) / p.materialQty) : p.stock;
}
// Harga beli per satuan jual (harga kemasan / isi kemasan)
function ownUnitCost(p) { return p.buyPrice > 0 && p.buyQty > 0 ? p.buyPrice / p.buyQty : 0; }
// HPP per satuan jual = harga beli + biaya tambahan + bahan terpakai
function unitCost(p) {
    const m = getMaterial(p);
    return ownUnitCost(p) + (Number(p.extraCost) || 0) + (m ? ownUnitCost(m) * p.materialQty : 0);
}
function consumptionOf(items) {
    const need = new Map();
    items.forEach(ci => {
        const p = products.find(x => x.id === ci.id);
        if (!p) return;
        const m = getMaterial(p);
        const target = m ? m.id : p.id;
        const amt = m ? ci.qty * p.materialQty : ci.qty;
        need.set(target, (need.get(target) || 0) + amt);
    });
    return need;
}
function findShortage(items) {
    for (const [id, amt] of consumptionOf(items)) {
        const p = products.find(x => x.id === id);
        if (p && p.stock < amt) return { p, need: amt };
    }
    return null;
}

function parseRange() { return { from: document.getElementById('audit-from').value, to: document.getElementById('audit-to').value }; }
function trxInRange(from, to) {
    return transactions.filter(t => { const dk = dateKey(t.timestamp); return !(from && dk < from) && !(to && dk > to); });
}
function opexInRange(from, to) {
    return capital.filter(c => c.type === 'keluar' && EXPENSE_CATS.includes(c.category) && !(from && c.date < from) && !(to && c.date > to));
}
// Diskon dibagi rata ke semua baris nota agar pendapatan per baris = setelah diskon
function trxRatio(t) {
    const sub = t.items.reduce((s, i) => s + i.price * i.qty, 0);
    return sub > 0 ? t.total / sub : 1;
}
function calcPL(trxList, opexList) {
    let revenue = 0, discount = 0, cogs = 0, noCost = 0;
    trxList.forEach(t => {
        revenue += t.total;
        discount += Number(t.discount) || 0;
        t.items.forEach(i => {
            const c = Number(i.cost) || 0;
            cogs += c * i.qty;
            if (!(c > 0)) noCost += 1;
        });
    });
    const gross = revenue - cogs;
    const byCat = {};
    let opexTotal = 0;
    opexList.forEach(c => { byCat[c.category] = (byCat[c.category] || 0) + c.amount; opexTotal += c.amount; });
    return { revenue, discount, cogs, gross, margin: revenue > 0 ? gross / revenue * 100 : 0, opexTotal, byCat, net: gross - opexTotal, noCost, count: trxList.length };
}

function renderPL(pl, from, to) {
    document.getElementById('pl-periode').innerText = (from || to) ? `${from || 'awal'} s/d ${to || 'sekarang'}` : 'Semua waktu';
    const status = document.getElementById('pl-status');
    const net = document.getElementById('pl-net');
    const empty = !pl.count && !pl.opexTotal;
    const kind = empty ? ['BELUM ADA DATA', 'bg-slate-500 text-white', 'text-white']
        : pl.net > 0 ? ['LABA', 'bg-emerald-500 text-white', 'text-emerald-300']
        : pl.net < 0 ? ['RUGI', 'bg-rose-600 text-white', 'text-rose-300']
        : ['IMPAS', 'bg-gold-500 text-navy-900', 'text-gold-400'];
    status.innerText = kind[0];
    status.className = 'inline-block px-3 py-1 rounded-lg text-xs font-extrabold ' + kind[1];
    net.innerText = rupiah(pl.net);
    net.className = 'wordmark normal-case text-5xl mt-1 ' + kind[2];

    const row = (label, val, cls = '', sub = '') => `<div class="flex justify-between items-baseline py-2 border-b border-slate-100 ${cls}"><span>${label}${sub ? `<span class="block text-[11px] font-normal text-slate-400">${sub}</span>` : ''}</span><span class="font-bold">${val}</span></div>`;
    const opexRows = Object.keys(pl.byCat).map(k => `<div class="flex justify-between py-1 pl-4 text-xs text-slate-500"><span>${esc(k)}</span><span>${rupiah(pl.byCat[k])}</span></div>`).join('');
    document.getElementById('pl-body').innerHTML = `
        ${row('Pendapatan Penjualan', rupiah(pl.revenue), '', pl.discount > 0 ? `sudah dikurangi diskon ${rupiah(pl.discount)}` : `${pl.count} nota`)}
        ${row('(−) HPP / Modal Barang Terjual', rupiah(pl.cogs), 'text-slate-600')}
        ${row('LABA KOTOR', `${rupiah(pl.gross)} <span class="text-xs font-semibold text-slate-400">(${pl.margin.toFixed(1)}%)</span>`, 'font-extrabold ' + (pl.gross < 0 ? 'text-rose-600' : 'text-emerald-600'))}
        ${row('(−) Biaya Operasional', rupiah(pl.opexTotal), 'text-slate-600', 'sewa, listrik, gaji, dan lain-lain dari menu Modal')}
        ${opexRows}
        <div class="flex justify-between items-baseline pt-3 text-base font-extrabold ${pl.net < 0 ? 'text-rose-600' : 'text-navy-900'}"><span>${pl.net < 0 ? 'RUGI BERSIH' : 'LABA BERSIH'}</span><span>${rupiah(pl.net)}</span></div>
        ${pl.noCost ? `<p class="mt-3 text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-2.5"><i class="fa-solid fa-triangle-exclamation"></i> ${pl.noCost} baris penjualan belum punya HPP (dihitung Rp 0), jadi laba bisa terlalu besar. Isi harga beli di menu <b>Barang &amp; Jasa</b>.</p>` : ''}
        <p class="mt-3 text-[11px] text-slate-400">Pembelian stok tidak langsung dihitung biaya: baru menjadi HPP saat barangnya terjual. Pembelian peralatan dan prive tidak mengurangi laba.</p>`;
}

/* =========================================================
   BELI / TAMBAH STOK (restok)
   ========================================================= */
function openRestockModal(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    document.getElementById('restock-form').reset();
    document.getElementById('rs-id').value = p.id;
    document.getElementById('rs-name').innerText = p.name;
    const pack = p.buyQty > 1 ? (p.buyUnit || 'kemasan') : p.unit;
    document.getElementById('rs-qty-label').innerText = `Jumlah dibeli (${pack})`;
    document.getElementById('rs-price-label').innerText = `Harga beli per ${pack} (Rp)`;
    document.getElementById('rs-qty').value = 1;
    document.getElementById('rs-price').value = p.buyPrice > 0 ? p.buyPrice : '';
    updateRestockPreview();
    document.getElementById('restock-modal').classList.remove('hidden');
    document.getElementById('rs-qty').focus();
}
function closeRestockModal() { document.getElementById('restock-modal').classList.add('hidden'); }

function calcRestock() {
    const p = products.find(x => x.id === document.getElementById('rs-id').value);
    if (!p) return null;
    const n = parseFloat(document.getElementById('rs-qty').value) || 0;
    const price = parseFloat(document.getElementById('rs-price').value) || 0;
    const units = Math.round(n * p.buyQty);
    const total = Math.round(n * price);
    const newUnit = p.buyQty > 0 ? price / p.buyQty : 0;
    const oldStock = Math.max(0, p.stock), oldOwn = ownUnitCost(p);
    // HPP rata-rata tertimbang antara stok lama dan pembelian baru
    const avg = (oldStock > 0 && oldOwn > 0) ? (oldStock * oldOwn + units * newUnit) / (oldStock + units) : newUnit;
    return { p, n, price, units, total, avg, oldOwn };
}
function updateRestockPreview() {
    const r = calcRestock();
    if (!r) return;
    document.getElementById('rs-preview').innerHTML = `
        <p>Total bayar: <b>${rupiah(r.total)}</b></p>
        <p>Stok bertambah: <b>+${r.units.toLocaleString('id-ID')} ${esc(r.p.unit)}</b> (jadi ${(r.p.stock + r.units).toLocaleString('id-ID')})</p>
        <p>HPP per ${esc(r.p.unit)}: <b>${rupiah(r.avg)}</b>${r.oldOwn > 0 ? ` <span class="text-slate-400">(rata-rata, sebelumnya ${rupiah(r.oldOwn)})</span>` : ''}</p>`;
}
function handleRestockSubmit(e) {
    e.preventDefault();
    const r = calcRestock();
    if (!r) return;
    if (!(r.n > 0) || !(r.units > 0)) return alert('Jumlah pembelian harus lebih dari 0.');
    if (!(r.price >= 0)) return alert('Harga beli tidak valid.');
    r.p.stock += r.units;
    r.p.buyPrice = Math.round(r.avg * r.p.buyQty * 100) / 100;
    if (document.getElementById('rs-log').checked && r.total > 0) {
        capital.push({
            id: 'c-' + Date.now(), date: dateKey(new Date()), type: 'keluar', category: 'Beli Stok Barang',
            note: `Beli ${r.n} ${r.p.buyQty > 1 ? (r.p.buyUnit || 'kemasan') : r.p.unit} ${r.p.name} @ ${rupiah(r.price)}`,
            amount: r.total, auto: true, productId: r.p.id, wallet: document.getElementById('rs-wallet').value, createdAt: new Date().toISOString()
        });
        saveCapital();
    }
    closeRestockModal();
    refreshAfterProductChange();
    notify(`${r.p.name} +${r.units} ${r.p.unit}. Pengeluaran ${rupiah(r.total)} tercatat di Modal.`, { type: 'success', duration: 5000 });
}

/* =========================================================
   SINKRON CLOUD (FIRESTORE)
   ---------------------------------------------------------
   Prinsip: data di perangkat (IndexedDB) tetap sumber utama.
   Cloud adalah cermin + penghubung antar perangkat.
   Struktur:  print_insya/main/{products|transactions|capital|deleted|settings}/{id}
   - 1 dokumen per item (batas Firestore 1 MB/dokumen tidak terlewati)

   Aturan agar data LAMA tidak hidup lagi:
   1. Setiap penghapusan meninggalkan "batu nisan" (koleksi `deleted`). Perangkat yang lama
      offline ikut menghapus item itu dan TIDAK PERNAH mengirimnya kembali ke cloud.
   2. Setiap perubahan diberi cap waktu (_updatedAt) di perangkat, walau cloud belum tersambung.
      Yang cap waktunya lebih baru menang. Bila sama dan isinya beda, cloud yang menang.
   3. Saat tersambung, perangkat membaca cloud dari SERVER dulu, baru menggabungkan (cloudMerge).
      Tidak ada kiriman otomatis sebelum penggabungan awal selesai.
   4. Katalog bawaan yang belum pernah diubah dibuang bila cloud sudah punya katalog.
   ========================================================= */
const CLOUD_TRX_WINDOW_DAYS = 45;   // transaksi yang dipantau real-time (hemat kuota baca)
const CLOUD_NAMES = ['products', 'transactions', 'capital'];
const cloudDocs = { products: new Map(), transactions: new Map(), capital: new Map() };  // isi cloud terakhir yang diketahui: id -> data
const cloudTombs = new Map();                                                             // "koleksi/id" -> waktu dihapus (ms)
const localSig = { products: new Map(), capital: new Map() };                            // isi terakhir yang tersimpan lokal (deteksi perubahan)
const cloudUnsubs = [];
const cloudSeen = {};
let cloudQueue = Promise.resolve();
let cloudErrShown = false;
let cloudReady = false;
let cloudReconciling = false;
const cloudState = { status: 'off', msg: 'Belum tersambung', last: null };
const TOMB_KEY = 'insya_tombs_pending';

function cloudCol(name) { return db.collection('print_insya').doc('main').collection(name); }
function cid(id) { return String(id).replace(/\//g, '_'); }
function clean(o) { return JSON.parse(JSON.stringify(o)); }          // buang undefined (Firestore menolaknya)
function stable(v) {                                                  // JSON urut-kunci, abaikan field "_..."
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') {
        return '{' + Object.keys(v).filter(k => k[0] !== '_' && v[k] !== undefined).sort()
            .map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    }
    return JSON.stringify(v);
}

function cloudSetStatus(status, msg) {
    cloudState.status = status;
    cloudState.msg = msg;
    if (status === 'ok') cloudState.last = new Date().toISOString();
    renderCloudStatus();
}
function cloudError(e, where) {
    console.error('[Cloud]', where || '', e);
    let msg = (e && e.message) || String(e);
    if (e && e.code === 'permission-denied') msg = 'DITOLAK oleh Firestore Rules (permission-denied). Perbarui Rules di Firebase Console.';
    else if (e && e.code === 'unavailable') msg = 'Tidak ada koneksi internet / server Firestore tidak terjangkau. Data aman di perangkat dan akan dikirim ulang saat aplikasi dibuka lagi.';
    else if (e && (e.code === 'failed-precondition' || e.code === 'not-found')) msg = 'Database Firestore belum dibuat di proyek ini (Firebase Console > Firestore Database > Create database).';
    cloudSetStatus('error', msg + (e && e.code ? ` [${e.code}]` : ''));
    if (!cloudErrShown) {
        cloudErrShown = true;
        notify(msg, { type: 'danger', title: 'Sinkron Cloud Gagal', duration: 0 });
    }
}
function cloudEnqueue(fn, where) {
    cloudQueue = cloudQueue.then(fn).catch(e => cloudError(e, where));
    return cloudQueue;
}

/* ---------- Batu nisan (catatan penghapusan) ---------- */
function tombKey(name, id) { return name + '/' + cid(id); }
function tombDocId(name, id) { return name + '__' + cid(id); }
function loadPendingTombs() { try { const v = JSON.parse(localStorage.getItem(TOMB_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function savePendingTombs(list) { try { localStorage.setItem(TOMB_KEY, JSON.stringify(list)); } catch (e) { /* abaikan */ } }

// Dipanggil setiap kali pengguna menghapus produk / modal / transaksi
function cloudDeleteDoc(name, id) {
    const at = Date.now();
    cloudTombs.set(tombKey(name, id), at);
    const pend = loadPendingTombs();
    if (!pend.some(t => t.name === name && cid(t.id) === cid(id))) pend.push({ name, id: String(id), at });
    savePendingTombs(pend);                 // tersimpan di perangkat: tetap terkirim walau saat menghapus sedang offline
    if (localSig[name]) localSig[name].delete(cid(id));
    cloudDocs[name].delete(cid(id));
    if (db && cloudReady) cloudEnqueue(cloudFlushTombs, 'hapus ' + name);
}
function cloudDeleteTrx(id) { cloudDeleteDoc('transactions', id); }

async function cloudFlushTombs() {
    if (!db) return;
    const pend = loadPendingTombs();
    for (let i = 0; i < pend.length; i += 200) {
        const chunk = pend.slice(i, i + 200);
        const b = db.batch();
        chunk.forEach(t => {
            b.set(cloudCol('deleted').doc(tombDocId(t.name, t.id)), { name: t.name, id: t.id, at: t.at });
            b.delete(cloudCol(t.name).doc(cid(t.id)));
        });
        await b.commit();
        const left = loadPendingTombs().filter(x => !chunk.some(c => c.name === x.name && cid(c.id) === cid(x.id)));
        savePendingTombs(left);
    }
}

/* ---------- Cap waktu perubahan (tidak bergantung pada status cloud) ---------- */
function primeLocalSig() {
    [['products', products], ['capital', capital]].forEach(([n, list]) => {
        localSig[n].clear();
        list.forEach(o => { if (o && o.id !== undefined) localSig[n].set(cid(o.id), stable(clean(o))); });
    });
}
function stampChanged(name, list) {
    const sig = localSig[name];
    list.forEach(o => {
        if (!o || o.id === undefined) return;
        const j = stable(clean(o));
        if (sig.get(cid(o.id)) !== j) { o._updatedAt = Date.now(); sig.set(cid(o.id), j); }
    });
}
// Produk bawaan aplikasi yang belum pernah diubah / dijual
function isPristineDefault(p) {
    const d = DEFAULT_PRODUCTS.find(x => x.id === p.id);
    if (!d || p._updatedAt) return false;
    return p.name === d.name && p.category === d.category && p.price === d.price && p.unit === d.unit &&
        p.stock === d.stock && p.minStock === d.minStock && !p.buyPrice && !p.extraCost && !p.materialId;
}

/* ---------- Mulai ---------- */
function initCloudDatabase() {
    if (!CLOUD_SYNC) { cloudSetStatus('off', 'Sinkron cloud dimatikan (CLOUD_SYNC = false)'); return; }
    if (!auth || !auth.currentUser) { cloudSetStatus('off', 'Mode uji coba / belum login: data hanya tersimpan di perangkat ini'); return; }
    if (typeof firebase === 'undefined' || !firebase.firestore) { cloudSetStatus('error', 'Library Firestore belum termuat di index.html'); return; }
    if (db) return;
    db = firebase.firestore();
    cloudSetStatus('connecting', 'Menyambungkan ke Firestore...');

    const winStart = new Date(Date.now() - CLOUD_TRX_WINDOW_DAYS * 86400000).toISOString();
    listenTombs();
    listenCloud('products', cloudCol('products'), applyRemoteProduct, removeRemoteProduct, afterRemoteProducts);
    listenCloud('transactions', cloudCol('transactions').where('timestamp', '>=', winStart), applyRemoteTrx, removeRemoteTrx, afterRemoteTrx);
    listenCloud('capital', cloudCol('capital'), applyRemoteCapital, removeRemoteCapital, afterRemoteCapital);
    cloudCol('settings').doc('wa_list').onSnapshot(doc => {
        if (!doc.exists || doc.metadata.hasPendingWrites) return;
        try {
            const arr = JSON.parse(doc.data().content);
            if (Array.isArray(arr) && stable(arr) !== stable(waList)) {
                waList = arr; saveJSON('insya_wa_list', waList);
                if (typeof renderWaSaved === 'function') renderWaSaved();
            }
        } catch (e) { /* abaikan */ }
    }, e => cloudError(e, 'wa_list'));
}

function listenTombs() {
    const unsub = cloudCol('deleted').onSnapshot(snap => {
        const changed = { products: false, transactions: false, capital: false };
        snap.docChanges().forEach(ch => {
            if (ch.type === 'removed') return;
            const d = ch.doc.data();
            if (!d || !d.name) return;
            cloudTombs.set(tombKey(d.name, d.id), d.at || 1);
            if (cloudReady && !ch.doc.metadata.hasPendingWrites) {
                const rm = { products: removeRemoteProduct, transactions: removeRemoteTrx, capital: removeRemoteCapital }[d.name];
                if (rm && rm(cid(d.id))) changed[d.name] = true;
            }
        });
        if (changed.products) afterRemoteProducts();
        if (changed.transactions) afterRemoteTrx();
        if (changed.capital) afterRemoteCapital();
        if (!snap.metadata.fromCache) { cloudSeen.deleted = true; cloudMaybeReconcile(); }
    }, e => cloudError(e, 'listen deleted'));
    cloudUnsubs.push(unsub);
}

function listenCloud(name, query, upsert, remove, after) {
    const unsub = query.onSnapshot(snap => {
        let changed = false;
        snap.docChanges().forEach(ch => {
            const id = ch.doc.id;
            if (ch.type === 'removed') {
                cloudDocs[name].delete(id);
                if (cloudReady && !ch.doc.metadata.hasPendingWrites && remove(id)) changed = true;
                return;
            }
            cloudDocs[name].set(id, ch.doc.data());
            if (!cloudReady) return;                               // sebelum penggabungan awal: hanya catat isi cloud
            if (ch.doc.metadata.hasPendingWrites) return;          // gema dari tulisan kita sendiri
            if (upsert(ch.doc.data())) changed = true;
        });
        if (changed) after();
        if (!snap.metadata.fromCache) {
            cloudSeen[name] = true;
            cloudMaybeReconcile();
            if (cloudReady) cloudSetStatus('ok', 'Tersambung & tersinkron');
        }
    }, e => cloudError(e, 'listen ' + name));
    cloudUnsubs.push(unsub);
}

// Penggabungan awal: baru berjalan setelah SEMUA koleksi (dan batu nisan) terbaca dari server
function cloudMaybeReconcile() {
    if (cloudReady || cloudReconciling) return;
    if (!(cloudSeen.products && cloudSeen.transactions && cloudSeen.capital && cloudSeen.deleted)) return;
    cloudReconciling = true;
    cloudEnqueue(async () => {
        try {
            loadPendingTombs().forEach(t => cloudTombs.set(tombKey(t.name, t.id), t.at));
            const sum = await cloudMerge({ products: cloudDocs.products, transactions: cloudDocs.transactions, capital: cloudDocs.capital }, { windowOnly: true });
            cloudReady = true;
            await cloudFlushTombs();
            cloudSetStatus('ok', 'Tersambung & tersinkron');
            if (sum.down || sum.del) notify(cloudSummaryText(sum), { type: 'info', title: 'Data Diperbarui dari Cloud', duration: 7000 });
        } finally { cloudReconciling = false; }
    }, 'sinkron awal');
}

/* ---------- Kirim ke cloud ---------- */
// Tidak menimpa dokumen cloud yang lebih baru, dan tidak mengirim item yang sudah dihapus (batu nisan).
// opts.force = tulis apa adanya (dipakai setelah penggabungan / "Timpa Cloud")
async function cloudPush(name, list, opts = {}) {
    if (!db) return 0;
    const col = cloudCol(name);
    const ops = [];
    list.forEach(o => {
        if (!o || o.id === undefined) return;
        const id = cid(o.id);
        if (!opts.force) {
            if (cloudTombs.has(tombKey(name, o.id))) return;
            const r = cloudDocs[name].get(id);
            if (r && stable(r) === stable(o)) return;
            if (r && (o._updatedAt || 0) <= (r._updatedAt || 0)) return;
        }
        ops.push({ id, data: clean(o) });
    });
    for (let i = 0; i < ops.length; i += 400) {
        const chunk = ops.slice(i, i + 400);
        const b = db.batch();
        chunk.forEach(op => b.set(col.doc(op.id), op.data));
        await b.commit();
        chunk.forEach(op => cloudDocs[name].set(op.id, op.data));
    }
    return ops.length;
}
function cloudPushProducts() { if (db && cloudReady) cloudEnqueue(() => cloudPush('products', products), 'simpan produk'); }
function cloudPushCapital() { if (db && cloudReady) cloudEnqueue(() => cloudPush('capital', capital), 'simpan modal'); }
function cloudPushTrx(t) { if (db && cloudReady) cloudEnqueue(() => cloudPush('transactions', [t]), 'simpan transaksi'); }
function cloudPushWa() {
    if (!db || !cloudReady) return;
    cloudEnqueue(() => cloudCol('settings').doc('wa_list').set({ content: JSON.stringify(waList) }), 'simpan nomor WA');
}

/* ---------- Terima dari cloud (hanya ke penyimpanan lokal, TIDAK dikirim balik) ---------- */
function applyRemoteProduct(d) {
    if (cloudTombs.has(tombKey('products', d.id))) return false;
    const i = products.findIndex(p => p.id === d.id);
    const k = cid(d.id);
    if (i < 0) { products.push(d); localSig.products.set(k, stable(d)); return true; }
    if (stable(products[i]) === stable(d)) { if (d._updatedAt) products[i]._updatedAt = d._updatedAt; return false; }
    if ((d._updatedAt || 0) >= (products[i]._updatedAt || 0)) { products[i] = d; localSig.products.set(k, stable(d)); return true; }
    return false;
}
function removeRemoteProduct(id) {
    const n = products.length;
    products = products.filter(p => cid(p.id) !== id);
    localSig.products.delete(id);
    return products.length !== n;
}
function afterRemoteProducts() {
    normalizeProducts();
    kvSet('products', products);
    try { syncCartWithProducts(); renderProductsTable(); renderPosCatalog(); initPrintServicesSelect(); renderCart(); updateStockBadge(); } catch (e) { console.error(e); }
}
function applyRemoteTrx(d) {
    if (cloudTombs.has(tombKey('transactions', d.id))) return false;
    if (transactions.some(t => t.id === d.id)) return false;      // transaksi tidak pernah diedit
    transactions.push(d);
    localSaveTrx(d);
    return true;
}
function removeRemoteTrx(id) {
    const t = transactions.find(x => cid(x.id) === id);
    if (!t) return false;
    transactions = transactions.filter(x => x.id !== t.id);
    localRemoveTrx(t.id);
    return true;
}
function afterRemoteTrx() {
    transactions.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
    try { renderHistory(); renderDailyReport(); renderAuditReport(); renderCapital(); } catch (e) { console.error(e); }
}
function applyRemoteCapital(d) {
    if (cloudTombs.has(tombKey('capital', d.id))) return false;
    const i = capital.findIndex(c => c.id === d.id);
    const k = cid(d.id);
    if (i < 0) { capital.push(d); localSig.capital.set(k, stable(d)); return true; }
    if (stable(capital[i]) === stable(d)) { if (d._updatedAt) capital[i]._updatedAt = d._updatedAt; return false; }
    if ((d._updatedAt || 0) >= (capital[i]._updatedAt || 0)) { capital[i] = d; localSig.capital.set(k, stable(d)); return true; }
    return false;
}
function removeRemoteCapital(id) {
    const n = capital.length;
    capital = capital.filter(c => cid(c.id) !== id);
    localSig.capital.delete(id);
    return capital.length !== n;
}
function afterRemoteCapital() {
    kvSet('capital', capital);
    try { renderCapital(); renderDailyReport(); renderAuditReport(); } catch (e) { console.error(e); }
}

/* ---------- Penggabungan dua arah (dipakai saat tersambung & tombol "Sinkronkan Sekarang") ---------- */
// remote = { products, transactions, capital } masing-masing Map(id -> data) dari cloud
async function cloudMerge(remote, opts = {}) {
    const sum = { down: 0, up: 0, del: 0 };
    const tomb = (name, id) => cloudTombs.has(tombKey(name, id));
    const winStart = opts.windowOnly ? new Date(Date.now() - CLOUD_TRX_WINDOW_DAYS * 86400000).toISOString() : '';

    // A. Buang dari perangkat ini yang sudah dihapus di perangkat lain
    const nP = products.length, nC = capital.length;
    products = products.filter(p => !tomb('products', p.id));
    capital = capital.filter(c => !tomb('capital', c.id));
    sum.del += (nP - products.length) + (nC - capital.length);
    const goneTrx = transactions.filter(t => tomb('transactions', t.id));
    if (goneTrx.length) {
        goneTrx.forEach(t => localRemoveTrx(t.id));
        transactions = transactions.filter(t => !tomb('transactions', t.id));
        sum.del += goneTrx.length;
    }

    // B. Katalog bawaan yang belum pernah disentuh dibuang bila cloud sudah punya katalog
    const cloudHasCatalog = remote.products.size > 0 || [...cloudTombs.keys()].some(k => k.startsWith('products/'));
    if (cloudHasCatalog) products = products.filter(p => remote.products.has(cid(p.id)) || !isPristineDefault(p));

    // C. Produk & modal: cap waktu lebih baru menang; yang hanya ada di satu sisi disalin ke sisi lain
    const toPush = { products: [], capital: [] };
    const mergeList = (name, list) => {
        const rmap = remote[name], out = [], seen = new Set();
        list.forEach(o => {
            const id = cid(o.id);
            seen.add(id);
            const r = rmap.get(id);
            if (!r) { if (!o._updatedAt) o._updatedAt = Date.now(); toPush[name].push(o); out.push(o); sum.up++; return; }
            if (stable(r) === stable(o)) { if (r._updatedAt) o._updatedAt = r._updatedAt; out.push(o); return; }
            if ((o._updatedAt || 0) > (r._updatedAt || 0)) { toPush[name].push(o); out.push(o); sum.up++; }
            else { out.push(r); sum.down++; }
        });
        rmap.forEach((r, id) => { if (!seen.has(id) && !tomb(name, r.id)) { out.push(r); sum.down++; } });
        return out;
    };
    products = mergeList('products', products);
    capital = mergeList('capital', capital);

    // D. Transaksi (tidak pernah diedit): salin yang belum ada di sisi lain
    const have = new Set(transactions.map(t => cid(t.id)));
    remote.transactions.forEach((r, id) => {
        if (have.has(id) || tomb('transactions', r.id)) return;
        transactions.push(r); localSaveTrx(r); sum.down++;
    });
    const trxPush = transactions.filter(t => !remote.transactions.has(cid(t.id)) && !tomb('transactions', t.id) && (!winStart || String(t.timestamp) >= winStart));
    sum.up += trxPush.length;
    transactions.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));

    normalizeProducts();
    await kvSet('products', products);
    await kvSet('capital', capital);
    primeLocalSig();
    await cloudPush('products', toPush.products, { force: true });
    await cloudPush('capital', toPush.capital, { force: true });
    await cloudPush('transactions', trxPush, { force: true });

    // E. Nomor WA: salin ke cloud bila cloud belum punya
    try {
        const wd = await cloudCol('settings').doc('wa_list').get();
        if (!wd.exists && waList.length) await cloudCol('settings').doc('wa_list').set({ content: JSON.stringify(waList) });
    } catch (e) { /* tidak fatal */ }

    afterRemoteProducts(); afterRemoteTrx(); afterRemoteCapital();
    return sum;
}

function cloudSummaryText(s) {
    const parts = [];
    if (s.down) parts.push(`${s.down} data baru/lebih baru diambil dari cloud`);
    if (s.up) parts.push(`${s.up} data dikirim ke cloud`);
    if (s.del) parts.push(`${s.del} data dihapus karena sudah dihapus di perangkat lain`);
    return parts.length ? parts.join(', ') + '.' : 'Sudah sinkron, tidak ada perubahan.';
}

/* ---------- Tombol manual di Pengaturan ---------- */
// Baca SELURUH isi cloud dari server (bukan dari cache)
async function cloudFetchRemote() {
    const [tomb, p, t, c] = await Promise.all(['deleted', 'products', 'transactions', 'capital'].map(n => cloudCol(n).get({ source: 'server' })));
    cloudTombs.clear();
    tomb.forEach(d => { const x = d.data(); if (x && x.name) cloudTombs.set(tombKey(x.name, x.id), x.at || 1); });
    loadPendingTombs().forEach(x => cloudTombs.set(tombKey(x.name, x.id), x.at));
    const toMap = snap => { const m = new Map(); snap.forEach(d => m.set(d.id, d.data())); return m; };
    const remote = { products: toMap(p), transactions: toMap(t), capital: toMap(c) };
    CLOUD_NAMES.forEach(n => { cloudDocs[n] = remote[n]; });
    return remote;
}

// TOMBOL UTAMA: gabungkan data perangkat ini dengan cloud. Aman: tidak ada yang ditimpa begitu saja.
async function cloudSyncNow() {
    if (!db) { notify('Belum tersambung ke cloud. Login dengan Google dulu (bukan mode uji coba).', { type: 'warn' }); return; }
    cloudSetStatus('connecting', 'Menyinkronkan data...');
    let sum = null;
    await cloudEnqueue(async () => {
        const remote = await cloudFetchRemote();
        sum = await cloudMerge(remote, {});
        await cloudFlushTombs();
        cloudReady = true;
        cloudSetStatus('ok', 'Sinkron selesai: ' + cloudSummaryText(sum));
    }, 'sinkronkan sekarang');
    if (sum) { notify(cloudSummaryText(sum), { type: 'success', title: 'Sinkron Selesai', duration: 8000 }); renderStorageInfo(); }
    else notify('Sinkron gagal: ' + cloudState.msg, { type: 'danger', title: 'Sinkron Gagal', duration: 10000 });
}

// Perangkat ini dianggap PALING BENAR: isi cloud ditimpa, data yang hanya ada di cloud dihapus (di semua perangkat)
async function cloudUploadAll(opts = {}) {
    if (!db) { notify('Belum tersambung ke cloud. Login dengan Google dulu (bukan mode uji coba).', { type: 'warn' }); return; }
    if (!opts.noConfirm && !confirm('TIMPA isi cloud dengan data di perangkat ini?\n\nData yang hanya ada di cloud akan DIHAPUS dari semua perangkat.\nBila Anda hanya ingin menggabungkan data, batalkan lalu klik "Sinkronkan Sekarang".')) return;
    cloudSetStatus('connecting', 'Menimpa cloud dengan data perangkat ini...');
    let done = null;
    await cloudEnqueue(async () => {
        await cloudFlushTombs();
        const remote = await cloudFetchRemote();
        const now = Date.now();
        const local = { products: new Set(products.map(p => cid(p.id))), transactions: new Set(transactions.map(t => cid(t.id))), capital: new Set(capital.map(c => cid(c.id))) };

        // data yang ada di perangkat ini = benar: cabut batu nisan lamanya
        const revive = [];
        CLOUD_NAMES.forEach(n => local[n].forEach(id => { if (cloudTombs.has(tombKey(n, id))) { revive.push(tombDocId(n, id)); cloudTombs.delete(tombKey(n, id)); } }));
        for (let i = 0; i < revive.length; i += 400) {
            const b = db.batch();
            revive.slice(i, i + 400).forEach(d => b.delete(cloudCol('deleted').doc(d)));
            await b.commit();
        }
        // data yang hanya ada di cloud = dihapus, lengkap dengan batu nisan
        const pend = loadPendingTombs();
        CLOUD_NAMES.forEach(n => remote[n].forEach((r, id) => {
            if (!local[n].has(id)) { cloudTombs.set(tombKey(n, id), now); pend.push({ name: n, id: String(r.id !== undefined ? r.id : id), at: now }); }
        }));
        savePendingTombs(pend);

        products.forEach(p => { p._updatedAt = now; });
        capital.forEach(c => { c._updatedAt = now; });
        await kvSet('products', products);
        await kvSet('capital', capital);
        primeLocalSig();
        await cloudPush('products', products, { force: true });
        await cloudPush('capital', capital, { force: true });
        await cloudPush('transactions', transactions, { force: true });
        await cloudFlushTombs();
        await cloudCol('settings').doc('wa_list').set({ content: JSON.stringify(waList) });
        cloudReady = true;
        done = `${products.length} item, ${transactions.length} transaksi, ${capital.length} modal`;
        cloudSetStatus('ok', 'Cloud ditimpa: ' + done);
    }, 'timpa cloud');
    if (done) notify('Cloud sekarang sama dengan perangkat ini: ' + done + '.', { type: 'success', duration: 7000 });
    else notify('Gagal menimpa cloud: ' + cloudState.msg, { type: 'danger', duration: 10000 });
}

// Cloud dianggap PALING BENAR: data di perangkat ini diganti dengan isi cloud
async function cloudDownloadAll() {
    if (!db) { notify('Belum tersambung ke cloud.', { type: 'warn' }); return; }
    if (!confirm('GANTI semua data di perangkat ini dengan isi cloud?\n\nData yang hanya ada di perangkat ini dan belum terkirim akan HILANG.\nBila ragu, batalkan lalu klik "Sinkronkan Sekarang".')) return;
    cloudSetStatus('connecting', 'Mengunduh data dari cloud...');
    let done = null;
    await cloudEnqueue(async () => {
        await cloudFlushTombs();
        const remote = await cloudFetchRemote();
        if (!remote.products.size && !remote.transactions.size && !remote.capital.size) {
            cloudSetStatus('ok', 'Cloud masih kosong, data lokal tidak diubah');
            done = 'kosong';
            return;
        }
        const tomb = (n, d) => cloudTombs.has(tombKey(n, d.id));
        products = [...remote.products.values()].filter(p => !tomb('products', p));
        capital = [...remote.capital.values()].filter(c => !tomb('capital', c));
        transactions = [...remote.transactions.values()].filter(t => !tomb('transactions', t))
            .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
        normalizeProducts();
        await kvSet('products', products);
        await kvSet('capital', capital);
        if (idb) await idbReq('trx', 'readwrite', s => { s.clear(); transactions.forEach(x => s.put(x)); });
        else await kvSet('transactions', transactions);
        primeLocalSig();
        cloudReady = true;
        afterRemoteProducts(); afterRemoteTrx(); afterRemoteCapital();
        renderStorageInfo();
        done = `${products.length} item, ${transactions.length} transaksi, ${capital.length} modal`;
        cloudSetStatus('ok', 'Dimuat dari cloud: ' + done);
    }, 'ambil dari cloud');
    if (done === 'kosong') notify('Cloud masih kosong. Data di perangkat ini TIDAK diubah.', { type: 'warn' });
    else if (done) notify('Perangkat ini sekarang sama dengan cloud: ' + done + '.', { type: 'success', duration: 7000 });
    else notify('Gagal mengambil dari cloud: ' + cloudState.msg, { type: 'danger', duration: 10000 });
}

// Tes tulis-baca 1 dokumen supaya penyebab gagal langsung kelihatan
async function cloudSelfTest() {
    if (!db) return notify('Belum tersambung ke cloud (cek login Google / CLOUD_SYNC).', { type: 'warn' });
    try {
        const ref = cloudCol('settings').doc('selftest');
        await ref.set({ at: new Date().toISOString(), by: (auth.currentUser && auth.currentUser.email) || '' });
        const s = await ref.get();
        if (!s.exists) throw new Error('Tulis berhasil tetapi baca gagal');
        cloudSetStatus('ok', 'Tes berhasil: aplikasi boleh menulis & membaca Firestore');
        notify('Tes berhasil. Firestore menerima data dari aplikasi ini.', { type: 'success' });
    } catch (e) { cloudError(e, 'tes koneksi'); }
}

function renderCloudStatus() {
    const el = document.getElementById('cloud-info');
    if (!el) return;
    const map = {
        ok: ['fa-cloud-arrow-up', 'text-emerald-600', 'Tersambung'],
        connecting: ['fa-spinner fa-spin', 'text-amber-600', 'Menyambungkan'],
        error: ['fa-triangle-exclamation', 'text-rose-600', 'Bermasalah'],
        off: ['fa-cloud-slash', 'text-slate-500', 'Tidak aktif']
    };
    const m = map[cloudState.status] || map.off;
    const who = auth && auth.currentUser ? auth.currentUser.email : '-';
    el.innerHTML = `
        <p><i class="fa-solid ${m[0]} w-5 ${m[1]}"></i><b class="${m[1]}">${m[2]}</b> — ${esc(cloudState.msg)}</p>
        <p><i class="fa-solid fa-user w-5 text-slate-400"></i>Akun: <b>${esc(who)}</b></p>
        <p><i class="fa-solid fa-clock w-5 text-slate-400"></i>Terakhir sukses: <b>${cloudState.last ? fmtDateTime(cloudState.last) : '-'}</b></p>`;
}


/* =========================================================
   PENYIMPANAN, CADANGAN & PEMULIHAN
   ========================================================= */
function fmtBytes(n) {
    if (!n) return '0 KB';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return n.toFixed(i > 1 ? 1 : 0) + ' ' + u[i];
}
async function renderStorageInfo() {
    const el = document.getElementById('storage-info');
    if (!el) return;
    let usage = '';
    try {
        if (navigator.storage && navigator.storage.estimate) {
            const e = await navigator.storage.estimate();
            usage = `${fmtBytes(e.usage)} terpakai dari kuota sekitar ${fmtBytes(e.quota)}`;
        }
    } catch (e) { /* abaikan */ }
    let persisted = null;
    try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) { /* abaikan */ }
    const lb = localStorage.getItem('insya_last_backup');
    const line = (icon, txt) => `<p><i class="fa-solid ${icon} w-5 text-slate-400"></i>${txt}</p>`;
    el.innerHTML = [
        line('fa-database', `Mesin penyimpanan: <b>${storageMode === 'idb' ? 'IndexedDB (kapasitas besar)' : 'localStorage (terbatas ±5 MB)'}</b>`),
        usage ? line('fa-hard-drive', usage) : '',
        line('fa-receipt', `${transactions.length.toLocaleString('id-ID')} transaksi · ${products.length} item · ${capital.length} catatan modal`),
        persisted === null ? '' : line(persisted ? 'fa-lock' : 'fa-lock-open', persisted ? 'Penyimpanan <b class="text-emerald-600">permanen</b> (tidak dihapus otomatis oleh browser)' : 'Penyimpanan <b class="text-amber-600">belum permanen</b>: klik tombol di bawah'),
        line('fa-clock-rotate-left', lb ? `Cadangan terakhir: <b>${fmtDateTime(lb)}</b>` : 'Cadangan terakhir: <b class="text-rose-600">belum pernah</b>')
    ].join('');
}
async function requestPersist() {
    if (!(navigator.storage && navigator.storage.persist)) return alert('Browser ini tidak mendukung penyimpanan permanen.');
    const ok = await navigator.storage.persist();
    notify(ok ? 'Penyimpanan dijadikan permanen.' : 'Browser belum mengizinkan. Biasanya diizinkan setelah situs dipakai rutin atau dipasang sebagai aplikasi.', { type: ok ? 'success' : 'warn', duration: 6000 });
    renderStorageInfo();
}
function checkBackupReminder() {
    if (!transactions.length) return;
    const lb = localStorage.getItem('insya_last_backup');
    const days = lb ? (Date.now() - new Date(lb).getTime()) / 86400000 : Infinity;
    if (days >= 7) {
        notify(lb ? `Sudah ${Math.floor(days)} hari belum mencadangkan data. Buka Pengaturan lalu unduh cadangan.` : 'Data belum pernah dicadangkan. Buka Pengaturan lalu unduh cadangan.', { type: 'warn', title: 'Cadangkan Data', duration: 12000 });
    }
}
function exportBackup() {
    const data = { app: 'PRINT INSYA', version: 2, exportedAt: new Date().toISOString(), products, transactions, capital, qrisFiles, activeQrisId, waList, trxLog };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cadangan-print-insya-${dateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    localStorage.setItem('insya_last_backup', new Date().toISOString());
    renderStorageInfo();
    toast('Cadangan diunduh');
}
async function importBackup(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let d;
    try { d = JSON.parse(await file.text()); } catch (err) { return alert('File cadangan tidak valid (bukan JSON).'); }
    if (!d || d.app !== 'PRINT INSYA' || !Array.isArray(d.products) || !Array.isArray(d.transactions)) return alert('File ini bukan cadangan PRINT INSYA.');
    if (!confirm(`Pulihkan data dari cadangan?\n\n${d.transactions.length} transaksi, ${d.products.length} item.\nSemua data yang ada sekarang akan DIGANTI.`)) return;
    products = d.products;
    transactions = d.transactions.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
    capital = Array.isArray(d.capital) ? d.capital : [];
    trxLog = Array.isArray(d.trxLog) ? d.trxLog : [];
    await kvSet('trx_deleted', trxLog);
    qrisFiles = Array.isArray(d.qrisFiles) ? d.qrisFiles : [];
    activeQrisId = d.activeQrisId || '';
    waList = Array.isArray(d.waList) ? d.waList : [];
    waSelectedId = waList[0] ? waList[0].id : '';
    normalizeProducts();
    cart = [];
    await kvSet('products', products);
    await kvSet('capital', capital);
    await kvSet('qris_files', qrisFiles);
    if (idb) await idbReq('trx', 'readwrite', s => { s.clear(); transactions.forEach(t => s.put(t)); }).catch(storageFail);
    else await kvSet('transactions', transactions);
    saveQrisState();
    saveWaList();
    if (db) await cloudUploadAll({ prune: true, noConfirm: true });   // cloud ikut diganti sesuai file cadangan
    else notify('Data dipulihkan di perangkat ini, tetapi TIDAK terkirim ke cloud (belum login Google).', { type: 'warn', duration: 9000 });
    initPrintServicesSelect();
    renderPosCatalog();
    renderCart();
    renderQrisCart();
    renderQrisManager();
    renderWaSaved();
    updateStockBadge();
    renderStorageInfo();
    notify('Data berhasil dipulihkan dari cadangan.', { type: 'success', duration: 6000 });
}


/* =========================================================
   STRUK SETELAH TRANSAKSI: Enter = Lewati, P = Cetak
   ========================================================= */
let receiptMode = localStorage.getItem('insya_receipt_mode') || 'ask';   // ask | auto | never
let pendingReceipt = null;
let receiptOpenedAt = 0;

function afterCheckoutReceipt(trx) {
    if (receiptMode === 'auto') return printReceipt(trx);
    if (receiptMode === 'never') return;
    pendingReceipt = trx;
    document.getElementById('rc-info').innerHTML = `
        <p class="text-xs text-slate-500">${esc(trx.id)}</p>
        <p class="wordmark normal-case text-5xl text-navy-900 mt-1">${rupiah(trx.total)}</p>
        ${trx.method === 'cash' ? `<p class="text-sm font-semibold text-slate-600 mt-1">Kembalian: <b class="text-navy-900">${rupiah(trx.change)}</b></p>` : '<p class="text-sm font-semibold text-slate-600 mt-1">Dibayar via QRIS</p>'}`;
    receiptOpenedAt = Date.now();
    document.getElementById('receipt-modal').classList.remove('hidden');
    setTimeout(() => { const b = document.getElementById('receipt-skip'); if (b) b.focus(); }, 80);
}
function skipReceipt(fromEsc) {
    const m = document.getElementById('receipt-modal');
    if (!m || m.classList.contains('hidden')) return;
    if (!fromEsc && Date.now() - receiptOpenedAt < 300) return;   // cegah Enter yang sama ikut menutup
    pendingReceipt = null;
    m.classList.add('hidden');
}
function printPendingReceipt() {
    if (Date.now() - receiptOpenedAt < 300) return;
    const t = pendingReceipt;
    pendingReceipt = null;
    document.getElementById('receipt-modal').classList.add('hidden');
    if (t) printReceipt(t);
}
function setReceiptMode(v) {
    receiptMode = v;
    localStorage.setItem('insya_receipt_mode', v);
    toast('Pengaturan struk disimpan');
}
function fillReceiptMode() {
    const el = document.getElementById('receipt-mode');
    if (el) el.value = receiptMode;
}

/* =========================================================
   EKSPOR EXCEL: ARUS UANG, LACI, PENJUALAN, PRODUK, LABA RUGI
   ---------------------------------------------------------
   Prinsip: semua angka turunan di Excel berupa RUMUS yang menunjuk ke sheet sumbernya,
   jadi setiap angka bisa ditelusuri dan dicek ulang. Tidak ada angka "dikarang".
   Uang dibagi dua dompet: Laci (tunai) dan Rekening / QRIS.
   ========================================================= */
const EXCELJS_URL = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
const W_LACI = 'Laci (Tunai)', W_REK = 'Rekening / QRIS';
const WALLET_LABEL = { laci: W_LACI, rekening: W_REK };
const CAT_STOK = 'Beli Stok Barang', CAT_ALAT = 'Beli Mesin / Peralatan', CAT_PRIVE = 'Prive (Ambil Pribadi)';
const CAT_JUAL_T = 'Penjualan Tunai', CAT_JUAL_Q = 'Penjualan QRIS';
const CAT_PIN_IN = 'Pindah Dana (masuk)', CAT_PIN_OUT = 'Pindah Dana (keluar)';
const OPEX_BASE = ['Sewa / Operasional', 'Listrik / Internet', 'Gaji / Upah', 'Lainnya'];
const XL = { navy: 'FF0A1A45', gold: 'FFF5B400', soft: 'FFF1F5F9', green: 'FFD1FAE5', red: 'FFFEE2E2', amber: 'FFFEF3C7', white: 'FFFFFFFF', grey: 'FF64748B', blue: 'FF0000FF', ink: 'FF111827', yellow: 'FFFFFF00' };
const XL_NUM = '#,##0;[Red]-#,##0;0';
const XL_DATE = 'dd/mm/yyyy';
const XL_DT = 'dd/mm/yyyy hh:mm';

function walletOf(c) { return c.wallet === 'rekening' ? 'rekening' : 'laci'; }
function exTime(iso) { const x = new Date(iso); return `${pad(x.getHours())}:${pad(x.getMinutes())}:${pad(x.getSeconds())}`; }
function fmtDateID(k) { const [y, m, d] = k.split('-'); return `${d}/${m}/${y}`; }
function xlUtcDate(dateStr, timeStr) {          // Excel menyimpan jam apa adanya: pakai komponen LOKAL supaya tidak bergeser zona waktu
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm, ss] = (timeStr || '00:00:00').split(':').map(Number);
    return new Date(Date.UTC(y, m - 1, d, hh || 0, mm || 0, ss || 0));
}
function xlIsoToDate(iso) { return xlUtcDate(dateKey(iso), exTime(iso)); }

// Semua pergerakan uang (penjualan + catatan modal) urut waktu
function buildCashEvents() {
    const ev = [];
    let seq = 0;
    transactions.forEach(t => {
        const q = t.method === 'qris';
        ev.push({
            key: dateKey(t.timestamp) + 'T' + exTime(t.timestamp), seq: seq++, date: dateKey(t.timestamp), time: exTime(t.timestamp).slice(0, 5),
            wallet: q ? 'rekening' : 'laci', group: 'Operasional', cat: q ? CAT_JUAL_Q : CAT_JUAL_T,
            desc: 'Nota ' + t.id + (t.customer ? ' · ' + t.customer : ''), masuk: t.total, keluar: 0, assumed: false
        });
    });
    capital.forEach(c => {
        const time = c.createdAt ? exTime(c.createdAt) : '00:00:00';
        const base = { key: c.date + 'T' + time, date: c.date, time: time.slice(0, 5), desc: c.note || '-' };
        if (c.type === 'transfer') {
            const from = c.from === 'rekening' ? 'rekening' : 'laci', to = c.to === 'laci' ? 'laci' : 'rekening';
            ev.push({ ...base, seq: seq++, wallet: from, group: 'Pindah Dana', cat: CAT_PIN_OUT, desc: (c.note || '') + ` [ke ${WALLET_LABEL[to]}]`, masuk: 0, keluar: c.amount, assumed: false });
            ev.push({ ...base, seq: seq++, wallet: to, group: 'Pindah Dana', cat: CAT_PIN_IN, desc: (c.note || '') + ` [dari ${WALLET_LABEL[from]}]`, masuk: c.amount, keluar: 0, assumed: false });
        } else if (c.type === 'masuk') {
            ev.push({ ...base, seq: seq++, wallet: walletOf(c), group: 'Pendanaan', cat: c.category, masuk: c.amount, keluar: 0, assumed: !c.wallet });
        } else {
            const grp = c.category === CAT_ALAT ? 'Investasi' : c.category === CAT_PRIVE ? 'Pendanaan' : 'Operasional';
            ev.push({ ...base, seq: seq++, wallet: walletOf(c), group: grp, cat: c.category, masuk: 0, keluar: c.amount, assumed: !c.wallet });
        }
    });
    ev.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : a.seq - b.seq);
    return ev;
}

function exportBounds(fromStr, toStr) {
    const dates = [...buildCashEvents().map(e => e.date), ...transactions.map(t => dateKey(t.timestamp))].sort();
    const today = dateKey(new Date());
    let from = fromStr || dates[0] || today;
    let to = toStr || (dates.length && dates[dates.length - 1] > today ? dates[dates.length - 1] : today);
    if (from > to) [from, to] = [to, from];
    return { from, to };
}

// Semua angka yang dibutuhkan laporan (dipakai pratinjau di aplikasi dan file Excel)
function financeData(from, to) {
    const all = buildCashEvents();
    const open = { laci: 0, rekening: 0 };
    all.filter(e => e.date < from).forEach(e => { open[e.wallet] += e.masuk - e.keluar; });
    const events = all.filter(e => e.date >= from && e.date <= to);

    const trx = transactions.filter(t => { const k = dateKey(t.timestamp); return k >= from && k <= to; })
        .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    const sales = [], lines = [];
    trx.forEach(t => {
        const sub = t.items.reduce((s, i) => s + i.price * i.qty, 0);
        const ratio = sub > 0 ? t.total / sub : 1;     // diskon dibagi rata ke tiap baris
        let hpp = 0;
        t.items.forEach(i => {
            const cost = Number(i.cost) || 0;
            hpp += cost * i.qty;
            lines.push({ t, i, rev: i.price * i.qty * ratio, cost, noCost: !(cost > 0) });
        });
        sales.push({ t, sub, disc: Math.max(0, sub - t.total), hpp });
    });

    const byName = new Map();
    lines.forEach(l => {
        const o = byName.get(l.i.name) || { name: l.i.name, cat: l.i.category, unit: l.i.unit, qty: 0, rev: 0, cogs: 0 };
        o.qty += l.i.qty; o.rev += l.rev; o.cogs += l.cost * l.i.qty;
        byName.set(l.i.name, o);
    });
    const prods = [...byName.values()].sort((a, b) => b.rev - a.rev);

    const opexCats = [...OPEX_BASE];
    events.forEach(e => { if (e.group === 'Operasional' && e.keluar > 0 && e.cat !== CAT_STOK && !opexCats.includes(e.cat)) opexCats.push(e.cat); });
    const fundIn = [...CAPITAL_SOURCES];
    events.forEach(e => { if (e.group === 'Pendanaan' && e.masuk > 0 && !fundIn.includes(e.cat)) fundIn.push(e.cat); });

    const sum = (pred, f) => events.filter(pred).reduce((s, e) => s + e[f], 0);
    const closing = {
        laci: open.laci + sum(e => e.wallet === 'laci', 'masuk') - sum(e => e.wallet === 'laci', 'keluar'),
        rekening: open.rekening + sum(e => e.wallet === 'rekening', 'masuk') - sum(e => e.wallet === 'rekening', 'keluar')
    };
    const revenue = sales.reduce((s, x) => s + x.t.total, 0);
    const cogs = sales.reduce((s, x) => s + x.hpp, 0);
    const opexTotal = sum(e => e.group === 'Operasional' && e.keluar > 0 && e.cat !== CAT_STOK, 'keluar');
    const deleted = trxLog.filter(l => { const k = dateKey(l.deletedAt); return k >= from && k <= to; });
    const inventory = products.reduce((s, p) => getMaterial(p) ? s : s + Math.max(0, p.stock) * ownUnitCost(p), 0);
    const stokAll = capital.filter(c => c.type === 'keluar' && c.category === CAT_STOK).reduce((s, c) => s + c.amount, 0);
    const hppAll = transactions.reduce((s, t) => s + t.items.reduce((a, i) => a + (Number(i.cost) || 0) * i.qty, 0), 0);

    return {
        from, to, open, events, sales, lines, prods, opexCats, fundIn, sum, closing, deleted,
        revenue, cogs, gross: revenue - cogs, opexTotal, net: revenue - cogs - opexTotal,
        discount: sales.reduce((s, x) => s + x.disc, 0),
        noCostLines: lines.filter(l => l.noCost).length,
        assumedCount: events.filter(e => e.assumed).length,
        inventory, stokAll, hppAll
    };
}

/* ---------- Pustaka Excel (dimuat saat dibutuhkan) ---------- */
async function loadExcelJS() {
    if (window.ExcelJS) return window.ExcelJS;
    await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = EXCELJS_URL;
        s.onload = res;
        s.onerror = () => rej(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet lalu coba lagi.'));
        document.head.appendChild(s);
    });
    if (!window.ExcelJS) throw new Error('Pustaka Excel tidak tersedia.');
    return window.ExcelJS;
}

/* ---------- Gaya sel ---------- */
const XL_LINE = { style: 'thin', color: { argb: 'FFCBD5E1' } };
const XL_BORDER = { top: XL_LINE, left: XL_LINE, bottom: XL_LINE, right: XL_LINE };
function xlPut(ws, addr, value, o = {}) {
    const c = ws.getCell(addr);
    c.value = value;
    c.font = { name: 'Arial', size: o.size || 10, bold: !!o.bold, italic: !!o.italic, color: { argb: o.color || XL.ink } };
    if (o.fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: o.fill } };
    if (o.fmt) c.numFmt = o.fmt;
    c.alignment = { vertical: 'middle', horizontal: o.align, wrapText: !!o.wrap, indent: o.indent || 0 };
    if (o.border !== false) c.border = XL_BORDER;
    return c;
}
function xlF(ws, addr, formula, result, o = {}) { return xlPut(ws, addr, { formula, result }, { ...o, fmt: o.fmt || XL_NUM }); }
function xlHead(ws, row, labels) {
    labels.forEach((t, i) => xlPut(ws, ws.getRow(row).getCell(i + 1).address, t, { bold: true, color: XL.white, fill: XL.navy, align: 'center', wrap: true }));
    ws.getRow(row).height = 30;
}
function xlSection(ws, row, text, cols) {
    for (let i = 1; i <= cols; i++) xlPut(ws, ws.getRow(row).getCell(i).address, i === 1 ? text : null, { bold: true, color: XL.navy, fill: XL.gold });
}
function xlTotal(ws, row, cols) {
    for (let i = 1; i <= cols; i++) { const c = ws.getRow(row).getCell(i); c.font = { ...(c.font || {}), name: 'Arial', size: 10, bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.soft } }; c.border = { ...XL_BORDER, top: { style: 'medium', color: { argb: XL.navy } } }; }
}
function xlSheetBase(ws, title, subtitle, widths) {
    widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    const last = ws.getRow(1).getCell(widths.length).address;
    ws.mergeCells(`A1:${last}`);
    xlPut(ws, 'A1', title, { bold: true, size: 15, color: XL.navy, border: false });
    ws.mergeCells(`A2:${ws.getRow(2).getCell(widths.length).address}`);
    xlPut(ws, 'A2', subtitle, { size: 9, color: XL.grey, italic: true, border: false });
    ws.getRow(1).height = 26;
}

/* ---------- Susun file Excel ---------- */
function buildWorkbook(ExcelJS, d) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'PRINT INSYA';
    wb.created = new Date();
    wb.calcProperties = { fullCalcOnLoad: true };

    const names = ['Ringkasan', 'Arus Kas', 'Laci Harian', 'Buku Kas', 'Laba Rugi', 'Penjualan', 'Produk Terjual', 'Detail Item', 'Stok Persediaan', 'Transaksi Dihapus', 'Catatan'];
    const tabs = { 'Ringkasan': XL.gold, 'Arus Kas': XL.navy, 'Laci Harian': XL.navy, 'Buku Kas': XL.navy };
    const S = {};
    names.forEach(n => {
        S[n] = wb.addWorksheet(n, {
            properties: { tabColor: { argb: tabs[n] || 'FF94A3B8' } },
            views: [{ showGridLines: false }],
            pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }
        });
    });
    const periode = `Periode ${fmtDateID(d.from)} s/d ${fmtDateID(d.to)}  ·  dibuat ${new Date().toLocaleString('id-ID')}`;
    const q = n => `'${n}'!`;

    /* ===== BUKU KAS ===== */
    const bk = S['Buku Kas'];
    const bkFirst = 5, bkEnd = 5 + d.events.length;
    const BK = col => `${q('Buku Kas')}$${col}$${bkFirst}:$${col}$${bkEnd}`;
    xlSheetBase(bk, 'Buku Kas: Semua Uang Masuk & Keluar', periode, [6, 12, 8, 18, 14, 26, 46, 16, 16, 17, 17, 30]);
    xlHead(bk, 4, ['No', 'Tanggal', 'Jam', 'Dompet', 'Kelompok', 'Kategori', 'Keterangan', 'Masuk (Rp)', 'Keluar (Rp)', 'Saldo Laci (Rp)', 'Saldo Rekening / QRIS (Rp)', 'Catatan']);
    xlPut(bk, 'A5', null, { fill: XL.soft });
    xlPut(bk, 'B5', xlUtcDate(d.from), { fmt: XL_DATE, fill: XL.soft });
    ['C5', 'D5', 'H5', 'I5', 'L5'].forEach(a => xlPut(bk, a, null, { fill: XL.soft }));
    xlPut(bk, 'E5', 'Saldo Awal', { bold: true, fill: XL.soft });
    xlPut(bk, 'F5', 'Saldo awal periode', { bold: true, fill: XL.soft });
    xlPut(bk, 'G5', 'Akumulasi seluruh catatan SEBELUM tanggal mulai (angka dari aplikasi)', { fill: XL.soft, wrap: true });
    xlPut(bk, 'J5', d.open.laci, { fmt: XL_NUM, bold: true, color: XL.blue, fill: XL.soft });
    xlPut(bk, 'K5', d.open.rekening, { fmt: XL_NUM, bold: true, color: XL.blue, fill: XL.soft });
    let rl = d.open.laci, rr = d.open.rekening;
    d.events.forEach((e, i) => {
        const r = bkFirst + 1 + i;
        if (e.wallet === 'laci') rl += e.masuk - e.keluar; else rr += e.masuk - e.keluar;
        xlPut(bk, `A${r}`, i + 1, { align: 'center' });
        xlPut(bk, `B${r}`, xlUtcDate(e.date), { fmt: XL_DATE, align: 'center' });
        xlPut(bk, `C${r}`, e.time, { align: 'center' });
        xlPut(bk, `D${r}`, WALLET_LABEL[e.wallet]);
        xlPut(bk, `E${r}`, e.group);
        xlPut(bk, `F${r}`, e.cat);
        xlPut(bk, `G${r}`, e.desc);
        xlPut(bk, `H${r}`, e.masuk || null, { fmt: XL_NUM });
        xlPut(bk, `I${r}`, e.keluar || null, { fmt: XL_NUM });
        xlF(bk, `J${r}`, `J${r - 1}+IF(D${r}="${W_LACI}",N(H${r})-N(I${r}),0)`, rl);
        xlF(bk, `K${r}`, `K${r - 1}+IF(D${r}="${W_REK}",N(H${r})-N(I${r}),0)`, rr);
        xlPut(bk, `L${r}`, e.assumed ? 'anggapan: entri lama tanpa dompet, dianggap Laci' : null, { italic: true, color: XL.grey });
    });
    const bkT = bkEnd + 1;
    xlPut(bk, `A${bkT}`, 'TOTAL PERIODE');
    ['B', 'C', 'D', 'E', 'F', 'G', 'L'].forEach(c => xlPut(bk, `${c}${bkT}`, null));
    const totMasuk = d.sum(() => true, 'masuk'), totKeluar = d.sum(() => true, 'keluar');
    xlF(bk, `H${bkT}`, `SUM(H${bkFirst}:H${bkEnd})`, totMasuk);
    xlF(bk, `I${bkT}`, `SUM(I${bkFirst}:I${bkEnd})`, totKeluar);
    xlF(bk, `J${bkT}`, `J${bkEnd}`, d.closing.laci);
    xlF(bk, `K${bkT}`, `K${bkEnd}`, d.closing.rekening);
    xlTotal(bk, bkT, 12);
    bk.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    bk.autoFilter = `A4:L${bkEnd}`;

    /* ===== PENJUALAN (per nota) ===== */
    const pj = S['Penjualan'];
    const pjEnd = 4 + Math.max(d.sales.length, 1), pjT = pjEnd + 1;
    xlSheetBase(pj, 'Penjualan Per Nota', periode, [6, 12, 8, 24, 22, 10, 15, 13, 15, 15, 14, 15, 15]);
    xlHead(pj, 4, ['No', 'Tanggal', 'Jam', 'ID Nota', 'Pelanggan', 'Metode', 'Subtotal (Rp)', 'Diskon (Rp)', 'Total (Rp)', 'Dibayar (Rp)', 'Kembalian (Rp)', 'HPP (Rp)', 'Laba Kotor (Rp)']);
    if (!d.sales.length) { for (let c = 1; c <= 13; c++) xlPut(pj, pj.getRow(5).getCell(c).address, null); xlPut(pj, 'D5', '(tidak ada penjualan pada periode ini)', { italic: true, color: XL.grey }); }
    d.sales.forEach((s, i) => {
        const r = 5 + i, t = s.t, qris = t.method === 'qris';
        xlPut(pj, `A${r}`, i + 1, { align: 'center' });
        xlPut(pj, `B${r}`, xlUtcDate(dateKey(t.timestamp)), { fmt: XL_DATE, align: 'center' });
        xlPut(pj, `C${r}`, exTime(t.timestamp).slice(0, 5), { align: 'center' });
        xlPut(pj, `D${r}`, t.id);
        xlPut(pj, `E${r}`, t.customer || '-');
        xlPut(pj, `F${r}`, qris ? 'QRIS' : 'Tunai', { align: 'center' });
        xlPut(pj, `G${r}`, s.sub, { fmt: XL_NUM });
        xlPut(pj, `H${r}`, s.disc, { fmt: XL_NUM });
        xlF(pj, `I${r}`, `G${r}-H${r}`, s.sub - s.disc);
        xlPut(pj, `J${r}`, qris ? t.total : (t.paid != null ? t.paid : t.total), { fmt: XL_NUM });
        xlPut(pj, `K${r}`, qris ? 0 : (t.change || 0), { fmt: XL_NUM });
        xlPut(pj, `L${r}`, s.hpp, { fmt: XL_NUM });
        xlF(pj, `M${r}`, `I${r}-L${r}`, s.sub - s.disc - s.hpp);
    });
    xlPut(pj, `A${pjT}`, 'TOTAL');
    for (let c = 2; c <= 6; c++) xlPut(pj, pj.getRow(pjT).getCell(c).address, null);
    const sumS = f => d.sales.reduce((a, s) => a + f(s), 0);
    const pjSums = { G: sumS(s => s.sub), H: sumS(s => s.disc), I: d.revenue, J: sumS(s => s.t.method === 'qris' ? s.t.total : (s.t.paid != null ? s.t.paid : s.t.total)), K: sumS(s => s.t.method === 'qris' ? 0 : (s.t.change || 0)), L: d.cogs, M: d.revenue - d.cogs };
    Object.keys(pjSums).forEach(c => xlF(pj, `${c}${pjT}`, `SUM(${c}5:${c}${pjEnd})`, pjSums[c]));
    xlTotal(pj, pjT, 13);
    pj.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    pj.autoFilter = `A4:M${pjEnd}`;

    /* ===== DETAIL ITEM ===== */
    const di = S['Detail Item'];
    const diEnd = 4 + Math.max(d.lines.length, 1), diT = diEnd + 1;
    const DI = col => `${q('Detail Item')}$${col}$5:$${col}$${diEnd}`;
    xlSheetBase(di, 'Detail Item Terjual (Per Baris Nota)', periode + '  ·  Pendapatan sudah memperhitungkan diskon nota', [12, 24, 34, 26, 9, 10, 14, 16, 14, 14, 14, 30]);
    xlHead(di, 4, ['Tanggal', 'ID Nota', 'Produk / Layanan', 'Kategori', 'Qty', 'Satuan', 'Harga Satuan (Rp)', 'Pendapatan (Rp)', 'HPP / Satuan (Rp)', 'Total HPP (Rp)', 'Laba (Rp)', 'Catatan']);
    if (!d.lines.length) { for (let c = 1; c <= 12; c++) xlPut(di, di.getRow(5).getCell(c).address, null); }
    d.lines.forEach((l, i) => {
        const r = 5 + i;
        xlPut(di, `A${r}`, xlUtcDate(dateKey(l.t.timestamp)), { fmt: XL_DATE, align: 'center' });
        xlPut(di, `B${r}`, l.t.id);
        xlPut(di, `C${r}`, l.i.name);
        xlPut(di, `D${r}`, l.i.category || '-');
        xlPut(di, `E${r}`, l.i.qty, { align: 'center' });
        xlPut(di, `F${r}`, l.i.unit || '', { align: 'center' });
        xlPut(di, `G${r}`, l.i.price, { fmt: XL_NUM });
        xlPut(di, `H${r}`, l.rev, { fmt: XL_NUM });
        xlPut(di, `I${r}`, l.cost, { fmt: XL_NUM, color: XL.blue });
        xlF(di, `J${r}`, `E${r}*I${r}`, l.cost * l.i.qty);
        xlF(di, `K${r}`, `H${r}-J${r}`, l.rev - l.cost * l.i.qty);
        xlPut(di, `L${r}`, l.noCost ? 'HPP kosong (dihitung Rp 0)' : null, { italic: true, color: 'FFB45309' });
    });
    xlPut(di, `A${diT}`, 'TOTAL');
    for (let c = 2; c <= 12; c++) xlPut(di, di.getRow(diT).getCell(c).address, null);
    const diSum = { H: d.revenue, J: d.cogs, K: d.revenue - d.cogs };
    Object.keys(diSum).forEach(c => xlF(di, `${c}${diT}`, `SUM(${c}5:${c}${diEnd})`, diSum[c]));
    xlTotal(di, diT, 12);
    di.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    di.autoFilter = `A4:L${diEnd}`;

    /* ===== LABA RUGI ===== */
    const lr = S['Laba Rugi'];
    xlSheetBase(lr, 'Laporan Laba Rugi', periode, [52, 22, 70]);
    xlHead(lr, 4, ['Uraian', 'Jumlah (Rp)', 'Catatan']);
    const lrRow = (r, label, f, res, o = {}) => {
        xlPut(lr, `A${r}`, label, { bold: !!o.bold, indent: o.indent, fill: o.fill });
        xlF(lr, `B${r}`, f, res, { bold: !!o.bold, fill: o.fill, fmt: o.fmt });
        xlPut(lr, `C${r}`, o.note || null, { italic: true, color: XL.grey, wrap: true, fill: o.fill });
    };
    lrRow(5, 'Pendapatan Penjualan', `${q('Penjualan')}I${pjT}`, d.revenue, { bold: true, note: 'Total penjualan setelah diskon (sheet Penjualan).' });
    lrRow(6, 'Diskon yang diberikan (info, sudah dikurangkan di atas)', `${q('Penjualan')}H${pjT}`, d.discount, { indent: 1, note: 'Diskon besar atau sering perlu dicek wajar atau tidaknya.' });
    lrRow(7, '(−) HPP / Modal Barang Terjual', `${q('Penjualan')}L${pjT}`, d.cogs, { note: 'Harga beli barang yang terjual. Dibekukan saat transaksi (sheet Detail Item).' });
    lrRow(8, 'LABA KOTOR', 'B5-B7', d.gross, { bold: true, fill: XL.soft });
    lrRow(9, 'Margin laba kotor', 'IF(B5=0,0,B8/B5)', d.revenue ? d.gross / d.revenue : 0, { fmt: '0.0%', indent: 1 });
    xlSection(lr, 10, 'BIAYA OPERASIONAL (diambil dari Buku Kas)', 3);
    const opexFirst = 11;
    d.opexCats.forEach((c, i) => {
        const r = opexFirst + i;
        const res = d.sum(e => e.group === 'Operasional' && e.cat === c, 'keluar');
        xlPut(lr, `A${r}`, c, { indent: 1 });
        xlF(lr, `B${r}`, `SUMIFS(${BK('I')},${BK('E')},"Operasional",${BK('F')},$A${r})`, res);
        xlPut(lr, `C${r}`, null);
    });
    const opexLast = opexFirst + d.opexCats.length - 1, opexT = opexLast + 1, netR = opexT + 1, stR = netR + 1;
    lrRow(opexT, 'Total Biaya Operasional', `SUM(B${opexFirst}:B${opexLast})`, d.opexTotal, { bold: true, fill: XL.soft, note: 'Pembelian stok, peralatan, dan prive BUKAN biaya (lihat catatan di bawah).' });
    lrRow(netR, 'LABA / (RUGI) BERSIH', `B8-B${opexT}`, d.net, { bold: true, fill: XL.amber, size: 12 });
    xlPut(lr, `A${stR}`, 'Status', { bold: true });
    xlPut(lr, `B${stR}`, { formula: `IF(B${netR}>0,"LABA",IF(B${netR}<0,"RUGI","IMPAS"))`, result: d.net > 0 ? 'LABA' : d.net < 0 ? 'RUGI' : 'IMPAS' }, { bold: true, align: 'center' });
    xlPut(lr, `C${stR}`, null);
    lr.addConditionalFormatting({ ref: `B${stR}`, rules: [
        { type: 'containsText', operator: 'containsText', text: 'RUGI', priority: 1, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'LABA', priority: 2, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } }] });
    lr.mergeCells(`A${stR + 2}:C${stR + 2}`);
    xlPut(lr, `A${stR + 2}`, 'Catatan: pembelian stok tidak langsung menjadi biaya. Uangnya berubah menjadi persediaan dan baru menjadi biaya (HPP) saat barang terjual. Pembelian mesin/peralatan dan prive (uang diambil pemilik) tidak mengurangi laba. Penjualan dicatat saat nota dibuat, termasuk QRIS.', { wrap: true, italic: true, color: XL.grey, border: false });
    lr.getRow(stR + 2).height = 44;
    const LR = { rev: 5, hpp: 7, gross: 8, opexT, net: netR, status: stR };

    /* ===== ARUS KAS ===== */
    const ak = S['Arus Kas'];
    xlSheetBase(ak, 'Laporan Arus Kas (Uang Masuk & Keluar)', periode, [58, 20, 22, 20]);
    xlHead(ak, 4, ['Uraian', W_LACI, W_REK, 'Total (Rp)']);
    let r = 5;
    const wl = 'laci', wr = 'rekening';
    const net2 = (w, cat, grp) => d.sum(e => e.wallet === w && e.cat === cat && e.group === grp, 'masuk') - d.sum(e => e.wallet === w && e.cat === cat && e.group === grp, 'keluar');
    xlPut(ak, `A${r}`, 'Saldo awal periode', { bold: true, fill: XL.soft });
    xlF(ak, `B${r}`, `${q('Buku Kas')}J${bkFirst}`, d.open.laci, { bold: true, fill: XL.soft });
    xlF(ak, `C${r}`, `${q('Buku Kas')}K${bkFirst}`, d.open.rekening, { bold: true, fill: XL.soft });
    xlF(ak, `D${r}`, `B${r}+C${r}`, d.open.laci + d.open.rekening, { bold: true, fill: XL.soft });
    const awalR = r++;
    const subtotals = [];
    const block = (title, grp, cats) => {
        xlSection(ak, r, title, 4); r++;
        const first = r;
        cats.forEach(cat => {
            const bL = net2(wl, cat, grp), bR = net2(wr, cat, grp);
            xlPut(ak, `A${r}`, cat, { indent: 1 });
            xlF(ak, `B${r}`, `SUMIFS(${BK('H')},${BK('D')},"${W_LACI}",${BK('E')},"${grp}",${BK('F')},$A${r})-SUMIFS(${BK('I')},${BK('D')},"${W_LACI}",${BK('E')},"${grp}",${BK('F')},$A${r})`, bL);
            xlF(ak, `C${r}`, `SUMIFS(${BK('H')},${BK('D')},"${W_REK}",${BK('E')},"${grp}",${BK('F')},$A${r})-SUMIFS(${BK('I')},${BK('D')},"${W_REK}",${BK('E')},"${grp}",${BK('F')},$A${r})`, bR);
            xlF(ak, `D${r}`, `B${r}+C${r}`, bL + bR);
            r++;
        });
        const last = r - 1;
        const tL = cats.reduce((s, c) => s + net2(wl, c, grp), 0), tR = cats.reduce((s, c) => s + net2(wr, c, grp), 0);
        xlPut(ak, `A${r}`, 'Subtotal ' + title.toLowerCase().replace('arus kas dari ', ''), { bold: true, fill: XL.soft });
        xlF(ak, `B${r}`, `SUM(B${first}:B${last})`, tL, { bold: true, fill: XL.soft });
        xlF(ak, `C${r}`, `SUM(C${first}:C${last})`, tR, { bold: true, fill: XL.soft });
        xlF(ak, `D${r}`, `B${r}+C${r}`, tL + tR, { bold: true, fill: XL.soft });
        subtotals.push({ row: r, l: tL, r: tR });
        r++;
    };
    block('ARUS KAS DARI OPERASIONAL (jual, beli stok, biaya)', 'Operasional', [CAT_JUAL_T, CAT_JUAL_Q, CAT_STOK, ...d.opexCats]);
    block('ARUS KAS DARI INVESTASI (mesin / peralatan)', 'Investasi', [CAT_ALAT]);
    block('ARUS KAS DARI PENDANAAN (modal masuk & prive)', 'Pendanaan', [...d.fundIn, CAT_PRIVE]);
    block('PINDAH DANA ANTAR DOMPET (setor / tarik tunai)', 'Pindah Dana', [CAT_PIN_IN, CAT_PIN_OUT]);
    const sumL = subtotals.reduce((s, x) => s + x.l, 0), sumR = subtotals.reduce((s, x) => s + x.r, 0);
    const naikR = r;
    xlPut(ak, `A${r}`, 'KENAIKAN / (PENURUNAN) KAS', { bold: true, fill: XL.amber });
    xlF(ak, `B${r}`, subtotals.map(x => `B${x.row}`).join('+'), sumL, { bold: true, fill: XL.amber });
    xlF(ak, `C${r}`, subtotals.map(x => `C${x.row}`).join('+'), sumR, { bold: true, fill: XL.amber });
    xlF(ak, `D${r}`, `B${r}+C${r}`, sumL + sumR, { bold: true, fill: XL.amber });
    r++;
    const akhirR = r;
    xlPut(ak, `A${r}`, 'SALDO AKHIR PERIODE (seharusnya ada)', { bold: true, fill: XL.green, size: 11 });
    xlF(ak, `B${r}`, `B${awalR}+B${naikR}`, d.closing.laci, { bold: true, fill: XL.green, size: 11 });
    xlF(ak, `C${r}`, `C${awalR}+C${naikR}`, d.closing.rekening, { bold: true, fill: XL.green, size: 11 });
    xlF(ak, `D${r}`, `B${r}+C${r}`, d.closing.laci + d.closing.rekening, { bold: true, fill: XL.green, size: 11 });
    r++;
    const cekR = r;
    xlPut(ak, `A${r}`, 'Pemeriksaan: saldo akhir sama dengan Buku Kas?', { italic: true });
    xlF(ak, `B${r}`, `B${akhirR}-${q('Buku Kas')}J${bkEnd}`, 0, { italic: true });
    xlF(ak, `C${r}`, `C${akhirR}-${q('Buku Kas')}K${bkEnd}`, 0, { italic: true });
    xlPut(ak, `D${r}`, { formula: `IF(AND(ABS(B${r})<0.5,ABS(C${r})<0.5),"COCOK","SELISIH")`, result: 'COCOK' }, { bold: true, align: 'center' });
    r += 2;

    xlSection(ak, r, 'KENAPA LABA TIDAK SAMA DENGAN UANG DI TANGAN? (rekonsiliasi)', 4); r++;
    const recFirst = r;
    const stokOut = d.sum(e => e.cat === CAT_STOK, 'keluar'), alatOut = d.sum(e => e.cat === CAT_ALAT, 'keluar');
    const modalIn = d.sum(e => e.group === 'Pendanaan', 'masuk'), priveOut = d.sum(e => e.cat === CAT_PRIVE, 'keluar');
    const recRows = [
        ['Laba / (rugi) bersih periode', `${q('Laba Rugi')}B${LR.net}`, d.net],
        ['(−) Uang dipakai beli stok yang BELUM terjual (kenaikan persediaan)', `-(SUMIFS(${BK('I')},${BK('F')},"${CAT_STOK}")-${q('Laba Rugi')}B${LR.hpp})`, -(stokOut - d.cogs)],
        ['(−) Pembelian mesin / peralatan', `-SUMIFS(${BK('I')},${BK('F')},"${CAT_ALAT}")`, -alatOut],
        ['(+) Modal masuk (uang dari pemilik / pinjaman)', `SUMIFS(${BK('H')},${BK('E')},"Pendanaan")`, modalIn],
        ['(−) Prive (uang diambil pemilik)', `-SUMIFS(${BK('I')},${BK('F')},"${CAT_PRIVE}")`, -priveOut]
    ];
    recRows.forEach(([lab, f, res]) => {
        xlPut(ak, `A${r}`, lab, { indent: 1 }); xlPut(ak, `B${r}`, null); xlPut(ak, `C${r}`, null);
        xlF(ak, `D${r}`, f, res); r++;
    });
    const recSum = recRows.reduce((s, x) => s + x[2], 0);
    const recT = r;
    xlPut(ak, `A${r}`, '= Kenaikan kas menurut rekonsiliasi', { bold: true, fill: XL.soft }); xlPut(ak, `B${r}`, null, { fill: XL.soft }); xlPut(ak, `C${r}`, null, { fill: XL.soft });
    xlF(ak, `D${r}`, `SUM(D${recFirst}:D${r - 1})`, recSum, { bold: true, fill: XL.soft });
    r++;
    xlPut(ak, `A${r}`, 'Selisih dengan Kenaikan Kas di atas (harus 0)', { italic: true }); xlPut(ak, `B${r}`, null); xlPut(ak, `C${r}`, null);
    xlF(ak, `D${r}`, `D${recT}-D${naikR}`, recSum - (sumL + sumR), { italic: true });
    const recChk = r;
    r++;
    xlPut(ak, `A${r}`, 'Status rekonsiliasi', { italic: true }); xlPut(ak, `B${r}`, null); xlPut(ak, `C${r}`, null);
    xlPut(ak, `D${r}`, { formula: `IF(ABS(D${recChk})<0.5,"COCOK","SELISIH")`, result: Math.abs(recSum - (sumL + sumR)) < 0.5 ? 'COCOK' : 'SELISIH' }, { bold: true, align: 'center' });
    const recStatusRow = r;
    [cekR, recStatusRow].forEach(rr0 => ak.addConditionalFormatting({ ref: `D${rr0}`, rules: [
        { type: 'containsText', operator: 'containsText', text: 'SELISIH', priority: 1, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'COCOK', priority: 2, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } }] }));
    ak.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    const AK = { akhir: akhirR, cek: cekR, recChk, recStatus: recStatusRow, naik: naikR };

    /* ===== LACI HARIAN ===== */
    const lc = S['Laci Harian'];
    const days = [...new Set(d.events.map(e => e.date))].sort();
    const lcFirst = 5, lcEnd = 4 + Math.max(days.length, 1);
    xlSheetBase(lc, 'Uang di Laci: Seharusnya vs Kenyataan', periode, [13, 17, 17, 17, 17, 19, 19, 19, 15, 18, 34]);
    lc.mergeCells('A3:K3');
    xlPut(lc, 'A3', 'CARA PAKAI: saat tutup toko, hitung uang tunai di laci lalu isi kolom KUNING "Uang Fisik". Selisih dan status terhitung otomatis. Contoh: seharusnya 350.000, fisik 345.000, maka selisih −5.000 (KURANG).', { wrap: true, fill: XL.amber, color: XL.ink, border: false });
    lc.getRow(3).height = 32;
    xlHead(lc, 4, ['Tanggal', 'Saldo Awal Laci (Rp)', 'Penjualan Tunai (Rp)', 'Modal / Dana Masuk (Rp)', 'Pengeluaran: stok, biaya, alat (Rp)', 'Prive & Setor / Pindah Keluar (Rp)', 'SEHARUSNYA di Laci (Rp)', 'Uang Fisik Dihitung (isi di sini)', 'Selisih (Rp)', 'Status', 'Catatan kasir']);
    const L = { w: `${BK('D')},"${W_LACI}"` };
    let prevClose = d.open.laci;
    if (!days.length) for (let c = 1; c <= 11; c++) xlPut(lc, lc.getRow(5).getCell(c).address, null);
    days.forEach((day, i) => {
        const rr1 = lcFirst + i;
        const evL = d.events.filter(e => e.date === day && e.wallet === 'laci');
        const sj = (g, f, cat) => evL.filter(e => (g ? e.group === g : true) && (cat ? e.cat === cat : true)).reduce((s, e) => s + e[f], 0);
        const penj = sj('Operasional', 'masuk', CAT_JUAL_T);
        const dana = sj('Pendanaan', 'masuk') + sj('Pindah Dana', 'masuk');
        const keluar1 = sj('Operasional', 'keluar') + sj('Investasi', 'keluar');
        const keluar2 = sj('Pendanaan', 'keluar') + sj('Pindah Dana', 'keluar');
        const close = prevClose + penj + dana - keluar1 - keluar2;
        xlPut(lc, `A${rr1}`, xlUtcDate(day), { fmt: XL_DATE, align: 'center' });
        if (i === 0) xlF(lc, `B${rr1}`, `${q('Buku Kas')}J${bkFirst}`, prevClose); else xlF(lc, `B${rr1}`, `G${rr1 - 1}`, prevClose);
        xlF(lc, `C${rr1}`, `SUMIFS(${BK('H')},${BK('B')},$A${rr1},${L.w},${BK('F')},"${CAT_JUAL_T}")`, penj);
        xlF(lc, `D${rr1}`, `SUMIFS(${BK('H')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Pendanaan")+SUMIFS(${BK('H')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Pindah Dana")`, dana);
        xlF(lc, `E${rr1}`, `SUMIFS(${BK('I')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Operasional")+SUMIFS(${BK('I')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Investasi")`, keluar1);
        xlF(lc, `F${rr1}`, `SUMIFS(${BK('I')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Pendanaan")+SUMIFS(${BK('I')},${BK('B')},$A${rr1},${L.w},${BK('E')},"Pindah Dana")`, keluar2);
        xlF(lc, `G${rr1}`, `B${rr1}+C${rr1}+D${rr1}-E${rr1}-F${rr1}`, close, { bold: true, fill: XL.green });
        const h = xlPut(lc, `H${rr1}`, null, { fmt: XL_NUM, fill: XL.yellow, color: XL.blue, bold: true });
        h.dataValidation = { type: 'decimal', operator: 'greaterThanOrEqual', allowBlank: true, formulae: [0], showErrorMessage: true, errorTitle: 'Angka saja', error: 'Isi dengan nominal uang fisik (angka, tanpa titik).' };
        xlF(lc, `I${rr1}`, `IF(H${rr1}="","",H${rr1}-G${rr1})`, '');
        xlPut(lc, `J${rr1}`, { formula: `IF(H${rr1}="","Belum dihitung",IF(ABS(I${rr1})<1,"COCOK",IF(I${rr1}<0,"KURANG","LEBIH")))`, result: 'Belum dihitung' }, { bold: true, align: 'center' });
        xlPut(lc, `K${rr1}`, null);
        prevClose = close;
    });
    const lcT = lcEnd + 1;
    xlPut(lc, `A${lcT}`, 'Akhir periode');
    for (let c = 2; c <= 11; c++) xlPut(lc, lc.getRow(lcT).getCell(c).address, null);
    xlPut(lc, `F${lcT}`, 'Seharusnya di laci:', { bold: true, align: 'right' });
    xlF(lc, `G${lcT}`, days.length ? `G${lcEnd}` : `${q('Buku Kas')}J${bkFirst}`, days.length ? prevClose : d.open.laci, { bold: true });
    xlTotal(lc, lcT, 11);
    lc.addConditionalFormatting({ ref: `J${lcFirst}:J${lcEnd}`, rules: [
        { type: 'containsText', operator: 'containsText', text: 'KURANG', priority: 1, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'LEBIH', priority: 2, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.amber } }, font: { color: { argb: 'FFB45309' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'COCOK', priority: 3, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } }] });
    lc.views = [{ state: 'frozen', ySplit: 4, xSplit: 1, showGridLines: false }];

    /* ===== PRODUK TERJUAL ===== */
    const pr = S['Produk Terjual'];
    const prEnd = 4 + Math.max(d.prods.length, 1), prT = prEnd + 1;
    xlSheetBase(pr, 'Produk & Layanan Terjual (Urut Pendapatan Terbesar)', periode, [10, 36, 26, 12, 10, 17, 16, 16, 11, 12]);
    xlHead(pr, 4, ['Peringkat', 'Produk / Layanan', 'Kategori', 'Terjual (Qty)', 'Satuan', 'Pendapatan (Rp)', 'HPP (Rp)', 'Laba (Rp)', 'Margin', '% dari Omset']);
    if (!d.prods.length) for (let c = 1; c <= 10; c++) xlPut(pr, pr.getRow(5).getCell(c).address, null);
    d.prods.forEach((p, i) => {
        const rw = 5 + i;
        xlPut(pr, `A${rw}`, i + 1, { align: 'center' });
        xlPut(pr, `B${rw}`, p.name);
        xlPut(pr, `C${rw}`, p.cat || '-');
        xlF(pr, `D${rw}`, `SUMPRODUCT((${DI('C')}=$B${rw})*${DI('E')})`, p.qty, { fmt: '#,##0' });
        xlPut(pr, `E${rw}`, p.unit || '', { align: 'center' });
        xlF(pr, `F${rw}`, `SUMPRODUCT((${DI('C')}=$B${rw})*${DI('H')})`, p.rev);
        xlF(pr, `G${rw}`, `SUMPRODUCT((${DI('C')}=$B${rw})*${DI('J')})`, p.cogs);
        xlF(pr, `H${rw}`, `F${rw}-G${rw}`, p.rev - p.cogs);
        xlF(pr, `I${rw}`, `IF(F${rw}=0,0,H${rw}/F${rw})`, p.rev ? (p.rev - p.cogs) / p.rev : 0, { fmt: '0.0%' });
        xlF(pr, `J${rw}`, `IF(F$${prT}=0,0,F${rw}/F$${prT})`, d.revenue ? p.rev / d.revenue : 0, { fmt: '0.0%' });
    });
    xlPut(pr, `A${prT}`, 'TOTAL');
    for (let c = 2; c <= 10; c++) xlPut(pr, pr.getRow(prT).getCell(c).address, null);
    xlF(pr, `F${prT}`, `SUM(F5:F${prEnd})`, d.revenue);
    xlF(pr, `G${prT}`, `SUM(G5:G${prEnd})`, d.cogs);
    xlF(pr, `H${prT}`, `F${prT}-G${prT}`, d.revenue - d.cogs);
    xlF(pr, `I${prT}`, `IF(F${prT}=0,0,H${prT}/F${prT})`, d.revenue ? (d.revenue - d.cogs) / d.revenue : 0, { fmt: '0.0%' });
    xlTotal(pr, prT, 10);
    xlPut(pr, `B${prT + 1}`, 'Pemeriksaan: total pendapatan = total sheet Penjualan?', { italic: true, border: false });
    xlPut(pr, `F${prT + 1}`, { formula: `IF(ABS(F${prT}-${q('Penjualan')}I${pjT})<1,"COCOK","SELISIH")`, result: 'COCOK' }, { bold: true, align: 'center', border: false });
    pr.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

    /* ===== STOK PERSEDIAAN ===== */
    const st = S['Stok Persediaan'];
    const stEnd = 4 + Math.max(products.length, 1), stT = stEnd + 1;
    xlSheetBase(st, 'Stok & Nilai Persediaan', `Posisi stok saat file dibuat (${new Date().toLocaleString('id-ID')}). Bukan per tanggal periode.`, [34, 26, 10, 12, 18, 18, 16, 18, 12, 44]);
    xlHead(st, 4, ['Produk / Layanan', 'Kategori', 'Satuan', 'Stok', 'Harga Beli / Satuan (Rp)', 'Nilai Persediaan (Rp)', 'Harga Jual (Rp)', 'Nilai Jual Stok (Rp)', 'Status', 'Catatan']);
    let invSum = 0, saleSum = 0;
    products.forEach((p, i) => {
        const rw = 5 + i, m = getMaterial(p), stt = stockStatus(p), svc = isService(p);
        const stok = availableStock(p), own = m ? 0 : ownUnitCost(p);
        xlPut(st, `A${rw}`, p.name);
        xlPut(st, `B${rw}`, p.category || '-');
        xlPut(st, `C${rw}`, p.unit || '', { align: 'center' });
        xlPut(st, `D${rw}`, stok, { fmt: '#,##0', align: 'center' });
        xlPut(st, `E${rw}`, own, { fmt: XL_NUM, color: XL.blue });
        xlF(st, `F${rw}`, `MAX(D${rw},0)*E${rw}`, Math.max(stok, 0) * own);
        xlPut(st, `G${rw}`, p.price, { fmt: XL_NUM });
        const nj = svc ? 0 : Math.max(stok, 0) * p.price;
        if (svc) xlPut(st, `H${rw}`, 0, { fmt: XL_NUM }); else xlF(st, `H${rw}`, `MAX(D${rw},0)*G${rw}`, nj);
        xlPut(st, `I${rw}`, stt === 'out' ? 'HABIS' : stt === 'low' ? 'MENIPIS' : 'Aman', { align: 'center', bold: stt !== 'ok', color: stt === 'out' ? 'FFB91C1C' : stt === 'low' ? 'FFB45309' : XL.ink });
        xlPut(st, `J${rw}`, m ? `Memakai ${p.materialQty} ${m.unit} ${m.name}; nilainya ada di stok bahan.` : (svc ? 'Layanan: tidak dihitung sebagai nilai jual stok.' : (own > 0 ? null : 'Harga beli belum diisi.')), { italic: true, color: XL.grey });
        invSum += Math.max(stok, 0) * own; saleSum += nj;
    });
    if (!products.length) for (let c = 1; c <= 10; c++) xlPut(st, st.getRow(5).getCell(c).address, null);
    xlPut(st, `A${stT}`, 'TOTAL');
    for (let c = 2; c <= 10; c++) xlPut(st, st.getRow(stT).getCell(c).address, null);
    xlF(st, `F${stT}`, `SUM(F5:F${stEnd})`, invSum);
    xlF(st, `H${stT}`, `SUM(H5:H${stEnd})`, saleSum);
    xlTotal(st, stT, 10);
    st.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
    st.autoFilter = `A4:J${stEnd}`;

    /* ===== TRANSAKSI DIHAPUS ===== */
    const td = S['Transaksi Dihapus'];
    const tdEnd = 4 + Math.max(d.deleted.length, 1), tdT = tdEnd + 1;
    xlSheetBase(td, 'Transaksi yang Dihapus (Jejak Audit)', periode + '  ·  hanya penghapusan yang dilakukan di perangkat ini', [6, 18, 28, 24, 18, 20, 10, 15, 50, 18]);
    xlHead(td, 4, ['No', 'Dihapus Pada', 'Dihapus Oleh', 'ID Nota', 'Waktu Transaksi', 'Pelanggan', 'Metode', 'Total (Rp)', 'Isi Nota', 'Stok Dikembalikan']);
    if (!d.deleted.length) { for (let c = 1; c <= 10; c++) xlPut(td, td.getRow(5).getCell(c).address, null); xlPut(td, 'B5', '(tidak ada transaksi dihapus)', { italic: true, color: XL.grey }); }
    d.deleted.forEach((l, i) => {
        const rw = 5 + i;
        xlPut(td, `A${rw}`, i + 1, { align: 'center' });
        xlPut(td, `B${rw}`, xlIsoToDate(l.deletedAt), { fmt: XL_DT, align: 'center' });
        xlPut(td, `C${rw}`, l.by || '-');
        xlPut(td, `D${rw}`, l.id);
        xlPut(td, `E${rw}`, l.trxAt ? xlIsoToDate(l.trxAt) : '-', { fmt: XL_DT, align: 'center' });
        xlPut(td, `F${rw}`, l.customer || '-');
        xlPut(td, `G${rw}`, l.method === 'qris' ? 'QRIS' : 'Tunai', { align: 'center' });
        xlPut(td, `H${rw}`, l.total, { fmt: XL_NUM });
        xlPut(td, `I${rw}`, l.items || '-', { wrap: true });
        xlPut(td, `J${rw}`, l.restored ? 'Ya' : 'Tidak', { align: 'center' });
    });
    xlPut(td, `A${tdT}`, 'TOTAL');
    for (let c = 2; c <= 10; c++) xlPut(td, td.getRow(tdT).getCell(c).address, null);
    xlF(td, `H${tdT}`, `SUM(H5:H${tdEnd})`, d.deleted.reduce((s, l) => s + l.total, 0));
    xlTotal(td, tdT, 10);
    td.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

    /* ===== RINGKASAN ===== */
    const rs = S['Ringkasan'];
    xlSheetBase(rs, 'PRINT INSYA: Laporan Keuangan', periode, [50, 22, 18, 78]);
    const line = (row, label, f, res, o = {}) => {
        xlPut(rs, `A${row}`, label, { bold: !!o.bold, fill: o.fill, indent: o.indent });
        xlF(rs, `B${row}`, f, res, { bold: !!o.bold, fill: o.fill, fmt: o.fmt, size: o.size });
        xlPut(rs, `C${row}`, o.status || null, { bold: true, align: 'center', fill: o.fill });
        xlPut(rs, `D${row}`, o.note || null, { italic: true, color: XL.grey, wrap: true, fill: o.fill });
    };
    xlSection(rs, 4, 'A. POSISI UANG DI AKHIR PERIODE', 4);
    line(5, 'Uang di LACI seharusnya', `${q('Arus Kas')}B${AK.akhir}`, d.closing.laci, { bold: true, fill: XL.green, size: 12, note: 'Hitung uang fisik di laci lalu isi di sheet "Laci Harian" untuk melihat selisih / kebocoran.' });
    line(6, 'Saldo Rekening / QRIS seharusnya', `${q('Arus Kas')}C${AK.akhir}`, d.closing.rekening, { bold: true, note: 'Cocokkan dengan mutasi bank / dashboard QRIS. Belum dipotong biaya QRIS dan jeda pencairan.' });
    line(7, 'Total kas', 'B5+B6', d.closing.laci + d.closing.rekening, { bold: true, fill: XL.soft });
    line(8, 'Nilai persediaan barang (stok saat ini × harga beli)', `${q('Stok Persediaan')}F${stT}`, invSum, { note: 'Posisi stok saat file dibuat, bukan per tanggal periode.' });
    xlSection(rs, 10, 'B. HASIL USAHA PERIODE INI', 4);
    line(11, 'Omset (penjualan setelah diskon)', `${q('Laba Rugi')}B${LR.rev}`, d.revenue);
    line(12, '(−) HPP / modal barang terjual', `${q('Laba Rugi')}B${LR.hpp}`, d.cogs);
    line(13, 'Laba kotor', `${q('Laba Rugi')}B${LR.gross}`, d.gross, { bold: true });
    line(14, '(−) Biaya operasional', `${q('Laba Rugi')}B${LR.opexT}`, d.opexTotal);
    line(15, 'LABA / (RUGI) BERSIH', `${q('Laba Rugi')}B${LR.net}`, d.net, { bold: true, fill: XL.amber, size: 12, note: 'Laba bukan sama dengan uang di tangan. Lihat penjelasannya di sheet "Arus Kas" bagian rekonsiliasi.' });
    xlPut(rs, 'C15', { formula: `${q('Laba Rugi')}B${LR.status}`, result: d.net > 0 ? 'LABA' : d.net < 0 ? 'RUGI' : 'IMPAS' }, { bold: true, align: 'center', fill: XL.amber });
    xlSection(rs, 17, 'C. ARUS UANG PERIODE INI', 4);
    const inRes = d.sum(e => e.group !== 'Pindah Dana', 'masuk'), outRes = d.sum(e => e.group !== 'Pindah Dana', 'keluar');
    line(18, 'Uang masuk (penjualan + modal)', `SUMIFS(${BK('H')},${BK('E')},"<>Saldo Awal",${BK('E')},"<>Pindah Dana")`, inRes);
    line(19, 'Uang keluar (stok, biaya, peralatan, prive)', `SUMIFS(${BK('I')},${BK('E')},"<>Saldo Awal",${BK('E')},"<>Pindah Dana")`, outRes);
    line(20, 'Kenaikan / (penurunan) kas', 'B18-B19', inRes - outRes, { bold: true, fill: XL.soft, note: 'Pindah dana antar laci dan rekening tidak dihitung karena hanya memindahkan uang.' });
    xlSection(rs, 22, 'D. PEMERIKSAAN KEBOCORAN & KEWAJARAN', 4);
    xlHead(rs, 23, ['Pemeriksaan', 'Nilai', 'Status', 'Penjelasan']);
    const chk = (row, label, f, res, statusF, statusRes, note, fmt) => {
        xlPut(rs, `A${row}`, label, { wrap: true });
        xlF(rs, `B${row}`, f, res, { fmt: fmt || XL_NUM });
        xlPut(rs, `C${row}`, { formula: statusF, result: statusRes }, { bold: true, align: 'center' });
        xlPut(rs, `D${row}`, note, { italic: true, color: XL.grey, wrap: true });
        rs.getRow(row).height = 30;
    };
    chk(24, 'Arus kas cocok dengan Buku Kas (selisih)', `${q('Arus Kas')}B${AK.cek}+${q('Arus Kas')}C${AK.cek}`, 0, `${q('Arus Kas')}D${AK.cek}`, 'COCOK', 'Total semua uang masuk-keluar harus sama dengan saldo di Buku Kas.');
    chk(25, 'Laba → kas terjelaskan (selisih rekonsiliasi)', `${q('Arus Kas')}D${AK.recChk}`, 0, `${q('Arus Kas')}D${AK.recStatus}`, 'COCOK', 'Laba ditambah/dikurangi stok, peralatan, modal, dan prive harus sama dengan kenaikan kas.');
    const lcRange = `${q('Laci Harian')}J${lcFirst}:J${lcEnd}`, lcFisik = `${q('Laci Harian')}H${lcFirst}:H${lcEnd}`;
    chk(26, 'Hari dengan selisih laci (KURANG / LEBIH)', `COUNTIF(${lcRange},"KURANG")+COUNTIF(${lcRange},"LEBIH")`, 0, `IF(COUNT(${lcFisik})=0,"BELUM DIHITUNG",IF(B26=0,"OK","PERIKSA"))`, 'BELUM DIHITUNG', 'Isi uang fisik harian di sheet Laci Harian. Selisih KURANG = uang laci lebih sedikit dari catatan.', '0');
    chk(27, 'Transaksi dihapus pada periode (jumlah nota)', `COUNTA(${q('Transaksi Dihapus')}D5:D${tdEnd})`, d.deleted.length, `IF(B27=0,"OK","PERIKSA")`, d.deleted.length === 0 ? 'OK' : 'PERIKSA', 'Menghapus nota setelah uang diterima adalah celah kebocoran. Cek alasan tiap nota di sheet Transaksi Dihapus.', '0');
    chk(28, 'Nilai transaksi yang dihapus (Rp)', `${q('Transaksi Dihapus')}H${tdT}`, d.deleted.reduce((s, l) => s + l.total, 0), `IF(B28=0,"OK","PERIKSA")`, d.deleted.length === 0 ? 'OK' : 'PERIKSA', 'Total uang pada nota yang dihapus.');
    chk(29, 'Diskon yang diberikan (Rp)', `${q('Penjualan')}H${pjT}`, d.discount, `"INFO"`, 'INFO', 'Diskon sudah dikurangkan dari omset. Pastikan sesuai kebijakan toko.');
    chk(30, 'Baris penjualan tanpa HPP', `COUNTIF(${DI('L')},"HPP kosong*")`, d.noCostLines, `IF(B30=0,"OK","PERIKSA")`, d.noCostLines === 0 ? 'OK' : 'PERIKSA', 'Barang terjual tanpa harga beli membuat laba terlihat terlalu besar. Isi harga beli di Barang & Jasa.', '0');
    chk(31, 'Catatan modal lama tanpa keterangan laci / rekening', `COUNTIF(${BK('L')},"anggapan*")`, d.assumedCount, `IF(B31=0,"OK","INFO")`, d.assumedCount === 0 ? 'OK' : 'INFO', 'Catatan lama dianggap uang tunai (laci). Catatan baru selalu menyimpan dompetnya.', '0');
    const bookInv = d.stokAll - d.hppAll;
    xlPut(rs, 'A32', 'Persediaan menurut pembukuan (seluruh waktu): pembelian stok − HPP terjual', { wrap: true });
    xlF(rs, 'B32', `${Math.round(d.stokAll * 100) / 100}-${Math.round(d.hppAll * 100) / 100}`, bookInv, { color: XL.blue });
    xlPut(rs, 'C32', 'INFO', { bold: true, align: 'center' });
    xlPut(rs, 'D32', 'Angka seluruh waktu dari aplikasi (bukan hanya periode ini). Pembelian stok Rp ' + Math.round(d.stokAll).toLocaleString('id-ID') + ' dikurangi HPP terjual Rp ' + Math.round(d.hppAll).toLocaleString('id-ID') + '.', { italic: true, color: XL.grey, wrap: true });
    rs.getRow(32).height = 30;
    chk(33, 'Selisih persediaan: menurut stok − menurut pembukuan', `B8-B32`, invSum - bookInv, `IF(ABS(B33)<1,"OK","PERIKSA")`, Math.abs(invSum - bookInv) < 1 ? 'OK' : 'PERIKSA', 'Selisih biasanya dari stok awal atau penyesuaian stok yang tidak dicatat sebagai pembelian, atau stok hilang / rusak.');
    const negN = (d.closing.laci < 0 ? 1 : 0) + (d.closing.rekening < 0 ? 1 : 0);
    chk(34, 'Saldo laci atau rekening NEGATIF (jumlah dompet)', '(B5<0)+(B6<0)', negN, 'IF(B34=0,"OK","PERIKSA")', negN === 0 ? 'OK' : 'PERIKSA', 'Saldo negatif tidak mungkin di dunia nyata. Biasanya modal awal atau setoran belum dicatat: catat sebagai "Modal Masuk" di menu Modal, pilih dompetnya.', '0');
    rs.addConditionalFormatting({ ref: 'C15 C24:C34', rules: [
        { type: 'containsText', operator: 'containsText', text: 'PERIKSA', priority: 1, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'SELISIH', priority: 2, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'RUGI', priority: 3, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.red } }, font: { color: { argb: 'FFB91C1C' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'COCOK', priority: 4, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'OK', priority: 5, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } },
        { type: 'containsText', operator: 'containsText', text: 'LABA', priority: 6, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: XL.green } }, font: { color: { argb: 'FF047857' }, bold: true } } }] });
    rs.getRow(5).height = 24;

    /* ===== CATATAN ===== */
    const ct = S['Catatan'];
    xlSheetBase(ct, 'Catatan, Asumsi & Cara Membaca', periode, [4, 130]);
    const notes = [
        ['CARA MEMBACA FILE INI', null],
        ['1', 'Mulai dari sheet RINGKASAN: posisi uang (laci & rekening), hasil usaha, dan pemeriksaan kebocoran.'],
        ['2', 'ARUS KAS menjelaskan ke mana uang pergi: operasional, investasi, pendanaan, plus rekonsiliasi kenapa laba tidak sama dengan uang di tangan.'],
        ['3', 'LACI HARIAN: kolom kuning diisi kasir dengan uang fisik hasil hitung. Selisih KURANG berarti uang laci lebih sedikit dari catatan.'],
        ['4', 'BUKU KAS adalah buku besar: setiap uang masuk/keluar satu baris, dengan saldo berjalan per dompet. Semua sheet lain menarik angkanya dari sini.'],
        ['5', 'PENJUALAN, DETAIL ITEM, dan PRODUK TERJUAL menunjukkan apa yang terjual. STOK PERSEDIAAN menunjukkan nilai barang yang masih ada.'],
        ['ASUMSI & BATASAN (baca sebelum mengambil keputusan)', null],
        ['•', 'Dua dompet: Laci (tunai) dan Rekening / QRIS. Penjualan QRIS dianggap masuk rekening saat nota dibuat; biaya QRIS dan jeda pencairan tidak dihitung.'],
        ['•', 'Saldo awal laci/rekening dihitung dari SEMUA catatan sebelum tanggal mulai. Uang yang sudah ada sebelum memakai aplikasi harus dicatat sebagai "Modal Masuk" agar saldo awalnya benar.'],
        ['•', 'Catatan modal lama (dibuat sebelum ada pilihan dompet) dianggap tunai di laci, dan diberi tanda "anggapan" di Buku Kas.'],
        ['•', 'HPP dibekukan saat transaksi. Mengubah harga beli kemudian tidak mengubah laba nota lama. Barang tanpa harga beli dihitung HPP Rp 0 dan diberi tanda.'],
        ['•', 'Pembelian stok bukan biaya; menjadi HPP saat terjual. Pembelian peralatan dan prive tidak mengurangi laba.'],
        ['•', 'Jejak transaksi dihapus hanya mencatat penghapusan yang dilakukan di perangkat ini sejak fitur ini dipasang.'],
        ['•', 'Persediaan menurut stok vs pembukuan bisa berbeda karena stok awal, penyesuaian stok manual, atau barang hilang/rusak. Itu sinyal untuk dicek, bukan kesalahan hitung.'],
        ['•', 'Angka biru = angka masukan/hasil tarikan dari aplikasi; hitam = rumus. Semua total adalah rumus sehingga bisa ditelusuri.']
    ];
    notes.forEach(([a, b], i) => {
        const rw = 4 + i;
        if (b === null) { xlSection(ct, rw, a, 2); }
        else { xlPut(ct, `A${rw}`, a, { align: 'center', border: false }); xlPut(ct, `B${rw}`, b, { wrap: true, border: false }); ct.getRow(rw).height = Math.max(18, Math.ceil(b.length / 125) * 15); }
    });
    return wb;
}

/* ---------- Tampilan & tombol ---------- */
function exportRange() {
    const f = document.getElementById('ex-from').value, t = document.getElementById('ex-to').value;
    return exportBounds(f, t);
}
function setExportPreset(kind) {
    const now = new Date();
    const key = (y, m, d) => dateKey(new Date(y, m, d));
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    let from, to = key(y, m, d);
    if (kind === 'today') from = to;
    else if (kind === 'yesterday') { from = to = key(y, m, d - 1); }
    else if (kind === '7') from = key(y, m, d - 6);
    else if (kind === 'month') from = key(y, m, 1);
    else if (kind === 'lastmonth') { from = key(y, m - 1, 1); to = key(y, m, 0); }
    else if (kind === 'year') from = key(y, 0, 1);
    else { from = ''; to = ''; }
    document.getElementById('ex-from').value = from;
    document.getElementById('ex-to').value = to;
    document.querySelectorAll('.ex-preset').forEach(b => b.classList.toggle('ex-preset-on', b.dataset.k === kind));
    renderExportPreview();
}
function initExportTab() {
    if (!document.getElementById('ex-from').value && !document.getElementById('ex-to').value && !document.querySelector('.ex-preset-on')) setExportPreset('month');
    else renderExportPreview();
}
function renderExportPreview() {
    const { from, to } = exportRange();
    const d = financeData(from, to);
    const set = (id, v) => { document.getElementById(id).innerText = v; };
    document.getElementById('ex-range-info').innerText = `${fmtDateID(from)} s/d ${fmtDateID(to)}`;
    set('ex-laci', rupiah(d.closing.laci));
    set('ex-rek', rupiah(d.closing.rekening));
    set('ex-total', rupiah(d.closing.laci + d.closing.rekening));
    set('ex-omset', rupiah(d.revenue));
    set('ex-gross', rupiah(d.gross));
    const net = document.getElementById('ex-net');
    net.innerText = rupiah(d.net);
    net.className = 'text-2xl font-extrabold mt-1 ' + (d.net < 0 ? 'text-rose-600' : 'text-emerald-600');
    set('ex-count', `${d.sales.length} nota · ${d.events.length} catatan uang`);
    const flags = [];
    if (d.noCostLines) flags.push(`${d.noCostLines} baris penjualan belum punya harga beli (laba bisa terlalu besar)`);
    if (d.assumedCount) flags.push(`${d.assumedCount} catatan modal lama tanpa keterangan laci/rekening (dianggap tunai)`);
    if (d.deleted.length) flags.push(`${d.deleted.length} transaksi dihapus pada periode ini`);
    if (d.closing.laci < 0) flags.push('Saldo laci NEGATIF: ada uang keluar yang belum ditutup uang masuk. Biasanya modal awal laci belum dicatat di menu Modal.');
    if (d.closing.rekening < 0) flags.push('Saldo rekening NEGATIF: periksa modal awal atau pindah dana yang belum dicatat.');
    document.getElementById('ex-flags').innerHTML = flags.length
        ? flags.map(f => `<p class="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(f)}</p>`).join('')
        : '<p class="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-3 py-2"><i class="fa-solid fa-circle-check"></i> Tidak ada peringatan data pada periode ini.</p>';
}
async function exportExcel() {
    const btn = document.getElementById('ex-btn');
    const { from, to } = exportRange();
    btn.disabled = true;
    btn.classList.add('opacity-60');
    notify('Menyusun file Excel...', { type: 'info', duration: 2500 });
    try {
        const ExcelJS = await loadExcelJS();
        const wb = buildWorkbook(ExcelJS, financeData(from, to));
        const buf = await wb.xlsx.writeBuffer();
        const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `Laporan-Keuangan-PRINT-INSYA_${from}_sd_${to}.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        notify(`File Excel periode ${fmtDateID(from)} s/d ${fmtDateID(to)} diunduh.`, { type: 'success', duration: 6000 });
    } catch (e) {
        console.error(e);
        notify('Gagal membuat Excel: ' + (e.message || e), { type: 'danger', duration: 0 });
    } finally {
        btn.disabled = false;
        btn.classList.remove('opacity-60');
    }
}

/* =========================================================
   MULAI PENCATATAN BARU: hapus catatan sebelum tanggal tertentu + catat saldo awal
   ========================================================= */
function initResetTool() {
    const el = document.getElementById('rst-date');
    if (el && !el.value) { const n = new Date(); el.value = dateKey(new Date(n.getFullYear(), n.getMonth(), 1)); }
    renderResetPreview();
}
function resetScope() {
    const cut = document.getElementById('rst-date').value;
    if (!cut) return null;
    const trx = transactions.filter(t => dateKey(t.timestamp) < cut);
    const cap = capital.filter(c => c.date < cut);
    const bal = { laci: 0, rekening: 0 };
    buildCashEvents().filter(e => e.date < cut).forEach(e => { bal[e.wallet] += e.masuk - e.keluar; });
    return { cut, trx, cap, bal, trxSum: trx.reduce((s, t) => s + t.total, 0) };
}
function renderResetPreview() {
    const el = document.getElementById('rst-preview');
    if (!el) return;
    const sc = resetScope();
    if (!sc) { el.innerHTML = 'Pilih tanggal mulai.'; return; }
    el.innerHTML = `<p>Akan dihapus (tanggal sebelum <b>${fmtDateID(sc.cut)}</b>): <b>${sc.trx.length}</b> transaksi (total ${rupiah(sc.trxSum)}) dan <b>${sc.cap.length}</b> catatan modal/pengeluaran.</p>
        <p>Saldo menurut catatan yang akan dihapus itu: laci <b>${rupiah(sc.bal.laci)}</b>, rekening/QRIS <b>${rupiah(sc.bal.rekening)}</b>. Angka ini yang tadinya muncul sebagai "saldo awal" di Excel.</p>
        <p>Catatan pada tanggal ${fmtDateID(sc.cut)} dan sesudahnya <b>tidak</b> dihapus.</p>`;
}
function startFreshRecords() {
    const sc = resetScope();
    if (!sc) return alert('Pilih tanggal mulai dulu.');
    const laci = Math.max(0, Math.round(parseFloat(document.getElementById('rst-laci').value) || 0));
    const rek = Math.max(0, Math.round(parseFloat(document.getElementById('rst-rek').value) || 0));
    if (!sc.trx.length && !sc.cap.length && !laci && !rek) return alert('Tidak ada catatan sebelum tanggal itu dan tidak ada saldo awal untuk dicatat.');
    const ket = `Akan MENGHAPUS ${sc.trx.length} transaksi dan ${sc.cap.length} catatan modal sebelum ${fmtDateID(sc.cut)}.\n` +
        `Saldo awal yang akan dicatat: laci ${rupiah(laci)}, rekening/QRIS ${rupiah(rek)}.\n\nSebuah file cadangan akan diunduh dulu.\nKetik HAPUS untuk melanjutkan.`;
    const jawab = prompt(ket);
    if (jawab === null) return;
    if (String(jawab).trim().toUpperCase() !== 'HAPUS') return alert('Dibatalkan: kata HAPUS tidak diketik.');

    exportBackup();                                   // pengaman: cadangan penuh sebelum menghapus

    const trxIds = sc.trx.map(t => t.id);
    const capIds = sc.cap.map(c => c.id);
    transactions = transactions.filter(t => !trxIds.includes(t.id));
    trxIds.forEach(id => removeTrx(id));              // juga mencatat batu nisan cloud
    capital = capital.filter(c => !capIds.includes(c.id));
    capIds.forEach(id => cloudDeleteDoc('capital', id));

    const now = new Date().toISOString();
    const mk = (wallet, amount, label) => ({
        id: 'c-' + Date.now() + '-' + wallet, date: sc.cut, type: 'masuk', category: 'Modal Toko',
        note: `Saldo awal ${label} (mulai pencatatan baru)`, amount, wallet, createdAt: now
    });
    if (laci > 0) capital.push(mk('laci', laci, 'laci'));
    if (rek > 0) capital.push(mk('rekening', rek, 'rekening / QRIS'));
    saveCapital();
    try { localStorage.setItem('insya_last_reset', JSON.stringify({ at: now, cut: sc.cut, trx: trxIds.length, cap: capIds.length, laci, rek })); } catch (e) { /* abaikan */ }

    document.getElementById('rst-laci').value = '';
    document.getElementById('rst-rek').value = '';
    afterRemoteTrx(); afterRemoteCapital();
    renderResetPreview(); renderStorageInfo();
    notify(`${trxIds.length} transaksi dan ${capIds.length} catatan lama dihapus. Saldo awal laci ${rupiah(laci)} sudah dicatat. Cadangan sebelum penghapusan sudah diunduh.`, { type: 'success', title: 'Pencatatan Baru Dimulai', duration: 12000 });
}

/* =========================================================
   KEYBOARD: panah + Enter di seluruh aplikasi
   ---------------------------------------------------------
   - Panah  : pindah ke tombol / kolom terdekat sesuai arah (di dalam kolom isian, panah yang
              dipakai untuk mengetik tetap berfungsi: kiri-kanan di kolom teks, atas-bawah di
              kolom angka dan pilihan)
   - Enter  : pilih tombol / lanjut ke kolom berikutnya,  Esc: keluar dari kolom isian
   - F2 Print & Pengetikan · F3 cari barang · F4 nominal bayar · F8 atau Ctrl+Enter proses
   - Alt+1..8 pindah menu · F1 atau ? bantuan
   ========================================================= */
const KB_TABS = ['kasir', 'laporan-harian', 'laporan-audit', 'riwayat', 'produk', 'modal', 'ekspor', 'pengaturan'];
const KB_MODALS = ['product-modal', 'capital-modal', 'delete-trx-modal', 'restock-modal', 'receipt-modal', 'qris-bill'];
const kbEl = id => document.getElementById(id);

function initKeyboard() { document.addEventListener('keydown', kbOnKey); }

function kbOpenModal() {
    for (const id of KB_MODALS) { const m = kbEl(id); if (m && !m.classList.contains('hidden')) return m; }
    return null;
}
function kbTab() {
    const t = [...document.querySelectorAll('.tab-content')].find(x => !x.classList.contains('hidden'));
    return t ? t.id.replace('tab-', '') : '';
}
function kbTyping(el) {
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}
function kbVisible(el) {
    if (!el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
}
function kbFocusables(scope) {
    return [...scope.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
        .filter(el => !el.disabled && el.tabIndex >= 0 && el.type !== 'hidden' && !el.closest('#print-area') && !el.closest('#kb-help') && kbVisible(el));
}
function kbFocus(el) {
    if (!el) return;
    el.focus();
    if (el.tagName === 'INPUT' && ['text', 'search', 'number', 'tel'].includes((el.type || 'text').toLowerCase())) { try { el.select(); } catch (e) { /* abaikan */ } }
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* abaikan */ }
}
// Apakah tombol panah ini dipakai kolom isian itu sendiri?
function kbArrowIsNative(el, key) {
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'SELECT') return key === 'ArrowUp' || key === 'ArrowDown';
    if (el.tagName === 'INPUT') {
        const t = (el.type || 'text').toLowerCase();
        if (['date', 'time', 'datetime-local', 'month', 'week', 'range'].includes(t)) return true;
        if (t === 'number') return key === 'ArrowUp' || key === 'ArrowDown';
        if (['checkbox', 'radio', 'button', 'submit', 'file', 'color'].includes(t)) return false;
        return key === 'ArrowLeft' || key === 'ArrowRight';
    }
    return false;
}

// Pindah fokus ke elemen terdekat pada arah panah
function kbMove(key) {
    const scope = kbOpenModal() || document.body;
    const list = kbFocusables(scope);
    if (!list.length) return;
    let cur = document.activeElement;
    if (!cur || cur === document.body || !list.includes(cur)) {
        const tab = scope === document.body ? document.querySelector('.tab-content:not(.hidden)') : scope;
        kbFocus(list.find(x => tab && tab.contains(x)) || list[0]);
        return;
    }
    const a = cur.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestScore = Infinity;
    list.forEach(c => {
        if (c === cur) return;
        const b = c.getBoundingClientRect();
        const bx = b.left + b.width / 2, by = b.top + b.height / 2;
        const dx = bx - ax, dy = by - ay;
        let primary, gap, off;
        if (key === 'ArrowRight') { if (dx <= 4) return; primary = Math.max(0, b.left - a.right) + dx * 0.01; gap = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)); off = Math.abs(dy); }
        else if (key === 'ArrowLeft') { if (dx >= -4) return; primary = Math.max(0, a.left - b.right) - dx * 0.01; gap = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)); off = Math.abs(dy); }
        else if (key === 'ArrowDown') { if (dy <= 4) return; primary = Math.max(0, b.top - a.bottom) + dy * 0.01; gap = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)); off = Math.abs(dx); }
        else { if (dy >= -4) return; primary = Math.max(0, a.top - b.bottom) - dy * 0.01; gap = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)); off = Math.abs(dx); }
        const score = primary + gap * 4 + off * 0.25;
        if (score < bestScore) { bestScore = score; best = c; }
    });
    if (best) kbFocus(best);
}

function kbHome() {   // kembali ke "mode navigasi" di layar kasir
    kbFocus(document.querySelector('.mode-btn.mode-active') || kbEl('mode-btn-print'));
}
function kbToggleHelp(force) {
    const h = kbEl('kb-help');
    const show = force === undefined ? h.classList.contains('hidden') : force;
    h.classList.toggle('hidden', !show);
    if (show) { const b = kbEl('kb-help-close'); if (b) b.focus(); }
}
function kbRefocusCart(id, fallbackIdx) {
    const rows = [...document.querySelectorAll('#cart-items-container [data-cart-id]')];
    const row = rows.find(r => r.dataset.cartId === id) || rows[Math.min(fallbackIdx || 0, rows.length - 1)];
    if (row) row.focus(); else kbFocus(kbEl('checkout-btn'));
}

function kbOnKey(e) {
    if (e.defaultPrevented || e.isComposing) return;
    const app = kbEl('app');
    if (!app || app.classList.contains('hidden')) return;
    const k = e.key, el = e.target;
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;

    // bantuan
    if (k === 'F1' || (k === '?' && !kbTyping(el) && plain)) { e.preventDefault(); kbToggleHelp(); return; }
    if (!kbEl('kb-help').classList.contains('hidden')) { if (k === 'Escape') { e.preventDefault(); kbToggleHelp(false); } return; }

    // kartu barang (div role=button): Enter / Spasi = klik
    if ((k === 'Enter' || k === ' ') && el.getAttribute && el.getAttribute('role') === 'button' && el.tagName !== 'BUTTON') { e.preventDefault(); el.click(); return; }

    // Enter di kolom isian = lanjut ke kolom berikutnya (alur kasir)
    if (k === 'Enter' && !e.ctrlKey && !e.shiftKey && !e.altKey && !kbOpenModal()) {
        const id = el.id;
        if (id === 'print-service-select') { e.preventDefault(); kbFocus(kbEl('print-qty')); return; }
        if (id === 'print-qty') { e.preventDefault(); addPrintToCart(); kbFocus(kbEl('print-service-select')); return; }
        if (id === 'pos-search') { e.preventDefault(); const c = document.querySelector('#pos-catalog-grid [role="button"]'); if (c) kbFocus(c); return; }
        if (id === 'cart-customer' || id === 'cart-discount') { e.preventDefault(); kbFocus(paymentMethod === 'cash' ? kbEl('cart-pay-amount') : kbEl('checkout-btn')); return; }
        if (el.closest && el.closest('#cart-items-container') && el.tagName === 'INPUT') {
            e.preventDefault();
            const row = el.closest('[data-cart-id]'); const rid = row && row.dataset.cartId;
            el.blur(); if (rid) kbRefocusCart(rid);
            return;
        }
    }

    // panah = pindah fokus
    if (k.startsWith('Arrow') && plain && !e.shiftKey) {
        if (kbTyping(el) && kbArrowIsNative(el, k)) return;
        e.preventDefault();
        kbMove(k);
        return;
    }

    if (kbOpenModal()) return;          // kotak dialog punya aturan sendiri (Enter, Esc, P)

    // pindah menu
    if (e.altKey && !e.ctrlKey && /^Digit[1-8]$/.test(e.code)) { e.preventDefault(); switchTab(KB_TABS[Number(e.code.slice(5)) - 1]); return; }

    // tombol cepat kasir
    if (plain || (e.ctrlKey && k === 'Enter')) {
        if (k === 'F2') { e.preventDefault(); switchTab('kasir'); switchPosMode('print'); kbFocus(kbEl('print-service-select')); return; }
        if (k === 'F3') { e.preventDefault(); switchTab('kasir'); switchPosMode('beli'); kbFocus(kbEl('pos-search')); return; }
        if (k === 'F4') { e.preventDefault(); switchTab('kasir'); kbFocus(paymentMethod === 'cash' ? kbEl('cart-pay-amount') : kbEl('checkout-btn')); return; }
        if ((k === 'F8' || (e.ctrlKey && k === 'Enter')) && kbTab() === 'kasir') { e.preventDefault(); if (!e.repeat) onCheckoutClick(); return; }
    }
    if (kbTab() === 'kasir' && plain) {
        if (k === 'Escape' && kbTyping(el)) { e.preventDefault(); kbHome(); return; }
        // baris keranjang: + - Delete
        const row = el.dataset && el.dataset.cartId ? el : null;
        if (row) {
            const id = row.dataset.cartId;
            const idx = [...document.querySelectorAll('#cart-items-container [data-cart-id]')].indexOf(row);
            if (k === '+' || k === '=') { e.preventDefault(); changeQty(id, 1); kbRefocusCart(id, idx); return; }
            if (k === '-' || k === '_') { e.preventDefault(); changeQty(id, -1); kbRefocusCart(id, idx); return; }
            if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeFromCart(id); kbRefocusCart('', idx); return; }
            if (k === 'Enter') { e.preventDefault(); const q = row.querySelector('input'); if (q) kbFocus(q); return; }
        }
    }
}
