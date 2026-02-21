console.log("🧠 [FRONTEND] Script loaded");
// --- Simple frontend timeline helper ---
window.addEventListener('click', e => {
  if (e.target.id === 'searchButton') {
    frontendTimeline('🖱️ Search button physically clicked (raw event)');
  }
});
let savedTopSuggestions = [];
const frontendStart = performance.now();
const frontendLogs = [];

let lastAllRenderedProducts = []; // <-- NEW: snapshot of last fully rendered "all products"
let productsLoaded = false;

function frontendTimeline(label) {
  const diff = ((performance.now() - frontendStart) / 1000).toFixed(3);
  const now = new Date().toISOString().split("T")[1].split("Z")[0]; // HH:MM:SS.mmm
  const entry = `[${diff}s | ${now}] ${label}`;
  frontendLogs.push(entry);
  console.log(entry);
}
let originalQuery = "";
let expandedQuery = "";
let loadingDotsInterval = null;
// 🪙 Currency switcher setup
const currencyRates = {
  USD: 1,       // default
  EUR: 0.93,
  GBP: 0.81,
  PLN: 4.50
};
let currentCurrency = localStorage.getItem("currency") || "USD";


function startLoadingDots() {
  const container = document.getElementById("loadingDots");
  if (!container) return;

  container.classList.add("active");

  let dots = 0;
  loadingDotsInterval = setInterval(() => {
    dots = (dots + 1) % 4;

    // Always 3 characters wide
    if (dots === 0) {
      container.textContent = "\u00A0\u00A0\u00A0";
    } else {
      container.textContent = ".".repeat(dots).padEnd(3, "\u00A0");
    }
  }, 500);
}

function stopLoadingDots() {
  const container = document.getElementById("loadingDots");
  if (!container) return;

  clearInterval(loadingDotsInterval);
  loadingDotsInterval = null;

  container.classList.remove("active");
  container.textContent = "\u00A0\u00A0\u00A0";
}


function attachConditionFilterLogic() {
  const conditionBtns = document.querySelectorAll(".condition-btn");
  if (!conditionBtns.length) return;

  conditionBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      selectedCondition = btn.dataset.condition; // "All", "New", "Used", etc.
      conditionBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      reRenderWithCondition(); // apply filter immediately
    });
    
  });
  console.log("✅ Condition filter logic attached:", conditionBtns.length, "buttons");
}


// --- DOM elements ---
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("search");
const resultsDiv = document.getElementById("results");
const suggestionsDiv = document.getElementById("suggestions");
const sortSlider = document.getElementById("sortSlider");
const defaultBtn = document.getElementById("defaultBtn");

searchBtn.addEventListener("click", () => {
  const q = searchInput.value.trim();
  if (!q) return;

  if (window.location.pathname.includes("main.html")) {
    // Redirect to index.html with query parameter
    window.location.href = `index.html?query=${encodeURIComponent(q)}`;
  } else if (window.location.pathname.includes("index.html")) {
    // Already on index.html → run search directly
    triggerSearch(q);
    history.replaceState({}, "", `index.html?query=${encodeURIComponent(q)}`);
  }
});


// ---------------------------
// 🔹 Hide suggestions when clicking outside
// ---------------------------
document.addEventListener("click", (e) => {
  const suggestionsDiv = document.getElementById("suggestions");
  if (!suggestionsDiv) return;

  const clickedInside =
    suggestionsDiv.contains(e.target) || searchInput.contains(e.target);

  if (!clickedInside) {
    suggestionsDiv.style.display = "none";
    suggestionsDiv.innerHTML = "";
  }
});

// 🆕 Condition filter
const conditionBtns = document.querySelectorAll(".condition-btn");
let selectedCondition = "All";

let currentSort = "relevance";
let currentCondition = "all";

function reRenderWithCondition() {
  if (!Array.isArray(sourceProducts)) {
    console.error("Expected product array, got:", sourceProducts);
    sourceProducts = [];
  }

  console.log("🔹 Selected condition:", selectedCondition);
  console.log("🔹 Total source products:", sourceProducts.length);

  // copy original
  let filtered = [...sourceProducts];

  if (selectedCondition.toLowerCase() !== "all") {
    const sel = selectedCondition.toLowerCase().trim();
    filtered = filtered.filter(p => {
      const cond = (p.condition || "").toLowerCase().trim(); // trim spaces
      console.log("Checking product condition:", cond, "against selected:", sel); // debug
      return cond === sel;
    });
  }
  

  console.log("🔹 Filtered products count:", filtered.length);
  if (filtered.length === 0) {
    resultsDiv.innerHTML = `<p>No products found for "${selectedCondition}"</p>`;
    const loadBtn = document.getElementById("loadMoreBtn");
    if (loadBtn) loadBtn.style.display = "none";
    return; // 🔥 IMPORTANT: stop here so nothing else renders
  }
  

  currentlyFilteredProducts = [...filtered]; // store for slider / sorting
  window.allProducts = [...filtered];        // update global products for Load More

  console.log("🔹 Rendering filtered products:", filtered.length);
  renderProducts(filtered);
}




// ---------------------------
// Global variables
// ---------------------------
let sourceProducts = []; 
let currentlyFilteredProducts = []; 
let query = "";
// ---------------------------
// 🚫 Blocked title keywords (content filtering)
// ---------------------------
const BLOCKED_TITLE_KEYWORDS = [
  "anime",
  "hentai",
  "sexy",
  "nsfw",
  "erotic",
  "body pillow",
  "dakimakura"
];


// ---------------------------
// Helper: Normalize backend products
// ---------------------------
function normalizeBackendProducts(rawProducts) {
  if (!Array.isArray(rawProducts)) {
    console.warn("normalizeBackendProducts expected an array, got:", rawProducts);
    return [];
  }
  return rawProducts
    .map(p => ({
      title: p.product_title || p.title || "No title",
      price: (() => {
        const priceStr = p.app_sale_price ?? p.target_sale_price ?? p.price?.value ?? p.sale_price ?? p.original_price;
        const priceNum = parseFloat(priceStr);
        return isNaN(priceNum) ? 0 : priceNum;
      })(),
      img: p.product_main_image_url || p.image?.imageUrl || "",
      source: p.source || "Unknown",
      detailUrl: p.product_detail_url || p.itemWebUrl || "#",
      rating: p.product_rating || p.rating || (p.product_rating_percentage ? p.product_rating_percentage / 20 : null) || 0,
      description: p.product_description || "",
      images: p.product_images || p.product_small_image_urls?.string || [p.product_main_image_url || p.image?.imageUrl || ""],
      condition: p.condition || "Unknown"
    }))
    .filter(p => p.title && p.img && p.price > 0);
}
function normalizeText(text) {
  return (text || "").toLowerCase();
}


// ---------------------------
// Functions like triggerSearch() go below
// ---------------------------


// ---------------------------
// 🧩 Fetch suggestions for dropdown
// ---------------------------
// ---------------------------
// 🔹 Prefetch suggestions & parallel queries
// ---------------------------

let latestSuggestions = []; // cached suggestions for current query
let debounceTimer;

// Fetch suggestions from Datamuse (parallel for related words + synonyms)
// --- Fast dropdown suggestions (top 5 words) ---
async function fetchDropdownSuggestions(query) {
  if (!query.trim()) return [];
 

  try {
    const res = await fetch(`${API_BASE_URL}/suggest?q=${encodeURIComponent(query)}`);
    const suggestions = await res.json();
    return suggestions.slice(0, 5); // top 5 only
  } catch (err) {
    console.error("Backend /suggest fetch failed:", err);
    return [];
  }
}



// Prefetch suggestions while typing
// ---------------------------
// 🔹 Prefetch suggestions (dropdown) — fast, single-word
// ---------------------------
function renderDropdown(suggestions) {
  if (!suggestions.length) {
    suggestionsDiv.style.display = "none";
    return;
  }

  suggestionsDiv.innerHTML = suggestions
    .map(s => `<div class="suggestion-item">${s}</div>`)
    .join("");
  suggestionsDiv.style.display = "block";

  document.querySelectorAll(".suggestion-item").forEach(item => {
    item.onclick = () => {
      searchInput.value = item.textContent;
      suggestionsDiv.style.display = "none";
      triggerSearch(item.textContent); // trigger search when clicked
    };
  });
}

searchInput.addEventListener("input", e => {
  const q = e.target.value.trim();
  if (!q) {
    suggestionsDiv.style.display = "none";
    latestSuggestions = [];
    return;
  }

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    // 🔹 Top-5 dropdown suggestions (fast)
    latestSuggestions = await fetchDropdownSuggestions(q);
    renderDropdown(latestSuggestions);

    // 🔹 Full Datamuse slots (ml, rel_syn, rel_jjb, etc.) — logged for timeline
    if (q) {
        const fullSlots = await fetchDatamuseSlots(q);
        frontendTimeline(`Prefetched full Datamuse slots for "${q}"`);
        console.log("🧠 Prefetched full slots:", fullSlots);
    }
}, 200);



});

// ---------------------------
// 🔹 Expanded search terms (for backend) — full multi-word slots
// ---------------------------


// ---------------------------
// 🔍 Trigger search
// ---------------------------
// --- Full Datamuse slots (for logging + expanded search) ---
async function fetchDatamuseSlots(query) {
  if (!query.trim()) return [];

  const endpoints = [
    `https://api.datamuse.com/words?ml=${encodeURIComponent(query)}&max=10`,
    `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(query)}&max=10`,
    `https://api.datamuse.com/words?rel_jjb=${encodeURIComponent(query)}&max=10`,
    // add other endpoints you need: rel_bga, rel_trg, rel_com, rel_par, rel_spc
  ];

  const results = {};

  // Timeout helper
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Datamuse timeout")), 2000)
  );

  try {
    for (const url of endpoints) {
      // Race the fetch vs timeout
      const response = await Promise.race([fetch(url), timeoutPromise]);
      if (!response.ok) throw new Error(`Bad response: ${url}`);
      const json = await response.json();
      results[url] = json.map(w => w.word.toLowerCase());
    }

    console.log("🧠 Full Datamuse slots for query:", query, results);
    return results;

  } catch (err) {
    console.warn("⚠️ Datamuse fetch failed or timed out:", err.message);
    // fallback: use the query itself, no expansions
    return {};
  }
}

// --- Build expanded search term for backend ---
async function buildExpandedTerm(query) {
  if (query.split(" ").length <= 2) {
    const slots = await fetchDatamuseSlots(query); // full slots logged
    const topExtraWords = Object.values(slots).flat().slice(0, 3);
    return [query, ...topExtraWords].join(" ");
  }
  return query; // longer queries don't expand
}


async function triggerSearch(overrideKeyword) {
  query = overrideKeyword || searchInput.value.trim();
  // Hide suggestions when search is triggered
  query = overrideKeyword || searchInput.value.trim();

  // Hide suggestions immediately
  const suggestionsDiv = document.getElementById("suggestions");
  if (suggestionsDiv) {
    suggestionsDiv.style.display = "none";
    suggestionsDiv.innerHTML = "";
  }
  
  //  ← INSERT HERE: populate suggested searches section
 // 🔹 Suggested Searches Section
 const topSuggestions = latestSuggestions.slice(0, 4);


// ✅ Save these 4 suggestions for later reuse
savedTopSuggestions = [...topSuggestions]; 
 const suggestedSection = document.getElementById("suggestedSearches");
 const suggestedContainer = document.getElementById("suggestedContainer");
 
 if (suggestedSection && suggestedContainer) {
   suggestedContainer.innerHTML = ""; // clear previous suggestions
 
   topSuggestions.forEach(s => {
     const div = document.createElement("div");
     div.className = "suggested-item";
     div.textContent = s;
     div.onclick = () => {
       searchInput.value = s;
       triggerSearch(s);
     };
     suggestedContainer.appendChild(div);
 
     // 🔹 Add log here
     console.log("Adding suggested item:", s);
   });
 
   suggestedSection.style.display = topSuggestions.length > 0 ? "block" : "none";
 
   // 🔹 Log the final status
   console.log("Suggested searches section should now be visible:", suggestedSection.style.display);
   console.log("Total suggestions added:", suggestedContainer.children.length);
 }
 
  
  // Then continue with your frontendTimeline and backend fetch...
  frontendTimeline("User clicked search");
  

  if (!query) return;

  // ✅ Save query to localStorage
  saveSearch(query);
  
  let expandedTerm = await buildExpandedTerm(query);
  const url = `${API_BASE_URL}/search?keyword=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  
  // Always log raw response
  console.log("RAW Response object:", res);
  const rawText = await res.clone().text();
  console.log("RAW Response text:", rawText);
  
  const data = await res.json();
  console.log("Parsed JSON:", data);
  

// ✅ Log the full parsed response
console.log("📥 Full backend response:", data);


// Remove the loading notice
const oldNotice = document.getElementById("loadingNotice");
if (oldNotice) oldNotice.remove();


}



// ---------------------------
// 🔍 Trigger search
// ---------------------------
async function triggerSearch(overrideKeyword) {
  // Cancel any pending suggestion fetch
  clearTimeout(debounceTimer);

  query = overrideKeyword || searchInput.value.trim();

  // Hide and clear suggestions immediately
  const suggestionsDiv = document.getElementById("suggestions");
  if (suggestionsDiv) {
    suggestionsDiv.style.display = "none";
    suggestionsDiv.innerHTML = "";
  }

  
  frontendTimeline("User clicked search");
  startLoadingDots();
  if (!query) {
    console.warn("⚠️ Please enter a search term!");
    return;
  }
  saveSearch(query);
  logLastFiveSearches();
  // ✅ Keep current products visible, just add a small "Searching..." notice
let loadingNotice = document.getElementById("loadingNotice");
if (!loadingNotice) {
  loadingNotice = document.createElement("p");
  loadingNotice.id = "loadingNotice";
  loadingNotice.textContent = "⏳ Searching...";
  resultsDiv.appendChild(loadingNotice);
}



  try {
    // Expand short keywords for AliExpress only
    let expandedTerm = query;
    if (query.split(" ").length <= 2) {
      expandedTerm = await buildExpandedTerm(query);
      frontendTimeline(`Expanded search term: "${expandedTerm}"`);
    }
    
    originalQuery = query;
expandedQuery = expandedTerm;


    // Send original for eBay, expanded for AliExpress
    const url = `${API_BASE_URL}/search?keyword=${encodeURIComponent(query)}&expanded=${encodeURIComponent(expandedTerm)}`;
    frontendTimeline(`🚀 Sending fetch request to backend: ${url}`); // <-- ADD HERE
    const tRequest = performance.now();
    

    const res = await fetch(url);
    frontendTimeline("📡 Response headers received from backend"); // <-- ADD HERE
    

    const data = await res.json();
frontendTimeline(`Response body parsed — took ${((performance.now() - tRequest) / 1000).toFixed(2)}s since request`);
console.log("RAW Response object:", data);

sourceProducts = normalizeBackendProducts(data.product || []);
currentlyFilteredProducts = [...sourceProducts]; // for filters
window.allProducts = [...sourceProducts];        // for Load More

// ✅ Apply currently selected condition
reRenderWithCondition();

// ✅ Save last 5 products to localStorage
localStorage.setItem("lastProducts", JSON.stringify(sourceProducts.slice(0, 5)));

stopLoadingDots();
// ------------------------
// Suggested searches update AFTER products rendered
// ------------------------
const topSuggestions = latestSuggestions.length
  ? latestSuggestions.slice(0, 4)
  : ["electronics", "fashion", "toys", "home"];
  savedTopSuggestions = [...topSuggestions];
const suggestedSection = document.getElementById("suggestedSearches");
const suggestedContainer = document.getElementById("suggestedContainer");

if (suggestedSection && suggestedContainer) {
  suggestedContainer.innerHTML = ""; // clear previous suggestions
  topSuggestions.forEach(s => {
    const div = document.createElement("div");
    div.className = "suggested-item";
    div.textContent = s;
    div.onclick = () => {
      searchInput.value = s;
      triggerSearch(s);
    };
    suggestedContainer.appendChild(div);
  });
  suggestedSection.style.display = topSuggestions.length > 0 ? "block" : "none";
}
// ✅ Mirror to the second suggestion bar
// ------------------------
// SECOND SUGGESTED BAR (Mirrors the first exactly)
// ------------------------
 // make global for filtering
   
window.allProducts = [...sourceProducts];
   // show all products by default
currentlyFilteredProducts = [...sourceProducts];




    if (!sourceProducts.length) {
      resultsDiv.innerHTML = "<p>No products found.</p>";
      return;
    }

    // Reset slider to default
    window.sourceProducts = sourceProducts; // store globally first
    sortSlider.value = 50;
    frontendTimeline("🎨 Rendering products started");

    frontendTimeline("✅ Rendering products finished");
    
  

    // Log all slider scenarios automatically
    logAllSliderScenarios();

  } catch (err) {
    console.error("❌ [FRONTEND] Error fetching products:", err);
   

    resultsDiv.innerHTML = "<p>⚠️ Error fetching data. Check console.</p>";
  }
}
// --- Search history helpers ---
function saveSearch(query) {
  let history = JSON.parse(localStorage.getItem("searchHistory") || "[]");

  // Keep only last 50 searches to avoid infinite growth
  history.push({ query, time: new Date().toISOString() });
  if (history.length > 50) history = history.slice(-50);

  localStorage.setItem("searchHistory", JSON.stringify(history));
}

function getSearchHistory() {
  return JSON.parse(localStorage.getItem("searchHistory") || "[]");
}

// --- helper to log last 5 searches ---
function logLastFiveSearches() {
  const history = getSearchHistory();
  const lastFive = history.slice(-5).map(h => h.query);

  while (lastFive.length < 5) {
    lastFive.push("");
  }

  console.log("🧠 Last 5 searches:", lastFive.join(" | "));
}

// Helpers (move outside renderProducts)
function truncateWords(str, wordLimit = 10) {
  const words = str.split(/\s+/);
  if (words.length <= wordLimit) return str;
  return words.slice(0, wordLimit).join(" ") + "…";
}

function getStars(rating) {
  const num = Number(rating);
  if (!num || num <= 0) return "";
  const decimal = num % 1;
  let rounded = decimal >= 0.8 ? Math.ceil(num) : Math.floor(num);
  return "⭐".repeat(rounded);
}

function formatPrice(basePrice) {
  const converted = (basePrice * currencyRates[currentCurrency]).toFixed(2);
  switch(currentCurrency) {
      case "USD": return ` $${converted}`;
      case "EUR": return ` €${converted}`;
      case "GBP": return ` £${converted}`;
      case "PLN": return ` ${converted} zł`;
      default: return `$${converted}`;
  }
}

// Updates prices in the DOM
function updatePrices() {
  // Update list products
  document.querySelectorAll(".product-price").forEach(el => {
      const base = parseFloat(el.dataset.basePrice);
      el.textContent = formatPrice(base);
  });

  // Update main product (if exists)
  const mainPriceEl = document.getElementById("mainProductPrice");
  if (mainPriceEl) {
      const base = parseFloat(mainPriceEl.dataset.basePrice);
      mainPriceEl.textContent = formatPrice(base);
  }
}

function getSupabasePublicImage(path) {
  if (!path) return null;

  try {
    const { data } = supabase
      .storage
      .from("product-images") // 🔴 use YOUR bucket name
      .getPublicUrl(path);

    return data?.publicUrl || null;
  } catch (e) {
    console.warn("Supabase image error:", e);
    return null;
  }
}

function attachImageFallback(imgEl, originalSrc) {
  let triedSupabase = false;

  imgEl.onerror = () => {
    if (triedSupabase) {
      imgEl.onerror = null;
      imgEl.src = "placeholder.png";
      return;
    }

    triedSupabase = true;

    const supabaseUrl = getSupabasePublicImage(originalSrc);
    if (supabaseUrl) {
      imgEl.src = supabaseUrl;
    } else {
      imgEl.src = "placeholder.png";
      imgEl.onerror = null;
    }
  };
}

// ---------------------------
// 🖼️ Render products
// ---------------------------
// ✅ Correct version
function renderProducts(products) {
  const renderStart = performance.now();
  frontendTimeline(`Rendering ${products.length} products started`);

  resultsDiv.innerHTML = "";
  
  // Filter invalid products
 const normalizedQuery = normalizeText(query);

// 🔓 If user searched ANY blocked word → allow everything
const unlockAll = BLOCKED_TITLE_KEYWORDS.some(word =>
  normalizedQuery.includes(word)
);

products = products.filter(p => {
  if (!p || !p.title || isNaN(p.price) || p.price <= 0) return false;

  // If unlock triggered → allow all products
  if (unlockAll) return true;

  const title = normalizeText(p.title);

  // Block if title contains any blocked keyword
  const hasBlockedWord = BLOCKED_TITLE_KEYWORDS.some(word =>
    title.includes(word)
  );

  return !hasBlockedWord;
});


  if (!products.length) {
    resultsDiv.innerHTML = "<p>No products found.</p>";
    document.getElementById("loadMoreBtn").style.display = "none";
    return;
  }

  products.forEach((p, i) => {
    const div = document.createElement("div");
    div.className = "product";
    // AFTER div.innerHTML = `...`:


    div.dataset.title = p.title;
    div.dataset.description = p.description || "No description available";
    div.dataset.images = JSON.stringify(p.images || [p.img]);
    div.dataset.price = p.price;
    div.dataset.img = p.img;
    div.dataset.detailUrl = p.detailUrl;
    div.dataset.source = p.source;
    div.dataset.rating = p.rating;
    div.dataset.condition = p.condition;
    
    div.innerHTML = `
      <div style="display:flex; flex-direction:column; justify-content:space-between; height:100%; width:100%; max-width:340px; padding:0px; box-sizing:border-box;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85em; color:#777;">
            <p>#${i + 1}</p>
            <p>${p.source}</p>
          </div>

        <div class="product-image-box"
     style="width:100%; height:200px; border-radius:8px; margin:8px 0; overflow:hidden; display:flex; justify-content:center; align-items:center; background:white;">
</div>


          <h3 style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
            ${truncateWords(p.title, 10)}
          </h3>

          <p class="product-price" data-base-price="${p.price}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
            ${formatPrice(p.price)}
          </p>

          ${p.rating && !isNaN(Number(p.rating)) ? `<p style="font-size:0.85em; color:#555;">${Number(p.rating).toFixed(1)} ${getStars(p.rating)}</p>` : `<div style="height:1.4em;"></div>`}
        </div>
<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:8px;">

  <!-- LEFT SIDE: two stacked buttons -->
  <div style="display:flex; flex-direction:column; gap:6px;">
    <a href="${p.detailUrl}" target="_blank"
       style="background-color:orange; color:white; text-decoration:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; white-space:nowrap;">
      🔗 View on site
    </a>

 <a href="#" class="find-cheaper-btn" 
   style="background-color:#9ED7FF; color:black; text-decoration:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; white-space:nowrap;">
  🔍 Find Cheaper
</a>


  </div>

  <!-- RIGHT SIDE: heart button stays unchanged -->
  <button style="background:none; border:none; font-size:1.3em; cursor:pointer;">🧡</button>
</div>

      </div>
    `;
    const findCheaperBtn = div.querySelector(".find-cheaper-btn");
findCheaperBtn.addEventListener("click", (e) => {
  e.stopPropagation(); // prevent triggering the product card click

  const productData = {
    title: div.dataset.title,
    description: div.dataset.description || "No description available",
    price: Number(div.dataset.price),
    img: div.dataset.img,
    detailUrl: div.dataset.detailUrl,
    source: div.dataset.source || "Unknown",
    rating: Number(div.dataset.rating) || null,
    condition: div.dataset.condition || "Unknown",
    images: div.dataset.images ? JSON.parse(div.dataset.images) : [div.dataset.img]
  };

  // Save the product info for alternative.html
  localStorage.setItem("selectedProduct", JSON.stringify(productData));

  // Go to alternative.html
  window.location.href = "alternative.html";
});

const imgBox = div.querySelector(".product-image-box");

// Give the box a visible background
imgBox.style.backgroundColor = "#f5f5f5"; // slightly darker than white

const imagesArray = [
  p.img,
  ...(Array.isArray(p.images) ? p.images.filter(i => i && i !== p.img) : [])
];


// ✅ Use second image only for eBay
let thumbnailImg;
if (p.source && p.source.toLowerCase() === "ebay" && imagesArray.length > 1) {
  thumbnailImg = imagesArray[1]; // second image for eBay
} else {
  thumbnailImg = imagesArray[0]; // first image for others
}

const img = document.createElement("img");
img.src = thumbnailImg;
img.alt = p.title || "Product image";
img.style.display = "block";
img.style.width = "100%";
img.style.height = "100%";
img.style.borderRadius = "0";

// Wait for image to load to check dimensions
img.onload = () => {
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const boxAspect = imgBox.clientWidth / imgBox.clientHeight;

  const cropTolerance = 0.2; // 20%
  if (boxAspect / imgAspect < 1 - cropTolerance || imgAspect / boxAspect < 1 - cropTolerance) {
    img.style.objectFit = "contain"; // fully inside
  } else {
    img.style.objectFit = "cover"; // mostly fits
  }
};

// Apply Supabase fallback
attachImageFallback(img, thumbnailImg);

imgBox.appendChild(img);

    const heartBtn = div.querySelector("button"); // select the heart button
    heartBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
    
      const productData = {
        title: div.dataset.title,
        description: div.dataset.description || "No description available",
        price: Number(div.dataset.price),
        img: div.dataset.img,
        detailUrl: div.dataset.detailUrl,
        source: div.dataset.source || "Unknown",
        rating: Number(div.dataset.rating) || null,
        condition: div.dataset.condition || "Unknown",
        images: div.dataset.images ? JSON.parse(div.dataset.images) : [div.dataset.img]
      };
    
      console.log("🧡 Heart clicked for product:", productData.title);
    
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          alert("You must be logged in to add favorites.");
          return;
        }
    
        const { data, error } = await supabase
          .from("liked_products")
          .insert([{
            user_id: user.id,
            title: productData.title,
            price: productData.price,
            img: productData.img,
            detailedURL: productData.detailUrl,
            description: productData.description,
            source: productData.source,
            rating: productData.rating,
            condition: productData.condition,
            imaged: productData.images
          }]);
    
        if (error) {
          console.error("❌ Supabase insert error:", error, "Attempted data:", productData);
          alert("Failed to add favorite. See console for details.");
          return;
        }
    
        console.log("✅ Added to favorites:", data);
        heartBtn.textContent = "💖";
    
      } catch (err) {
        console.error("❌ Unexpected error in heart button:", err);
        alert("An unexpected error occurred. See console for details.");
      }
    });
    
    
    

    // Attach click handler to the whole product card
div.addEventListener("click", (e) => {
  // If the click was on the "View on site" link, let it work normally
  if (e.target.closest("a")) {
    return; // browser follows the external link
  }

  // Otherwise → save product data and go to product.html
  const productData = {
    title: p.title,
    description: p.description || "No description available",
    price: p.price,
    source: p.source || "Unknown",
    rating: p.rating || null,
    condition: p.condition || "Unknown",
    detailUrl: p.detailUrl || "#",
    img: p.img,
    images: p.product_images || p.images || [p.img]
  };

  localStorage.setItem("selectedProduct", JSON.stringify(productData));
  window.location.href = "product.html";
});

    resultsDiv.appendChild(div);
    frontendTimeline(`Rendered product #${i + 1} in ${(performance.now() - renderStart).toFixed(2)}ms`);
  });

  // After all products are rendered, update prices
  updatePrices();

  // Show Load More button
  document.getElementById("loadMoreBtn").style.display = "block";
}

const loadMoreBtn = document.getElementById("loadMoreBtn");

loadMoreBtn.addEventListener("click", async () => {
  const originalText = loadMoreBtn.textContent;

  loadMoreBtn.disabled = true;
  loadMoreBtn.textContent = "Loading...";

  try {
    const response = await fetch(
      `${API_BASE_URL}/load-more-products?keyword=${encodeURIComponent(originalQuery)}&expanded=${encodeURIComponent(expandedQuery)}&offset=${window.allProducts.length}`
    );

    const rawNewProducts = await response.json();

    const newProducts = normalizeBackendProducts(rawNewProducts.product || []);
    const existingKeys = new Set(window.allProducts.map(p => p.detailUrl));
    const uniqueNewProducts = newProducts.filter(
      p => !existingKeys.has(p.detailUrl)
    );

    if (!uniqueNewProducts.length) {
      loadMoreBtn.style.display = "none";
      return;
    }

    window.allProducts = [...window.allProducts, ...uniqueNewProducts];
    currentlyFilteredProducts = [...window.allProducts];

    renderProducts(window.allProducts);

  } catch (err) {
    console.error("Error loading more products:", err);
  } finally {
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = originalText;
  }
});



// =============================
// ✅ CONDITION FILTER FUNCTION
// =============================




// ---------------------------
// 🧮 Scoring helpers
// ---------------------------
function relevancePoints(title) {
  const queryWords = query.toLowerCase().split(/\s+/);
  const titleWords = title.toLowerCase().split(/\s+/);
  const matches = queryWords.filter(w => titleWords.includes(w)).length;
  return Math.min(matches, 4); // max 4 points
}

function pricePoints(price, avgPrice) {
  if (price <= avgPrice / 4) return 4;
  if (price <= avgPrice / 2) return 2;
  if (price <= avgPrice) return 1;
  return 0;
}

// ---------------------------
// 🖥️ Log all slider scenarios for debugging
// ---------------------------
function logAllSliderScenarios() {
  if (!sourceProducts.length) return;

  const avgPrice = sourceProducts.reduce((sum, p) => sum + p.price, 0) / sourceProducts.length;

  const scenarios = [
    { name: "Max Relevance (0–10)", slider: 5 },
    { name: "Between Relevance & Default (11–35)", slider: 25 },
    { name: "Default (36–64)", slider: 50 },
    { name: "Between Default & Price (65–89)", slider: 75 },
    { name: "Max Price (90–100)", slider: 95 },
  ];

  scenarios.forEach(s => {
    console.log(`\n===== ${s.name} =====`);

    // copy sourceProducts
    let scoredProducts = [...sourceProducts].map(p => {
      let score = 0;
      const queryWords = query.toLowerCase().split(/\s+/);
      const titleWords = p.title.toLowerCase().split(/\s+/);
      const matches = titleWords.filter(w => queryWords.includes(w)).length;
      const percentage = (matches / titleWords.length) * 100;
      const pr = pricePoints(p.price, avgPrice);
      const rel = relevancePoints(p.title);

      if (s.slider <= 10) {
        score = percentage;
        p.match = percentage;
      } 
      else if (s.slider <= 35) {
        const group = Math.floor(percentage / 10) * 10;
        p.matchGroup = group;
        score = group + (100 - p.price / avgPrice); // group first, then cheaper higher
      } 
      else if (s.slider <= 64) {
        score = 0; // backend order
      } 
      else if (s.slider <= 89) {
        // divide prices into quartiles
        const sortedByPrice = [...sourceProducts].sort((a, b) => a.price - b.price);
        const qSize = Math.ceil(sortedByPrice.length / 4);
        const q1 = sortedByPrice.slice(0, qSize);
        const q2 = sortedByPrice.slice(qSize, qSize * 2);
        const q3 = sortedByPrice.slice(qSize * 2, qSize * 3);
        const q4 = sortedByPrice.slice(qSize * 3);

        const findQuartile = prod => {
          if (q1.includes(prod)) return 1;
          if (q2.includes(prod)) return 2;
          if (q3.includes(prod)) return 3;
          return 4;
        };

        p.quartile = findQuartile(p);
        p.match = percentage;
        score = (p.quartile * 1000) + percentage;
      } 
      else {
        score = -p.price; // cheapest to top
      }

      return { ...p, score };
    });

    // sort properly for each mode
    if (s.slider <= 10) {
      scoredProducts.sort((a, b) => b.score - a.score);
    } else if (s.slider <= 35) {
      scoredProducts.sort((a, b) => b.matchGroup - a.matchGroup || a.price - b.price);
    } else if (s.slider <= 64) {
      // default = keep order
    } else if (s.slider <= 89) {
      scoredProducts.sort((a, b) => a.quartile - b.quartile || b.match - a.match);
    } else {
      scoredProducts.sort((a, b) => a.price - b.price);
    }

    // unified final log
    scoredProducts.forEach((p, i) => {
      let logLine = `#${i + 1}: Price: $${p.price.toFixed(2)}`;
      if (s.slider <= 10) logLine += ` | Match: ${p.match.toFixed(1)}%`;
      else if (s.slider <= 35) logLine += ` | Group: ${p.matchGroup}%`;
      else if (s.slider <= 89) logLine += ` | Quartile: ${p.quartile} | Match: ${p.match.toFixed(1)}%`;
      console.log(logLine);
    });
  });
}


// ---------------------------
// 🔧 Re-rank products based on slider
// ---------------------------
function reRankProducts() {
  const baseProducts =
    (currentlyFilteredProducts && currentlyFilteredProducts.length)
      ? currentlyFilteredProducts
      : (window.allProducts && window.allProducts.length)
        ? window.allProducts
        : window.sourceProducts;

  if (!baseProducts || !baseProducts.length) return;


  const slider = parseInt(sortSlider.value); // 0..100
  const avgPrice = baseProducts.reduce((sum, p) => sum + p.price, 0) / baseProducts.length;

  let scoredProducts = [];

  // --- MODE: Default (36-64) ---
  if (slider >= 36 && slider <= 64) {
    // keep backend order exactly as received
    scoredProducts = [...baseProducts].map(p => ({ ...p, score: 0 }));
  }

  // --- MODE: Max Relevance (0-10) ---
  else if (slider <= 10) {
    const queryWords = query.toLowerCase().split(/\s+/);
    scoredProducts = baseProducts.map(p => {
      const titleWords = p.title.toLowerCase().split(/\s+/);
      const matches = titleWords.filter(w => queryWords.includes(w)).length;
      const percentage = (titleWords.length ? (matches / titleWords.length) * 100 : 0);
      return { ...p, match: percentage, score: percentage }; // higher = better
    });
    // sort by match% desc
    scoredProducts.sort((a, b) => b.score - a.score);
  }

  // --- MODE: Between Relevance & Default (11-35) ---
  else if (slider >= 11 && slider <= 35) {
    const queryWords = query.toLowerCase().split(/\s+/);
    // Build buckets (0-10, 10-20, etc) then sort inside bucket by price ascending
    const withBuckets = baseProducts.map(p => {
      const titleWords = p.title.toLowerCase().split(/\s+/);
      const matches = titleWords.filter(w => queryWords.includes(w)).length;
      const percentage = (titleWords.length ? (matches / titleWords.length) * 100 : 0);
      const bucket = Math.floor(percentage / 10) * 10; // 0,10,20,...
      return { ...p, match: percentage, bucket };
    });

    // sort: bucket desc (higher % first), then price asc inside bucket
    withBuckets.sort((a, b) => {
      if (b.bucket !== a.bucket) return b.bucket - a.bucket; // higher bucket first
      return a.price - b.price; // cheaper first inside same bucket
    });

    scoredProducts = withBuckets.map((p, i) => ({ ...p, score: (p.bucket * 1000) - p.price })); // optional score field
  }

  // --- MODE: Between Default & Price (65-89) : quartiles by price, inside each quartile sort by match% desc ---
  else if (slider >= 65 && slider <= 89) {
    const queryWords = query.toLowerCase().split(/\s+/);
    // 1. sort all by price asc
    const sortedByPrice = [...baseProducts].sort((a, b) => a.price - b.price);
    const quartileSize = Math.ceil(sortedByPrice.length / 4);

    // 2. build quartile arrays
    const quartiles = [
      sortedByPrice.slice(0, quartileSize),
      sortedByPrice.slice(quartileSize, quartileSize * 2),
      sortedByPrice.slice(quartileSize * 2, quartileSize * 3),
      sortedByPrice.slice(quartileSize * 3)
    ];

    // 3. compute match% for each product and sort inside each quartile by match% desc
    const processedQuartiles = quartiles.map((group, qIndex) => {
      const processed = group.map(p => {
        const titleWords = p.title.toLowerCase().split(/\s+/);
        const matches = titleWords.filter(w => queryWords.includes(w)).length;
        const percentage = (titleWords.length ? (matches / titleWords.length) * 100 : 0);
        return { ...p, quartile: qIndex + 1, match: percentage };
      });
      processed.sort((a, b) => b.match - a.match);
      return processed;
    });

    // 4. flatten quartiles in order (quartile 1 first = cheapest band)
    scoredProducts = processedQuartiles.flat().map((p, i) => ({ ...p, score: ((4 - (p.quartile - 1)) * 1000) + p.match }));
    // note: score is for internal use only; rendering uses scoredProducts order already
  }

  // --- MODE: Price-weighted mix (51-64 mapped into 51-64) ---
  else if (slider > 50 && slider < 65) {
    // smooth mix leaning to price for 51..64
    const priceWeight = 4 * ((slider - 50) / 15); // 0..4
    const relWeight = 3 * (1 - ((slider - 50) / 15)); // 3..0
    const queryWords = query.toLowerCase().split(/\s+/);

    scoredProducts = baseProducts.map(p => {
      const titleWords = p.title.toLowerCase().split(/\s+/);
      const matches = titleWords.filter(w => queryWords.includes(w)).length;
      const matchPoints = Math.min(matches, 4);
      const pr = pricePoints(p.price, avgPrice);
      const score = pr * priceWeight + matchPoints * relWeight;
      return { ...p, match: (titleWords.length ? (matches / titleWords.length) * 100 : 0), score };
    });

    scoredProducts.sort((a, b) => b.score - a.score);
  }

  // --- MODE: Price-weighted (51-64 already handled) and fallback for >50 general case (if any) ---
  // (note: >89 handled below)
  // --- MODE: Max Price (90-100) ---
  else if (slider >= 90) {
    // pure cheapest-first
    scoredProducts = [...baseProducts].sort((a, b) => a.price - b.price).map((p, i) => ({ ...p, score: -p.price }));
  }

  // Safety fallback: if none matched, use backend order
  if (!scoredProducts || !scoredProducts.length) {
    scoredProducts = [...baseProducts].map(p => ({ ...p, score: 0 }));
  }

  // ---- OPTIONAL: unified console log showing the final order for this slider position ----
  // (keeps logs concise: index, price, and only the extra fields relevant)
  console.log(`\n===== RENDER ORDER FOR SLIDER=${slider} =====`);
  scoredProducts.forEach((p, i) => {
    let line = `#${i + 1}: Price: $${p.price.toFixed(2)}`;
    if (p.match !== undefined) line += ` | Match: ${p.match.toFixed(1)}%`;
    if (p.bucket !== undefined) line += ` | Group: ${p.bucket}%`;
    if (p.quartile !== undefined) line += ` | Quartile: ${p.quartile}`;
    console.log(line);
  });

  // Finally render in the (now correct) order
  renderProducts(scoredProducts);
  

}
// =========================
// 🖱️ Hover Preview Logic
// =========================
// =========================
// 🖱️ Hover Preview Logic
// =========================

// The preview section we made in HTML

// =========================
// 🖱️ Hover Preview Logic
// =========================



// -----------------------------
// 1️⃣ Hovering a PRODUCT
// -----------------------------
// -----------------------------
// 1️⃣ Hovering a PRODUCT (fixed version)
// -----------------------------
// -----------------------------
// 1️⃣ Hovering a PRODUCT (fixed version with Supabase fallback)
// -----------------------------
let hoverTimer = null;
let hoverTarget = null; // track which product started the hover
const PREVIEW_DELAY = 600; // 0.6s

resultsDiv.addEventListener("mouseover", e => {
  const floatingPreview = document.getElementById("floatingPreview");
  if (floatingPreview && floatingPreview.contains(e.target)) return;

  const productDiv = e.target.closest(".product");
  if (!productDiv) return;

  if (hoverTarget === productDiv && hoverTimer) return;

  clearTimeout(hoverTimer);
  hoverTarget = productDiv;

  hoverTimer = setTimeout(() => {
    if (hoverTarget !== productDiv) return;

    const images = JSON.parse(productDiv.dataset.images || "[]");
    const title = productDiv.dataset.title || "No title";
    const previewContent = document.getElementById("previewContent");
    if (!previewContent) return;

    previewContent.innerHTML = "";

    // Title
    const titleEl = document.createElement("h3");
    titleEl.textContent = title;
    titleEl.style.marginBottom = "10px";
    previewContent.appendChild(titleEl);

    // Thumbnails
    images.forEach(imgSrc => {
      const thumb = document.createElement("img");
      thumb.className = "preview-thumb";
      thumb.style.width = "160px";
      thumb.style.cursor = "pointer";
      thumb.style.borderRadius = "4px";
      thumb.style.margin = "6px";

      // ✅ Original src first
      thumb.src = imgSrc;
      thumb.alt = "Product preview";

      // ❗ fallback only if it fails
      thumb.onerror = () => {
        const fallback = getSupabasePublicImage(imgSrc); // your function
        if (fallback) {
          thumb.src = fallback;
          thumb.alt = "Image from Supabase";
        } else {
          thumb.src = "placeholder.png";
          thumb.alt = "Image not available";
        }
        thumb.onerror = null; // stop infinite loop
      };

      previewContent.appendChild(thumb);
    });
  }, PREVIEW_DELAY);
});

resultsDiv.addEventListener("mouseout", e => {
  const toEl = e.relatedTarget;
  const floatingPreview = document.getElementById("floatingPreview");

  if (floatingPreview && floatingPreview.contains(toEl)) return;
  if (hoverTarget && hoverTarget.contains(toEl)) return;

  clearTimeout(hoverTimer);
  hoverTimer = null;
  hoverTarget = null;
});


// -----------------------------
// 2️⃣ Hovering a THUMBNAIL inside Product Preview
// -----------------------------
const previewContent = document.getElementById("previewContent");

previewContent.addEventListener("mouseover", e => {
  const thumb = e.target.closest(".preview-thumb");
  if (!thumb) return;

  const floatingPreview = document.getElementById("floatingPreview");
  const floatingImg = document.getElementById("floatingPreviewImage");

  if (floatingPreview && floatingImg) {
    let imgUrl = thumb.dataset.originalSrc || thumb.src; // use dataset if available
    floatingImg.src = imgUrl;
    floatingImg.alt = "Product preview";

    // ❗ Fallback if image fails
    floatingImg.onerror = () => {
      const fallback = getProductImageUrl(imgUrl);
      floatingImg.src = fallback || "placeholder.png";
      floatingImg.alt = "Image from Supabase";

      // Stop infinite loop
      floatingImg.onerror = null;
    };

    floatingPreview.style.display = "block"; // show the preview
  }
});

previewContent.addEventListener("mouseout", e => {
  const thumb = e.target.closest(".preview-thumb");
  if (!thumb) return;

  const floatingPreview = document.getElementById("floatingPreview");
  if (floatingPreview) floatingPreview.style.display = "none";
});

// -----------------------------
// 3️⃣ Hide floating preview if you leave Product Preview area completely
// -----------------------------
previewContent.addEventListener("mouseleave", () => {
  const floatingPreview = document.getElementById("floatingPreview");
  if (floatingPreview) floatingPreview.style.display = "none";
});

// -----------------------------
// 🖱️ Clicking a PRODUCT also opens preview instantly
// -----------------------------
resultsDiv.addEventListener("click", e => {
  const productDiv = e.target.closest(".product");
  if (!productDiv) return;

  const images = JSON.parse(productDiv.dataset.images || "[]");
  const title = productDiv.dataset.title || "No title";
  const previewContent = document.getElementById("previewContent");
  if (!previewContent) return;

  // Clear previous content
  previewContent.innerHTML = "";

  // Add product title
  const titleEl = document.createElement("h3");
  titleEl.textContent = title;
  titleEl.style.marginBottom = "10px";
  previewContent.appendChild(titleEl);

  // Add thumbnails
  images.forEach(imgSrc => {
    const thumb = document.createElement("img");
    thumb.src = imgSrc;
    thumb.className = "preview-thumb";
    thumb.style.width = "160px";
    thumb.style.cursor = "pointer";
    thumb.style.borderRadius = "4px";
    thumb.style.margin = "6px";
    previewContent.appendChild(thumb);
  });
});
function applyFiltersAndSort() {
  if (!window.allProducts || !window.allProducts.length) return;

  let filtered = [...window.allProducts];

  if (currentCondition !== "all") {
    filtered = filtered.filter(p => {
      const cond = (p.condition || "unknown").toLowerCase();
      return cond === currentCondition; // backend normalized
    });
  }

  // 🔥 NEW FIX: if no products match, show message and STOP
  if (filtered.length === 0) {
    resultsDiv.innerHTML = `
    <div style="
      margin: 40px auto;
      padding: 25px 30px;
      max-width: 400px;
      background: #fafafa;
      border-radius: 10px;
      text-align: center;
      border: 1px solid #eee;
      color: #555;
    ">
      <div style="font-size: 2em; margin-bottom: 10px;">⚠️</div>
      <div style="font-size: 1.15em; font-weight: 600;">
        No products match this condition
      </div>
      <div style="font-size: 0.9em; color: #777; margin-top: 6px;">
        Condition selected: <strong>${currentCondition}</strong>
      </div>
    </div>
  `;
  
  
    document.getElementById("loadMoreBtn").style.display = "none";
    return; // 🔥 IMPORTANT: prevents reRankProducts() from overwriting
  }

  currentlyFilteredProducts = filtered;

  // Only sort if we have products
  reRankProducts();
}



// ---------------------------
// 🖱️ Event listeners
// ---------------------------
sortSlider.addEventListener("input", reRankProducts);
defaultBtn.addEventListener("click", () => {
  sortSlider.value = 50;
  reRankProducts();
});
window.addEventListener("load", () => sortSlider.value = 50);
searchBtn.addEventListener("click", () => triggerSearch());
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    triggerSearch();
  }
});

// 🆕 CONDITION FILTER LOGIC
// 🆕 CONDITION FILTER LOGIC
console.log("Condition buttons found:", document.querySelectorAll(".condition-btn").length);

window.addEventListener("DOMContentLoaded", () => {
  const conditionBtns = document.querySelectorAll(".condition-btn");
  let selectedCondition = "All";

  // --- Condition buttons logic (existing) ---
  conditionBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      currentCondition = btn.dataset.condition.toLowerCase();
      conditionBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      applyFiltersAndSort();
    });
  });
  const urlParams = new URLSearchParams(window.location.search);
  const searchQuery = urlParams.get("query") || "";
  if (searchQuery) {
    document.getElementById("search").value = searchQuery;
    triggerSearch(searchQuery); // ← THIS will fetch and render products
  }
  // Auto-run search if ?query=... is present in URL
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("query");
  if (q) {
    const searchInput = document.getElementById("search");
    searchInput.value = q;
    triggerSearch(q); // run search immediately
  }
});

  
  // 🪙 Step 4: Currency switcher logic
  const currencySwitcher = document.getElementById("currencySwitcher");
  if (currencySwitcher) {

    // 1️⃣ Set initial value from storage
    currentCurrency = localStorage.getItem("currency") || currentCurrency;
    currencySwitcher.value = currentCurrency;
    updatePrices(); // update immediately when page loads

    // 2️⃣ Listen for changes
    currencySwitcher.addEventListener("change", function() {
        currentCurrency = this.value;
        localStorage.setItem("currency", currentCurrency); // save choice
        updatePrices(); // immediately update all rendered prices
    });
    window.addEventListener("DOMContentLoaded", () => {
      updatePrices(); // update immediately when page loads
    
      // 2️⃣ Listen for changes
      currencySwitcher.addEventListener("change", function() {
        currentCurrency = this.value;
        localStorage.setItem("currency", currentCurrency); // save choice
        updatePrices(); // immediately update all rendered prices
      });
    
      // Auto-run search if ?query=... is present in URL
      const params = new URLSearchParams(window.location.search);
      const q = params.get("query");
      if (q) {
        const searchInput = document.getElementById("search");
        searchInput.value = q;
        triggerSearch(q); // 🔥 run search immediately
      }
    
      // --- Logo click navigation ---
      const logo = document.getElementById("logo");
      if (logo) {
        logo.addEventListener("click", () => {
          window.location.href = "main.html"; // replace with your main page URL
        });
      }
    
      const history = JSON.parse(localStorage.getItem("searchHistory") || "[]");
      const lastFive = history.slice(-5).map(h => h.query);
      while (lastFive.length < 5) {
        lastFive.push("");
      }
      console.log("🧠 Last 5 searches:", lastFive.join(" | "));
    });
    
  }

  // --- Logo click navigation ---
  const logo = document.getElementById("logo");
  if (logo) {
    logo.addEventListener("click", () => {
      window.location.href = "main.html"; // replace with your main page URL
    });
   
  }
  const history = JSON.parse(localStorage.getItem("searchHistory") || "[]");
  const lastFive = history.slice(-5).map(h => h.query);

  // Fill with empty strings if fewer than 5
  while (lastFive.length < 5) {
    lastFive.push("");
  }

  console.log("🧠 Last 5 searches:", lastFive.join(" | "));
});



const conditionButtons = document.querySelectorAll(".condition-btn");

