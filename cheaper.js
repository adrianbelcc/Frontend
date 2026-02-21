import { supabase } from './supabaseclient.js'; // only import once

// ---------------- IMAGE HELPERS ----------------
function getSupabasePublicImage(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path; // already a valid URL

  const { data } = supabase
    .storage
    .from("product-images")
    .getPublicUrl(path);

  return data?.publicUrl || null;
}
function splitTitleWords(title) {
    if (!title) return [];
  
    return title
      // split camelCase: PowerBank → Power Bank
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      // split letters and numbers: 10000mAh → 10000 mAh
      .replace(/(\d+)([a-zA-Z]+)/g, "$1 $2")
      .replace(/([a-zA-Z]+)(\d+)/g, "$1 $2")
      // normalize
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  }
function calculateTitleSimilarity(originalTitle, productTitle) {
  const baseWords = splitTitleWords(originalTitle);
  const productWords = splitTitleWords(productTitle);

  if (!baseWords.length || !productWords.length) {
    return { ratio: 0, matches: 0, total: productWords.length };
  }

  let matches = 0;

  productWords.forEach(word => {
    if (baseWords.includes(word)) matches++;
  });

  const precision = matches / productWords.length; // short-title friendly
  const recall = matches / baseWords.length;       // long-title friendly

  const f1 =
    precision + recall === 0
      ? 0
      : (2 * precision * recall) / (precision + recall);

  return {
    ratio: f1,
    matches,
    total: productWords.length,
    precision,
    recall
  };
}
function showLoader() {
    const loader = document.getElementById("loading-overlay");
    const container = document.getElementById("cheaper-products");
  
    if (loader) loader.style.display = "flex";
    if (container) container.innerHTML = "";
  }
  
  function hideLoader() {
    const loader = document.getElementById("loading-overlay");
    if (loader) loader.style.display = "none";
  }
  
  // ---------------- REMOVE DUPLICATES ----------------
function removeDuplicateProducts(products) {
    const seen = new Set();
    const unique = [];
  
    products.forEach(p => {
      const key = `${p.title}|${p.price}`; // title + price as uniqueness key
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(p);
      }
    });
  
    console.log(`[DEDUP] Removed duplicates, ${products.length - unique.length} duplicates filtered`);
    return unique;
  }
  
function attachImageFallback(imgEl, rawSrc) {
  imgEl.onerror = () => {
    imgEl.onerror = null;
    const fallback = getSupabasePublicImage(rawSrc);
    if (fallback) imgEl.src = fallback;
  };
}

function truncateWords(str, num) {
  return str.split(" ").slice(0, num).join(" ") + (str.split(" ").length > num ? "…" : "");
}

function getStarsEmoji(rating) {
    if (!rating || isNaN(Number(rating))) return "";
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? "⭐" : "";
    return "⭐".repeat(fullStars) + halfStar;
  }
  

// ---------------- CURRENCY ----------------
window.conversionRates = window.conversionRates || {};
const currencySymbols = { USD: "$", EUR: "€", GBP: "£", PLN: "zł" };

function getCurrentCurrency() {
  return (localStorage.getItem("currency") || "USD").toUpperCase();
}

function updateAllProductPrices() {
  const currentCurrency = getCurrentCurrency();
  const rate = window.conversionRates[currentCurrency] || 1;
  const symbol = currencySymbols[currentCurrency] || "";

  document.querySelectorAll(".product-price").forEach(el => {
    const base = parseFloat(el.dataset.basePrice) || 0;
    el.textContent = `${symbol}${(base * rate).toFixed(2)}`;
  });
}

function updatePrices() {
  console.log("🔄 Updating prices for currency:", getCurrentCurrency());
  updateAllProductPrices();
}

window.updatePrices = updatePrices;

async function fetchCurrencyRates() {
  const { data, error } = await supabase.from('currency_rates').select('*');
  if (error) { console.error("Error fetching currency rates:", error); return; }
  data.forEach(rate => window.conversionRates[rate.code] = parseFloat(rate.rate_to_usd));
  console.log("💱 Currency rates loaded:", window.conversionRates);
  updatePrices();
}

fetchCurrencyRates();

// ---------------- MAIN ----------------
const container = document.getElementById("cheaper-products");
if (!container) throw new Error("Container #cheaper-products not found!");

const productJSON = localStorage.getItem("selectedProduct");
if (!productJSON) {
  container.innerHTML = "<p>No main product found.</p>";
  throw new Error("No main product in localStorage.");
}

const mainProduct = JSON.parse(productJSON);
const title = mainProduct.title || "";
const mainPrice = Number(mainProduct.price);

console.log(
    "[MAIN PRODUCT]",
    {
      title: mainProduct.title,
      price: mainProduct.price,
      priceType: typeof mainProduct.price
    }
  );
  
const queries = [
  { label: "full title", query: title },
  { label: "first 5 words", query: title.split(" ").slice(0, 5).join(" ") },
  { label: "title without numbers", query: title.replace(/\d+/g, "").trim() }
];

console.log("[CHEAPER] Queries to run:", queries.map(q => q.query));

async function fetchProducts(query) {
  const url = `${API_BASE_URL}/alt?keyword=${encodeURIComponent(query)}`;
  console.log(`[CHEAPER] Fetching products for query: "${query}"`);
  try {
    const res = await fetch(url);
    const data = await res.json();
    const normalized = window.normalizeBackendProducts ? window.normalizeBackendProducts(data.product) : data.product;
    console.log(`[CHEAPER] Found ${normalized?.length || 0} products for query: "${query}"`);
    return normalized || [];
  } catch (err) {
    console.error(`[CHEAPER] Error fetching products for "${query}":`, err);
    return [];
  }
}

// ---------------- RENDER ----------------
// ---------------- RENDER ----------------
// ---------------- RENDER ----------------
function renderProducts(products, container, eliminatedProducts = []) {
    container.innerHTML = "";
  
    // Helper to render a single card
    function createProductCard(p, index) {
      const div = document.createElement("div");
      div.className = "product";
      div.style.cssText = `
        display:flex;
        flex-direction:column;
        justify-content:space-between;
     
        padding:10px;
        box-sizing:border-box;
        border:1px solid #ddd;
        border-radius:8px;
        background:white;
      `;
  
      div.dataset.title = p.title || "Unknown";
      div.dataset.description = p.description || "No description available";
      div.dataset.price = p.price;
      div.dataset.rating = p.rating;
      div.dataset.source = p.source || "Unknown";
      div.dataset.condition = p.condition || "Unknown";
      div.dataset.detailUrl = p.detailUrl || "#";
      div.dataset.img = p.img;
      div.dataset.images = JSON.stringify(p.product_images || p.images || [p.img]);
  
      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85em; color:#777;">
          <p>#${index + 1}</p>
          ${p.isBest ? `<p style="color:orange; font-weight:600;">🏆 Best Product</p>` : ""}
          <p>${p.source || "Unknown"}</p>
        </div>
  
        <div class="product-image-box"
          style="
            width:100%;
            aspect-ratio: 3 / 3.5;
            border-radius:8px;
            margin:8px 0;
            overflow:hidden;
            display:flex;
            justify-content:center;
            align-items:center;
            background:#f5f5f5;
          ">
        </div>
  
        <h3 style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
          ${truncateWords(p.title, 10)}
        </h3>
  
        <p class="product-price" data-base-price="${p.price}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
          ${p.price}
        </p>
  
        ${p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0
          ? `<p style="font-size:0.85em; color:#555;">
               ${Number(p.rating).toFixed(1)} ${getStarsEmoji(Number(p.rating))}
             </p>`
          : `<div style="height:1.4em;"></div>`}
        
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:8px;">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <a href="${p.detailUrl}" target="_blank" style="
              background-color:orange; 
              color:white; 
              text-decoration:none; 
              padding:7px 14px; 
              border-radius:6px; 
              font-size:0.8em; 
              font-weight:500; 
              white-space:nowrap;
            ">
              🔗 View on site
            </a>
            <a href="#" class="find-cheaper-btn" style="
              background-color:#9ED7FF; 
              color:black; 
              text-decoration:none; 
              padding:7px 14px; 
              border-radius:6px; 
              font-size:0.8em; 
              font-weight:500; 
              white-space:nowrap;
            ">🔍 Find Cheaper</a>
          </div>
  
          <button class="like-btn" style="background:none; border:none; font-size:1.3em; cursor:pointer;">🧡</button>
        </div>
      `;
  
      // Images
      const imgBox = div.querySelector(".product-image-box");
      const imagesArray = p.product_images || p.images || [p.img];
      let thumbnailImg = (p.source && p.source.toLowerCase() === "ebay" && imagesArray.length > 1)
        ? imagesArray[1] : imagesArray[0];
  
      const img = document.createElement("img");
      img.src = thumbnailImg;
      img.alt = p.title || "Product image";
      img.style.display = "block";
      img.style.width = "100%";
      img.style.height = "100%";
  
      img.onload = () => {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = imgBox.clientWidth / imgBox.clientHeight;
        const cropTolerance = 0.2;
        if (boxAspect / imgAspect < 1 - cropTolerance || imgAspect / boxAspect < 1 - cropTolerance) {
          img.style.objectFit = "contain";
        } else {
          img.style.objectFit = "cover";
        }
      };
  
      attachImageFallback(img, thumbnailImg);
      imgBox.appendChild(img);
  
      // Heart button
      const heartBtn = div.querySelector(".like-btn");
      heartBtn.addEventListener("click", async e => {
        e.stopPropagation();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { alert("You must be logged in to add favorites."); return; }
  
        const insertData = {
          user_id: user.id,
          title: p.title,
          price: p.price,
          img: p.img,
          detailedURL: p.detailUrl,
          description: p.description,
          source: p.source,
          rating: p.rating,
          condition: p.condition,
          imaged: imagesArray
        };
  
        try {
          await supabase.from("liked_products").insert([insertData]);
          heartBtn.textContent = "💖";
        } catch (err) { console.error(err); alert("Failed to add favorite."); }
      });
  
      // Find Cheaper button
      const findCheaperBtn = div.querySelector(".find-cheaper-btn");
      findCheaperBtn.addEventListener("click", e => {
        e.stopPropagation();
        localStorage.setItem("selectedProduct", JSON.stringify(p));
        window.location.href = "alternative.html";
      });
  
      // Click card → product page
      div.addEventListener("click", e => {
        if (e.target.closest("a")) return;
        localStorage.setItem("selectedProduct", JSON.stringify(p));
        window.location.href = "product.html";
      });
  
      return div;
    }
  
    // ------------------ Render main products ------------------
    if (products.length) {
      products.forEach((p, i) => container.appendChild(createProductCard(p, i)));
    } else {
      // Center "Oops" message if no products
      container.style.display = "flex";
      container.style.justifyContent = "center";
      container.style.alignItems = "center";
      container.style.height = "100%";
      container.innerHTML = `
        <div style="
          display:flex;
          flex-direction:column;
          justify-content:center;
          align-items:center;
          min-height:300px;
          text-align:center;
          color:#555;
          font-size:1.5em;
          font-weight:500;
          background:#f9f9f9;
          border:2px dashed #ddd;
          border-radius:12px;
          padding:40px 20px;
        ">
          <p style="margin:0;">😔 Oops! No alternatives found.</p>
          <p style="font-size:0.9em; color:#888; margin-top:10px;">
            Try modifying your search or check back later for new deals.
          </p>
        </div>
      `;
    }
  
    // ------------------ Render eliminated products ------------------
    if (eliminatedProducts.length) {
        const otherSection = document.getElementById("other-products");
    
        // Create header ABOVE the eliminated products section
        const header = document.createElement("h3");
        header.style.cssText = "width:100%; text-align:center; margin:20px 0 10px; color:#555;";
       
    
        // Insert header BEFORE the other-products grid
        otherSection.insertAdjacentElement("beforebegin", header);
    
        // Append eliminated products into their own grid
        eliminatedProducts.forEach((p, i) => {
            otherSection.appendChild(createProductCard(p, i));
        });
    }
    
  
    updatePrices();
  }
  


// ---------------- FETCH AND RENDER ALL ----------------
// ---------------- FETCH AND RENDER ALL ----------------
async function fetchAllCategories() {
    try {
      showLoader();   // 👈 ADD THIS
  
      const allResults = await Promise.all(
        queries.map(q => fetchProducts(q.query))
      );
  
  
      let merged = allResults.flat();
      console.log(`[CHEAPER] Total products merged: ${merged.length}`);
  
      if (!merged.length) {
        console.warn("[CHEAPER] No products found from queries.");
        container.innerHTML = "<p>No products found.</p>";
        return;
      }
  
      // Ensure prices are numbers
      merged.forEach(p => {
        p.price = Number(p.price);
        if (isNaN(p.price)) console.warn(`[PRICE WARN] Invalid price for product:`, p);
      });
  
      // Calculate similarity
      merged.forEach(p => {
        const sim = calculateTitleSimilarity(title, p.title);
        p.titleSimilarity = sim.ratio;
        console.log(`[SIM] "${p.title}" → ${(sim.ratio * 100).toFixed(1)}% (${sim.matches}/${sim.total})`);
      });
  
      // Sort by similarity (highest first)
      merged.sort((a, b) => (b.titleSimilarity ?? 0) - (a.titleSimilarity ?? 0));
  
      // Filter by price <= mainPrice
      const cheaperOrEqual = merged.filter(p => !isNaN(p.price) && p.price < mainPrice);

      console.log(`[PRICE FILTER] ${cheaperOrEqual.length} / ${merged.length} products are <= main price`);
  
      // ------------------ BEST PRODUCT LOGIC ------------------
      let bestProduct = null;
      if (cheaperOrEqual.length) {
        const highestSim = Math.max(...cheaperOrEqual.map(p => p.titleSimilarity));
        const topSimProducts = cheaperOrEqual.filter(p => p.titleSimilarity === highestSim);
  
        const lowestPrice = Math.min(...topSimProducts.map(p => p.price));
        bestProduct = topSimProducts.find(p => Math.abs(p.price - lowestPrice) < 0.0001);
  
        cheaperOrEqual.forEach(p => p.isBest = (p === bestProduct));
  
        console.log("[BEST PRODUCT]", bestProduct || "No best product found");
      } else {
        console.warn("[BEST PRODUCT] No cheaper or equal products to choose from.");
      }
  
     // Remove duplicates before rendering
// Remove duplicates first
let filteredProducts = removeDuplicateProducts(cheaperOrEqual)
  .filter(p => (p.titleSimilarity ?? 0) >= 0.5);
  let eliminatedProducts = cheaperOrEqual.filter(p => !filteredProducts.includes(p));


// Log the products in order with price and similarity
console.log("[FINAL PRODUCT LIST]");
filteredProducts.forEach((p, i) => {
  console.log(
    `#${i + 1}  | Price: ${p.price} | Similarity: ${(p.titleSimilarity * 100).toFixed(1)}%${p.isBest ? " 🏆" : ""}`
  );
});

renderProducts(filteredProducts, container, eliminatedProducts);
hideLoader();   // 👈 ADD THIS



  
    } 
    catch (err) {
        console.error("[FETCH ALL CATEGORIES ERROR]", err);
        hideLoader();   // 👈 ADD THIS
        container.innerHTML = "<p>Error fetching products. Check console.</p>";
      }
      
  }
  
  fetchAllCategories();
  

