/**
 * MAH JOY — Checkout Page
 * Reads product from hash/query, populates summary, handles form submit
 */

const MJ_API_BASE = 'https://api-production-b888.up.railway.app';
const MJ_WA_NUMBER = '525530395891'; 

// Language detection
const isEnCheckout = window.location.pathname.includes('/en/');
const TC = isEnCheckout ? {
  processing: 'Processing payment...',
  sendOrder: 'Send Order →',
  error: 'Error processing payment',
  success: 'Order placed!'
} : {
  processing: 'Procesando pago...',
  sendOrder: 'Enviar pedido →',
  error: 'Error al procesar pago',
  success: '¡Pedido realizado!'
};

const CATEGORY_LABELS = {
  'tiles':'Tiles','mats':'Mats','racks':'Racks','mahjoy-bags':'Mahjoy Bags',
  'tile-bags':'Tile Bags','rack-bags':'Rack Bags','accessories':'Accessories',
  'card-holders':'Card Holders','shufflers':'Shufflers','line-finder':'Line Finder',
};
const CATEGORY_PAGES = {
  'tiles':'shop-tiles.html','mats':'shop-mats.html','racks':'shop-racks.html',
  'mahjoy-bags':'shop-mahjoy-bags.html','tile-bags':'shop-tile-bags.html',
  'rack-bags':'shop-rack-bags.html','accessories':'shop-accessories.html',
  'card-holders':'shop-card-holders.html','shufflers':'shop-shufflers.html',
  'line-finder':'shop-line-finder.html',
};
const CATEGORY_MAP = {
  'tiles':['tile','ficha','pieza'],'mats':['mat','tapete','base'],
  'racks':['rack','soporte','atril'],'mahjoy-bags':['mahjoy bag','bolsa mahjoy'],
  'tile-bags':['tile bag','bolsa ficha'],'rack-bags':['rack bag','bolsa rack'],
  'accessories':['accessory','accesorio','set','kit'],
  'card-holders':['card holder','porta carta'],'shufflers':['shuffler','mezclador'],
  'line-finder':['line finder','buscador'],
};

let currentProduct = null;
let qty = 1;
let appliedDiscount = null; // { code, vendorCode, vendorName, pct }
let selectedShippingCost = 0; // Set by shipping quote script
function getDiscountedTotal() {
  if (!currentProduct) return 0;
  const campaignPct = isEnCheckout ? 0 : window.MJBuenFin?.discountPct?.() || 0;
  const pct = Math.max((appliedDiscount || window.MJAppliedDiscount)?.pct || 0,campaignPct,Number(currentProduct.promotion?.discountPct)||0);
  return Math.round(getProductPrice(currentProduct) * (1-pct/100) * 100) / 100 * qty;
}

function resolveImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('/api/public/media')) return 'https://proax.app' + url;
  if (url.startsWith('/public/media')) return 'https://proax.app/api' + url;
  return url;
}

// Detect if we're on EN pages
const isEN = window.location.pathname.includes('/en/');
const CURRENCY = isEN ? 'USD' : 'MXN';

function getProductPrice(product) {
  if (!product) return 0;
  // The currencies have independent prices in Proax.
  if (isEN) {
    return Number(product.priceUsd ?? product.price_usd) || 0;
  }
  return parseFloat(product.price) || 0;
}

function formatPrice(price) {
  const num = parseFloat(price);
  if (!num || num === 0) return isEN ? 'Contact us' : 'Consultar';
  if (isEN) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
  }
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(num);
}

function formatPriceNum(price) {
  return parseFloat(price) || 0;
}

function guessCategory(p) {
  if (p.category) return p.category;
  const text = ((p.name||'')+(p.sku||'')+(p.description||'')).toLowerCase();
  for (const [cat, kws] of Object.entries(CATEGORY_MAP)) {
    if (kws.some(k => text.includes(k))) return cat;
  }
  return null;
}

function updateTotals() {
  if (!currentProduct) return;
  const unit = getProductPrice(currentProduct);
  const sub = unit * qty;
  document.getElementById('co-subtotal').textContent = unit ? formatPrice(sub) : (isEN ? 'Contact us' : 'Consultar');

  // Discount row
  const discRow = document.getElementById('co-discount-row');
  const campaignPct = isEnCheckout ? 0 : window.MJBuenFin?.discountPct?.() || 0;
  const discount = appliedDiscount || window.MJAppliedDiscount;
  const pct = Math.max(discount?.pct || 0,campaignPct,Number(currentProduct.promotion?.discountPct)||0);
  if (pct > 0 && unit) {
    const saving = sub - getDiscountedTotal();
    discRow.style.display = 'flex';
    document.getElementById('co-discount-label').textContent =
      Number(currentProduct.promotion?.discountPct) === pct
        ? (isEN ? currentProduct.promotion.labelEn : currentProduct.promotion.labelEs) + ` (${pct}%)`
        : campaignPct >= (discount?.pct || 0) ? 'Buen Fin (10%)' : `Descuento ${pct}% (${discount.vendorName})`;
    document.getElementById('co-discount-amount').textContent = `-${formatPrice(saving)}`;
  } else {
    discRow.style.display = 'none';
  }

  const productTotal = getDiscountedTotal();
  const total = productTotal + (selectedShippingCost || 0);
  document.getElementById('co-total').textContent = unit ? formatPrice(total) : 'Consultar';
  
  // Update shipping display if selected
  const shippingDisplayEl = document.getElementById('co-shipping-display');
  if (shippingDisplayEl && selectedShippingCost > 0) {
    shippingDisplayEl.textContent = formatPrice(selectedShippingCost);
    shippingDisplayEl.style.color = 'var(--burgundy)';
  }
  
  updateWaLink();
}

// Expose for shipping script integration
window.MJCheckout = {
  setShippingCost: function(cost, currency = isEN ? 'USD' : 'MXN') {
    const checkoutCurrency = isEN ? 'USD' : 'MXN';
    selectedShippingCost = window.MJPayPalPricing.shippingPrice(cost, currency, checkoutCurrency);
    window.MJShippingCurrency = checkoutCurrency;
    window.MJShippingCost = selectedShippingCost; // CRITICAL: Update for PayPal
    console.log('[Checkout] Shipping cost set:', cost, '→ window.MJShippingCost:', window.MJShippingCost);
    updateTotals();
  },
  updateTotals: updateTotals
};
window.MJShippingCheckout.subscribe(function(state) {
  window.MJCheckout.setShippingCost(state.selected?.price || 0, state.currency || CURRENCY);
});

function changeQty(delta) {
  qty = Math.max(1, qty + delta);
  document.getElementById('co-qty-display').textContent = qty;
  document.getElementById('co-qty').value = qty;
  updateTotals();
}

function updateWaLink() {
  if (!currentProduct) return;
  const waBtn = document.getElementById('co-wa-btn');
  if (!waBtn) return; // WA button removed
  const form = document.getElementById('co-form');
  const name = form.querySelector('[name=name]').value || '';
  const msg = `Hola MAH JOY! 🀄\n\nQuiero ordenar:\n*${currentProduct.name}* (${currentProduct.sku || ''})\nCantidad: ${qty}\n\n${name ? 'Mi nombre: ' + name + '\n' : ''}¿Pueden ayudarme?`;
  waBtn.href = `https://wa.me/${MJ_WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

async function loadCheckout() {
  if (window.MJPayPalConfirmation?.restore()) return;
  // Read product ID from hash or query
  const params = new URLSearchParams(window.location.search);
  const restoredQty = Number(params.get('qty'));
  if (Number.isInteger(restoredQty) && restoredQty>=1 && restoredQty<=1000) {
    qty=restoredQty;
    document.getElementById('co-qty').value=String(qty);
    document.getElementById('co-qty-display').textContent=String(qty);
  }
  const hashVal = window.location.hash.replace('#', '').trim();
  const rawId = hashVal && !isNaN(hashVal) ? hashVal : params.get('id');
  const productId = rawId ? parseInt(rawId) : null;
  const productSku = (!productId && hashVal) ? hashVal : params.get('sku');
  
  // Check if loading a bundle
  const bundleId = params.get('bundle');
  if (bundleId) {
    console.log('[Checkout] Loading bundle:', bundleId);
    await loadBundleCheckout(bundleId);
    return;
  }

  if (!productId && !productSku) {
    document.getElementById('co-loading').style.display = 'none';
    document.getElementById('co-content').style.display = 'block';
    // No product specified — show empty checkout
    document.getElementById('co-name').textContent = 'Producto no especificado';
    document.getElementById('co-img-wrap').style.display = 'none';
    return;
  }

  let product = null;
  
  try {
    // Use the public catalog so product offers match the cart and server quote.
    const catalogResponse = await fetch('https://proax.app/api/public/mahjoy/catalog/products');
    if (catalogResponse.ok) {
      const catalog = await catalogResponse.json();
      product = (catalog.products || []).find(p => productId ? p.id === productId : p.sku?.toLowerCase() === productSku?.toLowerCase());
      if (product) product = {...product, primary_image_url: product.image || product.primary_image_url};
    }
    // Retain the existing product lookup for catalog-unlisted legacy links.
    if (!product && productId) {
      const res = await fetch(`${MJ_API_BASE}/public/shop/mahjoy/products/${productId}`);
      if (res.ok) {
        product = await res.json();
      }
    }
    
    // If not found by ID, try by SKU or load all products
    if (!product) {
      const res = await fetch(`${MJ_API_BASE}/public/shop/mahjoy/products`);
      if (res.ok) {
        const data = await res.json();
        const products = data.products || data || [];
        product = productId
          ? products.find(p => p.id === productId)
          : products.find(p => p.sku === productSku || p.sku?.toLowerCase() === productSku?.toLowerCase());
      }
    }
    
    // Fallback to local products.json for offline/cache (use absolute path for /en/)
    if (!product) {
      const res = await fetch('/products.json');
      if (res.ok) {
        const data = await res.json();
        const products = data.products || [];
        product = productId
          ? products.find(p => p.id === productId)
          : products.find(p => p.sku === productSku || p.sku?.toLowerCase() === productSku?.toLowerCase());
      }
    }
  } catch (e) {
    console.error('Error loading product:', e);
    document.getElementById('co-loading').style.display = 'none';
    document.getElementById('co-content').style.display = 'block';
    return;
  }

  if (!product) {
    document.getElementById('co-loading').style.display = 'none';
    document.getElementById('co-content').style.display = 'block';
    return;
  }

  currentProduct = product;
  const cat = guessCategory(product);
  const catLabel = CATEGORY_LABELS[cat] || cat || 'Shop';
  const catPage  = CATEGORY_PAGES[cat] || 'shop.html';

  // Populate page title
  document.title = `Ordenar ${product.name} — MAH JOY`;

  // Breadcrumb
  const catLink = document.getElementById('co-cat-link');
  catLink.textContent = catLabel; catLink.href = catPage;
  document.getElementById('co-bc-name').textContent = product.name;

  // Image
  const imgSrc = resolveImageUrl(product.primary_image_url);
  if (imgSrc) {
    document.getElementById('co-img').src = imgSrc;
    document.getElementById('co-img').alt = product.name;
  } else {
    document.getElementById('co-img-wrap').innerHTML =
      '<div style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:var(--blush);"><span style="font-size:3rem;opacity:.3;">✦</span></div>';
  }

  // Product info
  document.getElementById('co-cat-badge').textContent = catLabel;
  document.getElementById('co-name').textContent = product.name;
  document.getElementById('co-sku').textContent = product.sku || '';
  document.getElementById('co-price').textContent = formatPrice(getProductPrice(product));

  updateTotals();

  // Show
  document.getElementById('co-loading').style.display = 'none';
  document.getElementById('co-content').style.display = 'block';

  // Update WA link on input change
  document.getElementById('co-form').addEventListener('input', updateWaLink);
}

// Load bundle checkout
async function loadBundleCheckout(bundleId) {
  try {
    // Fetch bundles from API
    const res = await fetch(`${MJ_API_BASE}/public/shop/mahjoy/bundles`);
    if (!res.ok) throw new Error('Failed to fetch bundles');
    
    const data = await res.json();
    const bundles = data.bundles || data || [];
    const bundle = bundles.find(b => b.id == bundleId || b.id === parseInt(bundleId));
    
    if (!bundle) {
      console.error('[Checkout] Bundle not found:', bundleId);
      document.getElementById('co-loading').style.display = 'none';
      document.getElementById('co-content').style.display = 'block';
      document.getElementById('co-name').textContent = 'Bundle no encontrado';
      document.getElementById('co-img-wrap').style.display = 'none';
      return;
    }
    
    console.log('[Checkout] Bundle loaded:', bundle.name);
    
    // Convert bundle to product-like object for checkout
    const bundleImage = resolveImageUrl(bundle.image || bundle.image_key);
    const bundleProduct = {
      id: bundle.id,
      name: bundle.name,
      sku: 'BUNDLE-' + bundle.id,
      price: bundle.price || bundle.total_price,
      price_usd: bundle.price_usd, // For EN checkout
      primary_image_url: bundleImage,
      images: bundleImage ? [bundleImage] : [],
      category: 'Bundles',
      description: bundle.description || '',
      isBundle: true,
      bundleItems: bundle.items || []
    };
    
    currentProduct = bundleProduct;
    window.MJCheckoutProduct = bundleProduct;
    
    // Update UI
    const imgSrc = bundleProduct.primary_image_url || bundleProduct.images?.[0];
    if (imgSrc) {
      document.getElementById('co-img').src = imgSrc;
      document.getElementById('co-img').alt = bundleProduct.name;
    } else {
      document.getElementById('co-img-wrap').innerHTML =
        '<div style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:var(--blush);"><span style="font-size:3rem;opacity:.3;">✦</span></div>';
    }
    
    document.getElementById('co-cat-badge').textContent = 'BUNDLE ✦';
    document.getElementById('co-name').textContent = bundleProduct.name;
    document.getElementById('co-sku').textContent = bundleProduct.sku;
    document.getElementById('co-price').textContent = formatPrice(getProductPrice(bundleProduct));
    
    updateTotals();
    
    // Show
    document.getElementById('co-loading').style.display = 'none';
    document.getElementById('co-content').style.display = 'block';
    
    document.getElementById('co-form').addEventListener('input', updateWaLink);
    
  } catch (e) {
    console.error('[Checkout] Error loading bundle:', e);
    document.getElementById('co-loading').style.display = 'none';
    document.getElementById('co-content').style.display = 'block';
    document.getElementById('co-name').textContent = 'Error cargando bundle';
  }
}

// Form submit
document.addEventListener('DOMContentLoaded', () => {
  loadCheckout();

  // Legacy form submissions can only return to the PayPal control.
  document.getElementById('co-form').addEventListener('submit', e => {
    e.preventDefault();
    document.getElementById('paypal-express-container')?.scrollIntoView({block:'center',behavior:'smooth'});
  });

  // ── Discount code handler ─────────────────────────────────────────────────
  const discInput = document.getElementById('co-discount-input');
  const discBtn   = document.getElementById('co-discount-btn');
  const discMsg   = document.getElementById('co-discount-msg');

  discBtn.addEventListener('click', async () => {
    const code = discInput.value.trim().toUpperCase();
    if (!code) return;

    discBtn.textContent = '...';
    discBtn.disabled = true;
    discMsg.style.display = 'none';

    try {
      // Use proax.app for discount validation (vendor codes are stored there)
      const res = await fetch(`https://proax.app/api/public/vendors/discount/${encodeURIComponent(code)}?currency=${isEnCheckout ? 'USD' : 'MXN'}&market=${isEnCheckout ? 'EN' : 'ES'}`, {cache:'no-store'});
      const data = await res.json();

      if (!res.ok || !data.valid) {
        discMsg.style.display = 'block';
        discMsg.style.color = '#dc2626';
        discMsg.textContent = data.error_code==='DISCOUNT_USD_ONLY'
          ? (isEnCheckout?'This code is only valid in EN / USD.':'Este código solo funciona en la tienda EN al pagar en USD.')
          : (isEnCheckout?'Invalid or expired code':'✗ Código no válido o expirado');
        appliedDiscount = null;
        window.MJAppliedDiscount = null; // Clear for PayPal
        updateTotals();
      } else {
        appliedDiscount = {
          code: data.discount_code,
          vendorCode: data.vendor_code,
          vendorName: data.vendor_name,
          pct: data.discount_pct,
        };
        window.MJAppliedDiscount = appliedDiscount; // CRITICAL: Update for PayPal
        console.log('[Checkout] Discount applied:', appliedDiscount);
        // Also set vendor ref for commission tracking
        if (window.MJVendor) {
          try {
            const resp = await fetch(`${MJ_API_BASE}/public/vendors/by-code/${data.vendor_code}`);
            const vd = await resp.json();
            if (vd?.code) {
              localStorage.setItem('mj_vendor_ref', JSON.stringify({ code: vd.code, name: vd.name, ts: Date.now() }));
            }
          } catch {}
        }
        discInput.disabled = true;
        discInput.style.opacity = '.6';
        discBtn.textContent = '✓';
        discBtn.style.background = '#16a34a';
        discMsg.style.display = 'block';
        if (data.discount_pct > 0) {
          discMsg.style.color = '#16a34a';
          discMsg.textContent = `✓ ${data.discount_pct}% de descuento aplicado — referido de ${data.vendor_name} 🎉`;
        } else {
          discMsg.style.color = '#9B3E7A';
          discMsg.textContent = `✓ Código registrado — referido de ${data.vendor_name}`;
        }
        updateTotals();
      }
    } catch {
      discMsg.style.display = 'block';
      discMsg.style.color = '#dc2626';
      discMsg.textContent = '✗ No se pudo validar el código';
    } finally {
      if (!appliedDiscount) {
        discBtn.textContent = 'Aplicar';
        discBtn.disabled = false;
      }
    }
  });

  // Allow pressing Enter in discount input
  discInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); discBtn.click(); } });
});

// Expose variables for PayPal integration
window.MJCheckoutProduct = null;
window.MJAppliedDiscount = null;
window.MJShippingCost = 0;
window.MJShippingCurrency = isEN ? 'USD' : 'MXN';

// Update exposed variables when checkout loads
const _origLoadCheckout = window.loadCheckout || loadCheckout;
if (typeof loadCheckout !== 'undefined') {
  const _origSetProduct = function(p) {
    currentProduct = p;
    window.MJCheckoutProduct = p;
  };
}

// Watch for changes
const _origUpdateTotals = updateTotals;
const newUpdateTotals = function() {
  _origUpdateTotals();
  window.MJCheckoutProduct = currentProduct;
  // Solo actualizar si hay un descuento en el form, sino mantener el de Express
  if (appliedDiscount) {
    window.MJAppliedDiscount = appliedDiscount;
  }
  window.MJShippingCost = selectedShippingCost;
  window.MJShippingCheckout.refresh();
  if(window.MJBuenFin)window.dispatchEvent?.(new CustomEvent('mj:discountChanged'));
};

// Override updateTotals
if (typeof updateTotals !== 'undefined') {
  updateTotals = newUpdateTotals;
}
window.addEventListener('mj:buen-fin',()=>updateTotals());
window.MJBuenFin?.ready.then(()=>updateTotals());

// Also expose on DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(function() {
    window.MJCheckoutProduct = currentProduct;
    // Solo inicializar si no hay un descuento ya aplicado (ej: desde Express)
    if (!window.MJAppliedDiscount) {
      window.MJAppliedDiscount = appliedDiscount;
    }
    window.MJShippingCost = selectedShippingCost;
    // Trigger PayPal init now that product is ready
    if (typeof window.initPayPalWhenReady === 'function') {
      window.initPayPalWhenReady();
    }
  }, 600);
});
