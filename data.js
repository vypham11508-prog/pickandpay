// ===== PICK&PAY – ĐỒ DÙNG HỌC TẬP =====
function formatPrice(n) { return Number(n).toLocaleString('vi-VN') + '₫'; }
function goToDetail(id) {
  // Lưu lịch sử xem
  const hist = JSON.parse(localStorage.getItem('view_history') || '[]');
  if (!hist.includes(id)) { hist.unshift(id); if (hist.length > 20) hist.pop(); }
  else { hist.splice(hist.indexOf(id), 1); hist.unshift(id); }
  localStorage.setItem('view_history', JSON.stringify(hist));
  localStorage.setItem('currentProduct', id);
  window.location.href = 'product-detail.html';
}
function renderProductCard(p) {
  const discPct = p.oldPrice ? Math.round((1-p.price/p.oldPrice)*100) : 0;
  return `<div class="product-card" onclick="goToDetail(${p.id})" style="position:relative;">
    ${discPct>0?`<div style="position:absolute;top:10px;left:10px;background:#e53935;color:white;font-size:0.7rem;font-weight:800;padding:3px 8px;border-radius:6px;z-index:1;font-family:Montserrat,sans-serif;">-${discPct}%</div>`:''}
    <div class="product-img">${p.emoji}</div>
    <div class="product-info">
      <h3>${p.name}</h3>
      <div class="stars">${'⭐'.repeat(Math.floor(p.rating))} (${p.reviews})</div>
      <div class="price-row">
        <span class="price">${formatPrice(p.price)}</span>
        ${p.oldPrice?`<span class="price-old">${formatPrice(p.oldPrice)}</span>`:''}
      </div>
      <button class="btn-add-cart" onclick="event.stopPropagation();addToCart(${p.id})">+ Giỏ hàng</button>
    </div>
  </div>`;
}
function getCart() { return JSON.parse(localStorage.getItem('cart')||'[]'); }
function saveCart(c) { localStorage.setItem('cart',JSON.stringify(c)); updateCartBadge(); }
function updateCartBadge() {
  const t=getCart().reduce((s,i)=>s+i.qty,0);
  document.querySelectorAll('.cart-badge').forEach(el=>{el.textContent=t;el.style.display=t>0?'inline':'none';});
}
function addToCart(id,qty=1,color='',size='') {
  const p=PRODUCTS.find(x=>x.id===id); if(!p) return;
  const key=`${id}-${color}-${size}`,cart=getCart(),ex=cart.find(i=>i.key===key);
  if(ex) ex.qty+=qty; else cart.push({key,id,name:p.name,price:p.price,emoji:p.emoji,color,size,qty});
  saveCart(cart); showToast('Đã thêm vào giỏ hàng! 🛒');
}
function showToast(msg) {
  let t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';t.style.cssText='position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#2C2C2C;color:white;padding:12px 24px;border-radius:25px;font-size:0.9rem;z-index:9999;font-family:Open Sans,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,0.2);';document.body.appendChild(t);}
  t.textContent=msg;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2500);
}

// ===== GỢI Ý SẢN PHẨM =====
function getViewHistory() { return JSON.parse(localStorage.getItem('view_history')||'[]'); }
function getCartProductIds() { return getCart().map(i=>i.id); }

// Lấy sản phẩm gợi ý dựa trên lịch sử xem + giỏ hàng
function getRecommendations(limit=8) {
  const hist = getViewHistory();
  const cartIds = getCartProductIds();
  const combined = [...new Set([...cartIds, ...hist])];
  if (!combined.length) {
    // Chưa có lịch sử → trả về sản phẩm bán chạy
    return [...PRODUCTS].sort((a,b)=>b.sold-a.sold).slice(0,limit);
  }
  // Lấy danh mục của sản phẩm đã xem/giỏ
  const cats = [...new Set(combined.map(id=>{
    const p=PRODUCTS.find(x=>x.id===id); return p?p.category:null;
  }).filter(Boolean))];
  // Lấy từ khóa tên
  const keywords = combined.flatMap(id=>{
    const p=PRODUCTS.find(x=>x.id===id); if(!p) return [];
    return p.name.toLowerCase().split(/\s+/).filter(w=>w.length>2);
  });
  // Score từng sản phẩm
  const scored = PRODUCTS
    .filter(p=>!combined.includes(p.id)) // loại đã xem
    .map(p=>{
      let score=0;
      if(cats.includes(p.category)) score+=3;
      keywords.forEach(kw=>{ if(p.name.toLowerCase().includes(kw)) score+=1; });
      score += p.rating * 0.5;
      score += Math.log(p.sold+1) * 0.3;
      return {p,score};
    });
  scored.sort((a,b)=>b.score-a.score);
  return scored.slice(0,limit).map(x=>x.p);
}

// ===== DANH MỤC =====
// but: vở/giấy, bút/mực, sách/từ điển, dụng cụ toán, nghệthuật, balo/túi, thiết bị điện tử học tập, văn phòng phẩm
const CATS = {
  vopham:   { label:'📒 Vở & Giấy',         color:'linear-gradient(135deg,#FFD54F,#FFB366)' },
  butmuc:   { label:'✏️ Bút & Mực',          color:'linear-gradient(135deg,#42A5F5,#1E88E5)' },
  sachdich: { label:'📚 Sách & Từ điển',     color:'linear-gradient(135deg,#EC407A,#D81B60)' },
  dungcutoan:{ label:'📐 Dụng cụ Toán',      color:'linear-gradient(135deg,#66BB6A,#43A047)' },
  nghethuat:{ label:'🎨 Nghệ thuật & Thủ công',color:'linear-gradient(135deg,#A3B454,#7B9E28)' },
  balotui:  { label:'🎒 Balo & Túi học',     color:'linear-gradient(135deg,#FF7043,#E64A19)' },
  dientuhoc:{ label:'💻 Thiết bị học tập',   color:'linear-gradient(135deg,#AB47BC,#8E24AA)' },
  vanphong: { label:'📎 Văn phòng phẩm',     color:'linear-gradient(135deg,#26C6DA,#00ACC1)' },
};

// ===== CATALOG SẢN PHẨM (60 sản phẩm gốc, nhân bản để đủ số lượng) =====
const PRODUCT_CATALOG = [
  // ── VỞ & GIẤY ──
  { id:1,  cat:'vopham',    name:'Vở ô ly 96 trang Hồng Hà',              e:'📒', basePrice:12000,  seller:'Hồng Hà',      rating:4.8, reviews:3200, sold:45000,
    variants:[{label:'1 cuốn',pd:0},{label:'5 cuốn',pd:48000},{label:'10 cuốn',pd:88000}] },
  { id:2,  cat:'vopham',    name:'Vở kẻ ngang 200 trang Thiên Long',       e:'📔', basePrice:22000,  seller:'Thiên Long',   rating:4.7, reviews:2100, sold:28000,
    variants:[{label:'1 cuốn',pd:0},{label:'5 cuốn',pd:85000},{label:'Combo 10',pd:160000}] },
  { id:3,  cat:'vopham',    name:'Vở học sinh 48 trang loại dày',           e:'📓', basePrice:8000,   seller:'Campus',       rating:4.6, reviews:1800, sold:32000,
    variants:[{label:'1 cuốn',pd:0},{label:'5 cuốn',pd:30000},{label:'10 cuốn',pd:55000}] },
  { id:4,  cat:'vopham',    name:'Giấy A4 Double A 80gsm 500 tờ',          e:'📄', basePrice:85000,  seller:'Double A VN',  rating:4.9, reviews:1500, sold:18000,
    variants:[{label:'1 ream 500 tờ',pd:0},{label:'5 ream',pd:380000},{label:'10 ream',pd:720000}] },
  { id:5,  cat:'vopham',    name:'Sổ tay bìa cứng A5 dotted – Mabbels',    e:'📓', basePrice:65000,  seller:'Mabbels',      rating:4.8, reviews:980,  sold:8500,
    variants:[{label:'Đen',pd:0},{label:'Nâu da',pd:10000},{label:'Xanh navy',pd:0},{label:'Hồng',pd:0}] },
  { id:6,  cat:'vopham',    name:'Giấy màu thủ công 100 tờ 10 màu',        e:'🗒️', basePrice:18000,  seller:'Colokit',      rating:4.6, reviews:720,  sold:12000,
    variants:[{label:'100 tờ',pd:0},{label:'200 tờ',pd:30000}] },
  { id:7,  cat:'vopham',    name:'Vở nhạc 24 trang Hồng Hà',               e:'🎵', basePrice:9000,   seller:'Hồng Hà',      rating:4.7, reviews:540,  sold:9800,
    variants:[{label:'1 cuốn',pd:0},{label:'5 cuốn',pd:35000}] },
  { id:8,  cat:'vopham',    name:'Sổ bìa còng A4 80 tờ có phân trang',     e:'📋', basePrice:45000,  seller:'Thiên Long',   rating:4.6, reviews:430,  sold:5600,
    variants:[{label:'Trắng',pd:0},{label:'Xanh',pd:0},{label:'Đỏ',pd:0}] },
  { id:9,  cat:'vopham',    name:'Tập vẽ A3 25 tờ 120gsm',                 e:'🖼️', basePrice:35000,  seller:'Mầm Non Art',  rating:4.7, reviews:380,  sold:4200,
    variants:[{label:'25 tờ',pd:0},{label:'50 tờ',pd:60000}] },
  { id:10, cat:'vopham',    name:'Giấy note dán 3M Post-it 76×76mm',       e:'📝', basePrice:38000,  seller:'3M Vietnam',   rating:4.9, reviews:2800, sold:22000,
    variants:[{label:'Vàng 100 tờ',pd:0},{label:'Pastel 4 màu 100 tờ',pd:10000},{label:'Neon 4 màu',pd:15000}] },

  // ── BÚT & MỰC ──
  { id:101, cat:'butmuc',   name:'Bút bi Thiên Long TL-027 xanh',          e:'🖊️', basePrice:5000,   seller:'Thiên Long',   rating:4.8, reviews:5600, sold:85000,
    variants:[{label:'1 cây',pd:0},{label:'Hộp 10 cây',pd:40000},{label:'Hộp 20 cây',pd:75000}] },
  { id:102, cat:'butmuc',   name:'Bút mực Parker Jotter xanh đen',         e:'✒️', basePrice:185000, seller:'Parker VN',    rating:4.8, reviews:920,  sold:7200,
    variants:[{label:'Xanh đen',pd:0},{label:'Đen',pd:0},{label:'Đỏ',pd:0}] },
  { id:103, cat:'butmuc',   name:'Bút chì gỗ 2B Staedtler Mars Lumograph', e:'✏️', basePrice:12000,  seller:'Staedtler VN', rating:4.9, reviews:1800, sold:24000,
    variants:[{label:'1 cây',pd:0},{label:'Hộp 6 cây 2B',pd:60000},{label:'Bộ 12 loại HB-8B',pd:145000}] },
  { id:104, cat:'butmuc',   name:'Bút highlight Stabilo Boss 4 màu',       e:'🖍️', basePrice:52000,  seller:'Stabilo VN',   rating:4.9, reviews:3400, sold:38000,
    variants:[{label:'4 màu cơ bản',pd:0},{label:'8 màu pastel',pd:68000},{label:'4 màu neon',pd:52000}] },
  { id:105, cat:'butmuc',   name:'Bút gel Pentel EnerGel 0.5mm',           e:'🖊️', basePrice:28000,  seller:'Pentel VN',    rating:4.9, reviews:4200, sold:52000,
    variants:[{label:'Đen',pd:0},{label:'Xanh',pd:0},{label:'Đỏ',pd:0}] },
  { id:106, cat:'butmuc',   name:'Mực bình Pilot Iroshizuku 50ml',         e:'🍶', basePrice:420000, seller:'Pilot VN',     rating:4.8, reviews:280,  sold:1800,
    variants:[{label:'Xanh đen',pd:0},{label:'Nâu',pd:0},{label:'Đỏ tía',pd:30000},{label:'Xanh lục',pd:0}] },
  { id:107, cat:'butmuc',   name:'Bút xóa Mono Zero Tombow 2.3mm',         e:'✏️', basePrice:68000,  seller:'Tombow VN',    rating:4.8, reviews:1600, sold:14000,
    variants:[{label:'Đầu tròn',pd:0},{label:'Đầu chữ nhật',pd:0}] },
  { id:108, cat:'butmuc',   name:'Bút lông màu Crayola 24 màu có thể rửa', e:'🎨', basePrice:95000,  seller:'Crayola VN',   rating:4.8, reviews:2100, sold:18000,
    variants:[{label:'24 màu',pd:0},{label:'48 màu',pd:85000},{label:'64 màu',pd:155000}] },
  { id:109, cat:'butmuc',   name:'Bút calligraphy Pilot Parallel Pen 1.5mm',e:'✒️', basePrice:155000, seller:'Pilot VN',    rating:4.7, reviews:460,  sold:3800,
    variants:[{label:'1.5mm',pd:0},{label:'2.4mm',pd:0},{label:'3.8mm',pd:0},{label:'6.0mm',pd:0}] },
  { id:110, cat:'butmuc',   name:'Bút chì kim Pentel GraphGear 1000 0.5',  e:'✏️', basePrice:145000, seller:'Pentel VN',    rating:4.9, reviews:780,  sold:5600,
    variants:[{label:'0.3mm',pd:0},{label:'0.5mm',pd:0},{label:'0.7mm',pd:0},{label:'0.9mm',pd:0}] },

  // ── SÁCH & TỪ ĐIỂN ──
  { id:201, cat:'sachdich',  name:'Từ điển Anh-Việt 160.000 từ NXB Trẻ',   e:'📖', basePrice:185000, seller:'NXB Trẻ',      rating:4.8, reviews:2800, sold:22000,
    variants:[{label:'Bìa mềm',pd:0},{label:'Bìa cứng',pd:40000}] },
  { id:202, cat:'sachdich',  name:'SGK Toán 10 – Kết nối tri thức',         e:'📐', basePrice:28000,  seller:'NXB GD VN',    rating:4.7, reviews:3400, sold:45000,
    variants:[{label:'Tập 1',pd:0},{label:'Tập 2',pd:0}] },
  { id:203, cat:'sachdich',  name:'SGK Tiếng Anh 10 Global Success',        e:'📗', basePrice:32000,  seller:'NXB GD VN',    rating:4.8, reviews:2900, sold:38000,
    variants:[{label:'Student Book',pd:0},{label:'Workbook',pd:28000}] },
  { id:204, cat:'sachdich',  name:'Oxford Advanced Dictionary 10th Ed.',    e:'📚', basePrice:650000, seller:'Oxford VN',    rating:4.9, reviews:1800, sold:12000,
    variants:[{label:'Bìa mềm',pd:0},{label:'Bìa cứng + DVD',pd:150000}] },
  { id:205, cat:'sachdich',  name:'Luyện thi THPT QG môn Toán – Megabook', e:'📘', basePrice:120000, seller:'Megabook',     rating:4.8, reviews:4200, sold:35000,
    variants:[{label:'Toán',pd:0},{label:'Lý',pd:0},{label:'Hóa',pd:0},{label:'Sinh',pd:0},{label:'Anh',pd:0}] },
  { id:206, cat:'sachdich',  name:'Từ điển Hán-Việt Thiều Chửu',           e:'📕', basePrice:95000,  seller:'NXB HN',       rating:4.7, reviews:980,  sold:7800,
    variants:[{label:'Bìa mềm',pd:0},{label:'Bìa cứng',pd:30000}] },
  { id:207, cat:'sachdich',  name:'Cambridge IELTS 18 Official with Audio', e:'📙', basePrice:220000, seller:'Cambridge VN', rating:4.9, reviews:5600, sold:48000,
    variants:[{label:'Academic',pd:0},{label:'General Training',pd:0}] },
  { id:208, cat:'sachdich',  name:'Vở bài tập Tiếng Anh lớp 11 mới',       e:'📔', basePrice:24000,  seller:'NXB GD VN',    rating:4.6, reviews:1800, sold:28000,
    variants:[{label:'Tập 1',pd:0},{label:'Tập 2',pd:0}] },
  { id:209, cat:'sachdich',  name:'Sách grammar Focus in Use Intermediate', e:'📗', basePrice:195000, seller:'Cambridge VN', rating:4.9, reviews:3200, sold:25000,
    variants:[{label:'Elementary',pd:-30000},{label:'Pre-Intermediate',pd:-15000},{label:'Intermediate',pd:0},{label:'Advanced',pd:15000}] },
  { id:210, cat:'sachdich',  name:'Từ điển kỹ thuật Anh-Việt chuyên ngành',e:'📒', basePrice:145000, seller:'NXB KH&KT',    rating:4.6, reviews:420,  sold:3200,
    variants:[{label:'Cơ khí',pd:0},{label:'Điện tử',pd:0},{label:'Xây dựng',pd:0},{label:'Tin học',pd:0}] },

  // ── DỤNG CỤ TOÁN ──
  { id:301, cat:'dungcutoan', name:'Compa vẽ toán Staedtler 550 chính hãng',e:'📐', basePrice:85000,  seller:'Staedtler VN', rating:4.8, reviews:1200, sold:9800,
    variants:[{label:'Compa đơn',pd:0},{label:'Bộ 5 món',pd:65000},{label:'Bộ 9 món',pd:130000}] },
  { id:302, cat:'dungcutoan', name:'Thước kẻ 30cm inox Thành Long',         e:'📏', basePrice:15000,  seller:'Thành Long',   rating:4.6, reviews:980,  sold:18000,
    variants:[{label:'20cm',pd:-4000},{label:'30cm',pd:0},{label:'50cm',pd:12000}] },
  { id:303, cat:'dungcutoan', name:'Êke nhựa trong 25cm bộ 2 cái',          e:'📐', basePrice:18000,  seller:'Colokit',      rating:4.7, reviews:760,  sold:12000,
    variants:[{label:'Bộ 2 chiếc',pd:0},{label:'Bộ 4 chiếc',pd:30000}] },
  { id:304, cat:'dungcutoan', name:'Máy tính Casio fx-580VN X',             e:'🖩',  basePrice:490000, seller:'Casio Vietnam', rating:4.9, reviews:4800, sold:38000,
    variants:[{label:'fx-570VN X',pd:-100000},{label:'fx-580VN X',pd:0},{label:'fx-991EX',pd:50000}] },
  { id:305, cat:'dungcutoan', name:'Thước đo góc 180° nhựa trong',          e:'📐', basePrice:12000,  seller:'Colokit',      rating:4.6, reviews:540,  sold:9200,
    variants:[{label:'10cm',pd:0},{label:'15cm',pd:5000}] },
  { id:306, cat:'dungcutoan', name:'Compa điện tử tự động Maped',           e:'🔵', basePrice:145000, seller:'Maped VN',     rating:4.8, reviews:620,  sold:4800,
    variants:[{label:'Maped Comfort',pd:0},{label:'Maped Study',pd:30000}] },
  { id:307, cat:'dungcutoan', name:'Bảng vẽ hình hình học A3 từ tính',      e:'📋', basePrice:220000, seller:'Drawing Board', rating:4.7, reviews:280,  sold:2100,
    variants:[{label:'A4',pd:-80000},{label:'A3',pd:0}] },
  { id:308, cat:'dungcutoan', name:'Máy tính Texas Instruments TI-84 Plus', e:'🖩',  basePrice:1850000, seller:'TI Vietnam',  rating:4.9, reviews:380,  sold:1800,
    variants:[{label:'TI-84 Plus CE',pd:0},{label:'TI-Nspire CX',pd:850000}] },
  { id:309, cat:'dungcutoan', name:'Bộ dụng cụ vẽ kỹ thuật 7 món Rotring', e:'✏️', basePrice:380000, seller:'Rotring VN',   rating:4.8, reviews:420,  sold:3200,
    variants:[{label:'Bộ 7 món',pd:0},{label:'Bộ 12 món',pd:280000}] },
  { id:310, cat:'dungcutoan', name:'Giấy kẻ ô li toán học 50 tờ A4',       e:'📃', basePrice:22000,  seller:'Papershop',    rating:4.5, reviews:320,  sold:5600,
    variants:[{label:'50 tờ',pd:0},{label:'100 tờ',pd:35000}] },

  // ── NGHỆ THUẬT & THỦ CÔNG ──
  { id:401, cat:'nghethuat', name:'Màu nước Winsor & Newton Cotman 12 màu', e:'🎨', basePrice:285000, seller:'W&N Vietnam',  rating:4.9, reviews:980,  sold:7200,
    variants:[{label:'12 màu',pd:0},{label:'24 màu',pd:380000},{label:'40 màu',pd:680000}] },
  { id:402, cat:'nghethuat', name:'Màu acrylic Reeves 12×75ml',             e:'🖌️', basePrice:320000, seller:'Reeves VN',    rating:4.8, reviews:620,  sold:4800,
    variants:[{label:'12 màu 22ml',pd:-80000},{label:'12 màu 75ml',pd:0},{label:'24 màu 75ml',pd:580000}] },
  { id:403, cat:'nghethuat', name:'Bộ màu chì Faber-Castell 36 màu',       e:'🎨', basePrice:185000, seller:'Faber-Castell', rating:4.9, reviews:2800, sold:22000,
    variants:[{label:'12 màu',pd:-80000},{label:'24 màu',pd:-50000},{label:'36 màu',pd:0},{label:'60 màu',pd:280000}] },
  { id:404, cat:'nghethuat', name:'Giấy vẽ màu nước Canson 300gsm A4',     e:'🖼️', basePrice:85000,  seller:'Canson VN',    rating:4.8, reviews:480,  sold:3600,
    variants:[{label:'10 tờ A4',pd:0},{label:'20 tờ A4',pd:160000},{label:'10 tờ A3',pd:120000}] },
  { id:405, cat:'nghethuat', name:'Kéo thủ công Fiskars 21cm',              e:'✂️', basePrice:95000,  seller:'Fiskars VN',   rating:4.9, reviews:1200, sold:9800,
    variants:[{label:'Trẻ em 13cm',pd:-35000},{label:'Học sinh 17cm',pd:-20000},{label:'Đa năng 21cm',pd:0}] },
  { id:406, cat:'nghethuat', name:'Súng bắn keo nến mini 20W',              e:'🔫', basePrice:68000,  seller:'CraftTools',   rating:4.7, reviews:1800, sold:14000,
    variants:[{label:'Mini 20W',pd:0},{label:'Tiêu chuẩn 40W',pd:40000},{label:'Lớn 60W',pd:80000}] },
  { id:407, cat:'nghethuat', name:'Keo dán thủ công UHU All Purpose 125ml', e:'🧴', basePrice:52000,  seller:'UHU Vietnam',  rating:4.8, reviews:920,  sold:8400,
    variants:[{label:'35ml',pd:-25000},{label:'125ml',pd:0},{label:'250ml',pd:65000}] },
  { id:408, cat:'nghethuat', name:'Bộ màu sáp Crayola 64 màu',              e:'🖍️', basePrice:145000, seller:'Crayola VN',   rating:4.8, reviews:2400, sold:19000,
    variants:[{label:'24 màu',pd:-75000},{label:'48 màu',pd:-35000},{label:'64 màu',pd:0},{label:'96 màu',pd:85000}] },
  { id:409, cat:'nghethuat', name:'Đất nặn Fimo Professional 85g',          e:'🟡', basePrice:65000,  seller:'Staedtler VN', rating:4.8, reviews:560,  sold:4200,
    variants:[{label:'Trắng',pd:0},{label:'Đen',pd:0},{label:'Đỏ',pd:0},{label:'Vàng',pd:0},{label:'Xanh',pd:0}] },
  { id:410, cat:'nghethuat', name:'Băng keo washi 15mm×10m họa tiết',       e:'🎀', basePrice:28000,  seller:'Washi Store',  rating:4.7, reviews:1600, sold:13000,
    variants:[{label:'1 cuộn',pd:0},{label:'Set 3 cuộn',pd:65000},{label:'Set 5 cuộn',pd:100000}] },

  // ── BALO & TÚI HỌC ──
  { id:501, cat:'balotui',   name:'Balo học sinh Sakos Tina 18L chống nước',e:'🎒', basePrice:380000, seller:'Sakos',        rating:4.8, reviews:2800, sold:18000,
    variants:[{label:'Đen',pd:0},{label:'Xanh navy',pd:0},{label:'Hồng',pd:0},{label:'Xám',pd:0}] },
  { id:502, cat:'balotui',   name:'Balo laptop 15.6" Tucano Lato',          e:'🎒', basePrice:850000, seller:'Tucano VN',    rating:4.9, reviews:980,  sold:6800,
    variants:[{label:'Đen',pd:0},{label:'Xanh',pd:0}] },
  { id:503, cat:'balotui',   name:'Hộp bút Oxford Twist xoay 360°',         e:'🖊️', basePrice:68000,  seller:'Oxford VN',    rating:4.7, reviews:1200, sold:9800,
    variants:[{label:'Đen',pd:0},{label:'Xanh',pd:0},{label:'Hồng',pd:0},{label:'Vàng',pd:0}] },
  { id:504, cat:'balotui',   name:'Túi đựng bút vải canvas 3 ngăn',         e:'👜', basePrice:45000,  seller:'Canvas Shop',  rating:4.6, reviews:840,  sold:7200,
    variants:[{label:'Đen',pd:0},{label:'Be',pd:0},{label:'Xanh rêu',pd:0}] },
  { id:505, cat:'balotui',   name:'Balo thể thao Adidas Core 26L',          e:'🎒', basePrice:620000, seller:'Adidas VN',    rating:4.8, reviews:1800, sold:12000,
    variants:[{label:'Đen',pd:0},{label:'Trắng',pd:0},{label:'Xanh',pd:0}] },
  { id:506, cat:'balotui',   name:'Hộp đựng đồ dùng học tập 3 tầng A4',    e:'📦', basePrice:145000, seller:'Deli VN',      rating:4.7, reviews:620,  sold:5400,
    variants:[{label:'Trắng',pd:0},{label:'Đen',pd:0},{label:'Xanh',pd:0}] },
  { id:507, cat:'balotui',   name:'Balo du lịch học sinh Kipling Seoul 23L',e:'🎒', basePrice:1250000, seller:'Kipling VN',  rating:4.9, reviews:580,  sold:3200,
    variants:[{label:'Đen',pd:0},{label:'Navy',pd:0},{label:'Xanh lam',pd:0},{label:'Đỏ',pd:0}] },
  { id:508, cat:'balotui',   name:'Túi đựng laptop sleeve 13" nỉ',         e:'💼', basePrice:95000,  seller:'Sleeve VN',    rating:4.6, reviews:480,  sold:4100,
    variants:[{label:'11"',pd:-20000},{label:'13"',pd:0},{label:'14"',pd:20000},{label:'15"',pd:35000}] },

  // ── THIẾT BỊ HỌC TẬP ──
  { id:601, cat:'dientuhoc', name:'Máy tính Casio fx-580VN X phiên bản mới',e:'🖩', basePrice:490000, seller:'Casio Vietnam', rating:4.9, reviews:5200, sold:42000,
    variants:[{label:'fx-580VN X',pd:0},{label:'fx-991EX Classwiz',pd:60000}] },
  { id:602, cat:'dientuhoc', name:'Máy chiếu mini Blitzwolf BW-V3 FHD',    e:'📽️', basePrice:2850000, seller:'Blitzwolf VN', rating:4.8, reviews:420,  sold:2800,
    variants:[{label:'720p HD',pd:-500000},{label:'1080p FHD',pd:0}] },
  { id:603, cat:'dientuhoc', name:'Bảng viết thông minh Xiaomi LCD 13.5"', e:'📱', basePrice:320000, seller:'Xiaomi VN',    rating:4.8, reviews:1800, sold:14000,
    variants:[{label:'10"',pd:-80000},{label:'13.5"',pd:0}] },
  { id:604, cat:'dientuhoc', name:'Tai nghe học online chống ồn Sony ZX110',e:'🎧', basePrice:380000, seller:'Sony VN',      rating:4.7, reviews:2400, sold:18000,
    variants:[{label:'Đen',pd:0},{label:'Trắng',pd:0},{label:'Đỏ',pd:0}] },
  { id:605, cat:'dientuhoc', name:'Đèn học chống cận Yeelight LED 5W',     e:'💡', basePrice:285000, seller:'Yeelight VN',  rating:4.8, reviews:3200, sold:25000,
    variants:[{label:'Trắng 5W',pd:0},{label:'Trắng 9W',pd:60000},{label:'RGB 9W',pd:120000}] },
  { id:606, cat:'dientuhoc', name:'Bút ghi âm điện tử Olympus VN-741PC',   e:'🎙️', basePrice:850000, seller:'Olympus VN',   rating:4.7, reviews:580,  sold:3800,
    variants:[{label:'2GB',pd:0},{label:'4GB',pd:150000}] },
  { id:607, cat:'dientuhoc', name:'Màn hình máy tính 24" FHD cho học sinh', e:'🖥️', basePrice:3200000, seller:'Acer VN',     rating:4.8, reviews:980,  sold:5600,
    variants:[{label:'21.5" FHD',pd:-500000},{label:'24" FHD',pd:0},{label:'27" QHD',pd:1200000}] },
  { id:608, cat:'dientuhoc', name:'Bàn phím không dây Logitech K380',       e:'⌨️', basePrice:780000, seller:'Logitech VN',  rating:4.9, reviews:2800, sold:19000,
    variants:[{label:'Hồng',pd:0},{label:'Xanh',pd:0},{label:'Xám đen',pd:0}] },
  { id:609, cat:'dientuhoc', name:'Webcam học online Logitech C270 HD',     e:'📷', basePrice:580000, seller:'Logitech VN',  rating:4.7, reviews:1600, sold:12000,
    variants:[{label:'C270 720p',pd:0},{label:'C505 HD',pd:120000},{label:'C920 1080p',pd:420000}] },
  { id:610, cat:'dientuhoc', name:'iPad 10.9" WiFi 64GB – Học trực tuyến', e:'📱', basePrice:9990000, seller:'Apple VN',    rating:4.9, reviews:3800, sold:22000,
    variants:[{label:'64GB WiFi',pd:0},{label:'256GB WiFi',pd:3000000},{label:'64GB WiFi+Cell',pd:2000000}] },

  // ── VĂN PHÒNG PHẨM ──
  { id:701, cat:'vanphong',  name:'Ghim kẹp giấy Deli 50mm hộp 50 cái',    e:'📎', basePrice:18000,  seller:'Deli VN',      rating:4.6, reviews:980,  sold:16000,
    variants:[{label:'32mm hộp 100',pd:-5000},{label:'50mm hộp 50',pd:0},{label:'77mm hộp 24',pd:8000}] },
  { id:702, cat:'vanphong',  name:'Dập ghim Kangaro DS-23S 24/6',           e:'📌', basePrice:62000,  seller:'Kangaro VN',   rating:4.8, reviews:1200, sold:9800,
    variants:[{label:'Mini 10/5',pd:-20000},{label:'Chuẩn 24/6',pd:0},{label:'Lớn 24/8',pd:40000}] },
  { id:703, cat:'vanphong',  name:'Hồ dán sách vở UHU Twist & Glue 40g',   e:'🧴', basePrice:28000,  seller:'UHU Vietnam',  rating:4.7, reviews:1600, sold:14000,
    variants:[{label:'8g',pd:-15000},{label:'21g',pd:-8000},{label:'40g',pd:0},{label:'95g',pd:28000}] },
  { id:704, cat:'vanphong',  name:'Băng keo trong 3M Scotch 18mm×33m',      e:'🧻', basePrice:38000,  seller:'3M Vietnam',   rating:4.8, reviews:2100, sold:18000,
    variants:[{label:'12mm×33m',pd:-8000},{label:'18mm×33m',pd:0},{label:'24mm×66m',pd:28000}] },
  { id:705, cat:'vanphong',  name:'Bìa đựng hồ sơ nhựa cứng A4 màu sắc',  e:'📁', basePrice:12000,  seller:'Colokit',      rating:4.6, reviews:840,  sold:12000,
    variants:[{label:'1 bìa',pd:0},{label:'Set 10 bìa 10 màu',pd:95000}] },
  { id:706, cat:'vanphong',  name:'Cặp đựng tài liệu A4 khóa gài Leobro',  e:'📂', basePrice:65000,  seller:'Leobro VN',    rating:4.7, reviews:580,  sold:4800,
    variants:[{label:'Đen',pd:0},{label:'Xanh',pd:0},{label:'Đỏ',pd:0}] },
  { id:707, cat:'vanphong',  name:'Bảng viết bảng mini 30×40cm + phấn',    e:'🟫', basePrice:85000,  seller:'School Tools',  rating:4.7, reviews:920,  sold:7800,
    variants:[{label:'Trắng',pd:0},{label:'Xanh',pd:0}] },
  { id:708, cat:'vanphong',  name:'Tẩy chì Staedtler Mars Plastic nhỏ',    e:'⬜', basePrice:12000,  seller:'Staedtler VN', rating:4.9, reviews:4200, sold:48000,
    variants:[{label:'1 cái',pd:0},{label:'Set 3 cái',pd:28000},{label:'Set 5 cái',pd:42000}] },
  { id:709, cat:'vanphong',  name:'Cọ vẽ Giấy mềm 10 cây đa năng',        e:'🖌️', basePrice:38000,  seller:'Giấy Mềm',     rating:4.7, reviews:680,  sold:5600,
    variants:[{label:'Set 5 cây nhỏ',pd:-15000},{label:'Set 10 cây đa dạng',pd:0},{label:'Set 15 cây cao cấp',pd:45000}] },
  { id:710, cat:'vanphong',  name:'Lịch học – Planner 2026 bìa cứng A5',   e:'📅', basePrice:68000,  seller:'Lịch Đẹp VN',  rating:4.8, reviews:1200, sold:9800,
    variants:[{label:'A5 bìa mềm',pd:-15000},{label:'A5 bìa cứng',pd:0},{label:'A4 bìa cứng',pd:30000}] },
];

// ── Nhân bản để đủ 200 SP/danh mục ──
const PRODUCTS = (function(){
  // Fix typo trong variants
  PRODUCT_CATALOG.forEach(p => {
    if (p.variants) p.variants = p.variants.map(v => ({label: v.label||'', pd: v.pd||0}));
  });

  const list = [...PRODUCT_CATALOG];
  const catKeys = Object.keys(CATS);
  const colors = ['Xanh dương','Đỏ tươi','Vàng chanh','Xanh lá','Tím lavender','Hồng phấn','Cam đất','Xám bạc','Đen matte','Trắng ivory'];
  let nextId = 2000;

  catKeys.forEach(cat => {
    const catProds = PRODUCT_CATALOG.filter(p => p.cat === cat);
    const needed = 200 - catProds.length;
    for (let i = 0; i < needed; i++) {
      const src = catProds[i % catProds.length];
      const cv = colors[Math.floor(i / catProds.length) % colors.length];
      const priceMult = 0.85 + Math.random() * 0.3;
      const newBase = Math.round(src.basePrice * priceMult / 100) * 100 || src.basePrice;
      const hasDiscount = Math.random() > 0.5;
      list.push({
        id: nextId++, cat: src.cat, name: src.name + ' – ' + cv,
        e: src.e, basePrice: newBase, seller: src.seller,
        rating: +(4.1 + Math.random() * 0.9).toFixed(1),
        reviews: Math.floor(10 + Math.random() * 1500),
        sold: Math.floor(10 + Math.random() * 8000),
        variants: src.variants || []
      });
    }
  });

  return list.map(p => ({
    id: p.id, name: p.name, category: p.cat,
    price: p.basePrice,
    oldPrice: Math.random() > 0.45 ? Math.round(p.basePrice / 0.8 / 100) * 100 : null,
    emoji: p.e, rating: p.rating, reviews: p.reviews,
    sold: p.sold, seller: p.seller, variants: p.variants || []
  }));
})();

const FEATURED_IDS = [1, 101, 201, 301, 401, 501, 601, 701];
