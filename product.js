console.log("🟢 [PRODUCT PAGE] JS loaded");
function getProductImageUrl(path) {
  if (!path) return "placeholder.png";

  const { data } = supabase
    .storage
    .from("product-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

// ---------------- CHECK LOGGED-IN USER ----------------
let currentUser = null;

(async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;

    currentUser = user;
    console.log("Logged in user:", user);
  } catch (err) {
    console.error("❌ Supabase getUser() failed:", err);
  }
})();



window.addEventListener("DOMContentLoaded", () => {
  // ---------------- PRODUCT DATA ----------------
  const productData = JSON.parse(localStorage.getItem("selectedProduct") || "{}");
  const rawProductData = JSON.parse(
    localStorage.getItem("selectedProduct") || "{}"
  );
  
  // 🔴 THIS IS THE PURE, UNTOUCHED PRODUCT
  console.log("🔴 RAW MAIN PRODUCT (as stored):", rawProductData);
  console.log(
    "🔴 RAW MAIN PRODUCT JSON:",
    JSON.stringify(rawProductData, null, 2)
  );
  
  // Fix eBay image order: swap low-quality first image with high-quality second image
if (productData.source && productData.source.toLowerCase().includes("ebay")) {
  if (Array.isArray(productData.images) && productData.images.length >= 2) {
    console.log("🔄 Swapping first two eBay images for better quality");

    const temp = productData.images[0];
    productData.images[0] = productData.images[1];
    productData.images[1] = temp;

    // Also update main img
    productData.img = productData.images[0];
  }
}

  // ---------------- APPLY PRICE CHANGE ----------------


  console.log("📦 MAIN PRODUCT DATA:", {
    title: productData.title ?? null,
    price: productData.price ?? null,
    condition: productData.condition ?? null,
    rating: productData.rating ?? null,
    mainImageURL: productData.images?.[0] || productData.img || null,
    additionalImages: Array.isArray(productData.images) ? productData.images : [],
    description: productData.description ?? null,
  });
  console.log("🧠 Loaded product:", productData);
  async function incrementProductViews(productId) {
    if (!productId) return;
  
    try {
      // First, fetch current views
      const { data: existing, error: fetchError } = await supabase
        .from("pro_products")
        .select("views")
        .eq("id", productId)
        .single();
  
      if (fetchError) throw fetchError;
  
      const newViews = (existing.views || 0) + 1;
  
      // Now update the views
      const { data, error } = await supabase
        .from("pro_products")
        .update({ views: newViews })
        .eq("id", productId);
  
      if (error) throw error;
  
      console.log(`✅ Views updated successfully for product ${productId}:`, newViews);
    } catch (err) {
      console.error(`❌ Failed to increment views for product ${productId}:`, err.message);
    }
  }
  
  
  // ✅ Debug image URLs
  if (productData.img) console.log("Main image URL:", productData.img);
  if (Array.isArray(productData.images)) {
    productData.images.forEach((url, i) => console.log(`Thumbnail #${i + 1}:`, url));
  }
  
  // ✅ Optional: test if main image actually loads
  if (productData.images?.[0] || productData.img) {
    const testImg = new Image();
    testImg.src = productData.images?.[0] || productData.img;
    testImg.onload = () => console.log("Main image loaded successfully!");
    testImg.onerror = () => console.error("❌ Main image failed to load:", testImg.src);
  }
  
  if (!productData || !productData.title) {
    console.warn("⚠️ No product data found in localStorage");
    const container = document.getElementById("productContainer");
    if (container) container.innerHTML = "<p>No product selected.</p>";
    return;
  }
  function formatPrice(price) {
    if (window.formatPrice) return window.formatPrice(price);
    return `$${Number(price).toFixed(2)}`;
  }
// ---------------- LAST 5 SEARCHES ----------------
function getSearchHistory() {
  return JSON.parse(localStorage.getItem("searchHistory") || "[]");
}
function interleaveAliExpressEbay(products) {
  const ali = products.filter(p => (p.source || "").toLowerCase().includes("aliexpress"));
  const ebay = products.filter(p => (p.source || "").toLowerCase().includes("ebay"));

  const result = [];
  let i = 0;

  // Keep looping until we run out of both
  while (i < ali.length || i < ebay.length) {
    // Take 2 from AliExpress
    if (i < ali.length) result.push(ali[i]);
    if (i + 1 < ali.length) result.push(ali[i + 1]);

    // Take 2 from eBay
    if (i < ebay.length) result.push(ebay[i]);
    if (i + 1 < ebay.length) result.push(ebay[i + 1]);

    i += 2;
  }

  return result;
}

function logLastFiveSearches() {
  const history = getSearchHistory();
  const lastFive = history.slice(-5).map(h => h.query);
  while (lastFive.length < 5) lastFive.push("");
  console.log("🧠 Last 5 searches:", lastFive.join(" | "));
}
// ---------------- RECOMMENDED KEYWORD FROM LAST 5 SEARCHES ----------------
function getRecommendedKeyword(productTitle) {
  const history = JSON.parse(localStorage.getItem("searchHistory") || "[]");
  const lastFive = history.slice(-5).map(h => h.query).filter(Boolean);

  // Case 1: we have searches → use frequency logic
  if (lastFive.length) {
    const wordCounts = {};
    lastFive.forEach(q => {
      q.toLowerCase().split(/\s+/).forEach(w => {
        if (!w) return;
        wordCounts[w] = (wordCounts[w] || 0) + 1;
      });
    });

    const maxFreq = Math.max(...Object.values(wordCounts));
    const candidates = Object.entries(wordCounts)
      .filter(([word, count]) => count === maxFreq)
      .map(([word]) => word);

    if (candidates.length === 1) return candidates[0];

    const maxLen = Math.max(...candidates.map(w => w.length));
    const longest = candidates.filter(w => w.length === maxLen);
    return longest[0];
  }

  // Case 2: no searches → fallback to first 5 words of title
  if (productTitle) {
    const words = productTitle
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 5);
    return words.join(" ");
  }

  return null;
}


// ✅ Log them immediately
logLastFiveSearches();

  function getStarsEmoji(rating) {
    if (rating == null || isNaN(rating) || Number(rating) <= 0) return "";
    const intPart = Math.floor(rating);
    const decimal = rating - intPart;
    
    let stars = intPart;
    if (decimal >= 0.75) stars += 1; // round up if decimal >= 0.75
    
    stars = Math.max(0, Math.min(5, stars)); // clamp between 0-5
    return "⭐".repeat(stars);
  }
  function computeTitleSimilarity(originalTitle, candidateTitle) {
    if (!originalTitle || !candidateTitle) return 0;
  
    const normalize = str => str
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter(Boolean);
  
    const originalWords = normalize(originalTitle);
    const candidateWords = normalize(candidateTitle);
  
    if (!originalWords.length || !candidateWords.length) return 0;
  
    let matchCount = 0;
    candidateWords.forEach(word => {
      if (originalWords.includes(word)) {
        matchCount++;
      }
    });
  
    return (matchCount / originalWords.length) * 100;
  }
  
  // 🧠 Log loaded product
  console.log("🧠 Loaded product:", productData);
// ---------------- SIMILAR ITEMS ----------------
// -----
// 
// 
// ----------- SIMILAR ITEMS ----------------
// ---------------- SIMILAR ITEMS ----------------
const similarSection = document.getElementById("similarItemsSection");
if (similarSection && productData.title) {
  let url = `${API_BASE_URL}/main?keyword=${encodeURIComponent(productData.title)}`;
  console.log(`[SIMILAR] Fetching similar items for: "${productData.title}" from`, url);

  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (!Array.isArray(data.product) || !data.product.length) {
        similarSection.innerHTML = `<p>No similar items found.</p>`;
        return;
      }

      const normalized = window.normalizeBackendProducts ? window.normalizeBackendProducts(data.product) : data.product;

     // Sort by similarity score
const sorted = normalized.sort((a, b) => {
  const simA = computeTitleSimilarity(productData.title, a.title || a.name || "");
  const simB = computeTitleSimilarity(productData.title, b.title || b.name || "");
  return simB - simA; // higher similarity first
});

// Render top 15 (or fewer if not enough)
const scrollContainer = similarSection.querySelector(".similar-scroll");
renderProducts(sorted.slice(0, 20), scrollContainer);

// Debug log
console.log("[SIMILAR] Sorted by similarity:", sorted.map(p => ({
  title: p.title || p.name || "Unnamed",
  score: computeTitleSimilarity(productData.title, p.title || p.name || "")
})));

    })
    .catch(err => {
      console.error("Similar items fetch error:", err);
      similarSection.innerHTML = "<p>Failed to load similar items.</p>";
    });
}


const renderProducts = (products, container) => {
  const renderStart = performance.now();
  container.innerHTML = "";

  products = products.filter(p => p && p.title && p.img && !isNaN(p.price) && p.price > 0);
  // Fix eBay image order for all rendered products


  if (!products.length) {
    container.innerHTML = "<p>No products found.</p>";
    return;
  }

  // Keep Similar Items behavior intact
  if (container.classList.contains("scrollable-category")) {
    products = zigZagSort(products);
  }
  // Recommended section: do NOT sort or slice — preserve interleaved order
  else if (container.classList.contains("recommended-scroll")) {
    // do nothing — keep incoming order
  }
  // Other containers: keep your default behavior
  else {
    products = [...products].sort((a, b) => b.price - a.price).slice(0, 50);
  }

  products.forEach((p, i) => {
    const div = document.createElement("div");
    // Use productone for recommended section to match your CSS
    div.className = container.classList.contains("recommended-scroll") ? "productone" : "product";

    div.style.cssText = `
      display:flex;
      flex-direction:column;
      justify-content:space-between;
      flex:0 0 auto;
    
      margin-right:12px;
      padding:10px;
      box-sizing:border-box;
      border:1px solid #ddd;
      border-radius:8px;
      background:white;
    `;

    div.dataset.title = p.title;
    div.dataset.description = p.description || "";
    div.dataset.images = JSON.stringify(p.product_images || p.images || [p.img]);

    div.innerHTML = `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.45em; color:#777;">
          <p>#${i + 1}</p>
          <p>${p.source || "Unknown"}</p>
        </div>

        <div class="product-image-box" style="aspect-ratio: 3 / 3.5; border-radius:8px; margin:8px 0; overflow:hidden; display:flex; justify-content:center; align-items:center; background:white;">
          <img src="${p.img}" alt="${p.title}" style="width:100%; height:100%; object-fit:contain; border-radius:8px;">
        </div>

        <p style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
          ${truncateWords(p.title, 10)}
        </p>

        <p class="product-price" data-base-price="${p.price}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
          ${formatPrice(p.price)}
        </p>
        ${p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0
          ? `<p style="font-size:0.85em; color:#555;">
               ${Number(p.rating).toFixed(1)} ${getStarsEmoji(Number(p.rating))}
             </p>`
          : ""}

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
      🔗  View on site
    </a>

    <a href="#" class="find-cheaper-btn" 
      style="background-color:#9ED7FF; color:black; text-decoration:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; white-space:nowrap;">
      🔍 Find Cheaper
    </a>
  </div>

  <button class="like-btn" style="background:none; border:none; font-size:1.3em; cursor:pointer;">🧡</button>
</div>

      </div>
    `;

    div.innerHTML = `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.45em; color:#777;">
          <p>#${i + 1}</p>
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


        <p style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
          ${truncateWords(p.title, 10)}
        </p>

        <p class="product-price" data-base-price="${p.price}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
          ${formatPrice(p.price)}
        </p>
        ${p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0
          ? `<p style="font-size:0.85em; color:#555;">
               ${Number(p.rating).toFixed(1)} ${getStarsEmoji(Number(p.rating))}
             </p>`
          : ""}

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

    <a href="#" class="find-cheaper-btn" 
      style="background-color:#9ED7FF; color:black; text-decoration:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; white-space:nowrap;">
      🔍 Find Cheaper
    </a>
  </div>

  <button class="like-btn" style="background:none; border:none; font-size:1.3em; cursor:pointer;">🧡</button>
</div>

      </div>
    `;
    // FIND CHEAPER BUTTON
const findCheaperBtn = div.querySelector(".find-cheaper-btn");

findCheaperBtn.addEventListener("click", (e) => {
  e.stopPropagation();

  const productData = {
    title: p.title,
    description: p.description || "0",
    price: p.price,
    img: p.img,
    detailUrl: p.detailUrl || "#",
    source: p.source || "Unknown",
    rating: p.rating || null,
    condition: p.condition || "Unknown",
    images: p.product_images || p.images || [p.img]
  };

  localStorage.setItem("selectedProduct", JSON.stringify(productData));
  window.location.href = "alternative.html";
});

    // IMAGE LOGIC (new unified version)
const imgBox = div.querySelector(".product-image-box");
const imagesArray = p.product_images || p.images || [p.img];

// eBay → use second image
let thumbnailImg =
  p.source && p.source.toLowerCase().includes("ebay") && imagesArray.length > 1
    ? imagesArray[1]
    : imagesArray[0];

const img = document.createElement("img");
img.src = thumbnailImg;
img.alt = p.title || "Product image";
img.style.width = "100%";
img.style.height = "100%";
img.style.display = "block";
img.style.objectFit = "contain";

// Wait for load → decide contain vs cover
img.onload = () => {
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const boxAspect = imgBox.clientWidth / imgBox.clientHeight;

  const cropTolerance = 0.2;

  if (
    boxAspect / imgAspect < 1 - cropTolerance ||
    imgAspect / boxAspect < 1 - cropTolerance
  ) {
    img.style.objectFit = "contain";
  } else {
    img.style.objectFit = "cover";
  }
};

// fallback
attachImageFallback(img, thumbnailImg);

imgBox.appendChild(img);

    const favBtn = div.querySelector("button");
    favBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
    
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        alert("Please log in to add favorites");
        return;
      }
    
      // Use the actual product object 'p' here
      const productToSave = {
        user_id: user.id,
        title: p.title || "Unknown",
        description: p.description || "",
        price: p.price || 0,
        source: p.source || "Unknown",
        rating: p.rating || null,
        condition: p.condition || "Unknown",
        detailedURL: p.detailUrl || p.detailedURL || "#",
        img: p.img || (p.images?.[0] || ""),
        imaged: p.images || p.product_images || [p.img]
      };
    
      try {
        const { data, error } = await supabase
          .from("liked_products")
          .insert([productToSave]);
    
        if (error) throw error;
        favBtn.textContent = "💖";
        console.log("🧡 Added to favorites:", data);
      } catch (err) {
        console.error("❌ Failed to add favorite:", err);
      }
    });
    
    

// Inside products.forEach in renderProducts


    // Card click handler (unchanged)
    div.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const productData = {
        title: p.title,
        description: p.description || "",
        price: p.price,
        source: p.source || "Unknown",
        rating: p.rating || null,
        condition: p.condition || "Unknown",
        detailUrl: p.detailUrl || "#",
        img: p.img,
        images: p.product_images || p.images || [p.img]
      };
      localStorage.setItem("selectedProduct", JSON.stringify(productData));
      console.log("🟦 RAW OBJECT SENT TO LOCAL STORAGE:", productData);
console.log("🟦 RAW JSON STRING:", JSON.stringify(productData, null, 2));

      window.location.href = "product.html";
    });

    if (container.classList.contains("scrollable-category")) {
      div.style.flex = "0 0 auto";
      div.style.width = "300px";
      div.style.maxWidth = "none";
      div.style.marginRight = "12px";
    }

    container.appendChild(div);
    console.log(`Rendered product #${i + 1} in ${(performance.now() - renderStart).toFixed(2)}ms`);
  });
};

// ---------------- RECOMMENDED PRODUCTS ----------------
const recommendedSection = document.getElementById("recommendedSection");
const keyword = getRecommendedKeyword(productData.title);

if (recommendedSection && keyword) {
  const url = `${API_BASE_URL}/search?keyword=${encodeURIComponent(keyword)}`;
  console.log(`[RECOMMENDED] Fetching products for keyword: "${keyword}" from`, url);

  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (!Array.isArray(data.product) || !data.product.length) {
        recommendedSection.querySelector(".recommended-scroll").innerHTML = `<p>No recommended products found.</p>`;
        return;
      }

      const normalized = window.normalizeBackendProducts ? window.normalizeBackendProducts(data.product) : data.product;
      const interleaved = interleaveAliExpressEbay(normalized);

      const scrollContainer = recommendedSection.querySelector(".recommended-scroll");
      renderProducts(interleaved, scrollContainer);
    })
    .catch(err => {
      console.error("Recommended products fetch error:", err);
      recommendedSection.querySelector(".recommended-scroll").innerHTML = "<p>Failed to load recommended products.</p>";
    });
}



  // ---------------- GENERATE RECOMMENDATIONS ----------------
  const suggestionList = document.getElementById("suggestionList");
  if (suggestionList) {
    const title = productData.title;

    // Normalize: lowercase, strip punctuation, split into words
    const words = title
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/);

    // Stopword list
    const stopwords = new Set([
      "a","an","and","are","as","at","be","but","by","for","from","has","have","in","is","it",
      "its","of","on","or","that","the","to","was","were","will","with","this","these","those",
      "your","our","their","my","mine","yours","ours","theirs","about","after","before","above",
      "below","under","over","into","out","up","down","all","any","each","few","more","most",
      "other","some","such","no","nor","not","only","own","same","so","than","too","very"
    ]);

    // Filter words
    const filtered = words.filter(w => {
      if (!w) return false;
      if (stopwords.has(w)) return false;       // remove stopwords
      if (/\d/.test(w)) return false;           // remove words with numbers
      if (w.endsWith("ing")) return false;      // remove -ing words
      return true;
    });

    // Count frequencies
    const freqMap = {};
    filtered.forEach(word => {
      freqMap[word] = (freqMap[word] || 0) + 1;
    });

    // Sort by frequency
    const sorted = Object.entries(freqMap)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    // Log top 10 words
    const top10 = sorted.slice(0, 10);
    console.log("🧠 Top 10 filtered words in title:", top10);

    // Take top 4 words for recommendations
    let recommendations = sorted.slice(0, 4).map(([word]) => word);

    // Fallback to defaults if none
    if (recommendations.length === 0) {
      recommendations = ["Shoes", "Phone", "Laptop", "Watch"];
    }

    // Render recommendations
    suggestionList.innerHTML = "";
    recommendations.forEach(item => {
      const div = document.createElement("div");
      div.className = "suggestion-item";
      div.textContent = item;
      div.dataset.query = item;

      div.addEventListener("click", () => {
        console.log("🧠 Recommendation clicked:", item);
        window.location.href = `index.html?query=${encodeURIComponent(item)}`;
      });

      suggestionList.appendChild(div);
    });

    console.log("🧠 Recommendations generated:", recommendations);
  }

  // ---------------- Populate product.html elements ----------------
  const titleEl = document.getElementById("productTitle");
  const mainImg = document.getElementById("mainImage");
  const priceEl = document.getElementById("productPrice");
  const galleryEl = document.getElementById("thumbnailGallery");
  const conditionEl = document.getElementById("productCondition");
  const ratingEl = document.getElementById("productRating");
  const affiliateEl = document.getElementById("productAffiliate");
  const descEl = document.getElementById("productDescription");

if (descEl) {
    if (productData.description) {
        descEl.textContent = productData.description;
    } else {
        descEl.textContent = "";
    }
}

  // ✅ Show affiliate link
  if (affiliateEl) {
    // Create a container for the buttons
    const buttonsContainer = document.createElement("div");
    buttonsContainer.style.cssText = `
      display: flex;
      justify-content: flex-end; /* align buttons to the right */
      gap: 10px;
      margin-top: 10px;
      align-items: center;
      width: 100%;
    `;
  
    // View on Site button (orange)
    const viewBtn = document.createElement("a");
    viewBtn.href = productData.detailUrl || "#";
    viewBtn.target = "_blank";
    viewBtn.textContent = "🔗 View on site";
    viewBtn.className = "affiliate-btn"; // keep your existing affiliate styles
  
    // Heart button (orange, slightly bigger, borderless)
    const heartBtn = document.createElement("button");
    heartBtn.textContent = "🧡";
    heartBtn.style.cssText = `
      background: none;
      border: none;
      font-size: 2.5em;
      cursor: pointer;
      color: orange;
      padding: 0;
      line-height: 1;
    `;
  
    // Find Cheaper button (same size as View on Site)
    const cheaperBtn = document.createElement("button");
    cheaperBtn.textContent = "🔎 Find Cheaper";
    cheaperBtn.className = "affiliate-btn"; // reuse styles for same size
    cheaperBtn.style.backgroundColor = "#5bc0f8"; // light blue
    cheaperBtn.style.color = "white";
    cheaperBtn.style.border = "2px solid #5bc0f8"; // same as background color

    // Append buttons to container
    buttonsContainer.appendChild(heartBtn);   // 💖 Heart first
    buttonsContainer.appendChild(viewBtn);    // 🔗 View next
    buttonsContainer.appendChild(cheaperBtn); // 🔎 Find Cheaper last
    
  // Heart button functionality
// Heart button functionality (copy exactly your working logic)
heartBtn.addEventListener("click", async (e) => {
  e.stopPropagation();

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    alert("Please log in to add favorites");
    return;
  }

  // Use the main product object
  const productToSave = {
    user_id: user.id,
    title: productData.title || "Unknown",
    description: productData.description || "No description available",
    price: productData.price || 0,
    source: productData.source || "Unknown",
    rating: productData.rating || null,
    condition: productData.condition || "Unknown",
    detailedURL: productData.detailUrl || "#",
    img: productData.img || (productData.images?.[0] || ""),
    imaged: productData.images || [productData.img]
  };

  try {
    const { data, error } = await supabase
      .from("liked_products")
      .insert([productToSave]);

    if (error) throw error;

    heartBtn.textContent = "💖"; // show filled heart
    console.log("🧡 Added to favorites:", data);
  } catch (err) {
    console.error("❌ Failed to add favorite:", err);
  }
});

// Inside your affiliateEl block, after creating cheaperBtn:
cheaperBtn.addEventListener("click", (e) => {
  e.stopPropagation();

  // Use main product data
  const productToSend = {
    title: productData.title,
    description: productData.description || "No description available",
    price: Number(productData.price),
    img: productData.img,
    detailUrl: productData.detailUrl || "#",
    source: productData.source || "Unknown",
    rating: Number(productData.rating) || null,
    condition: productData.condition || "Unknown",
    images: productData.images || [productData.img]
  };

  // Save to localStorage
  localStorage.setItem("selectedProduct", JSON.stringify(productToSend));

  // Redirect to alternative page
  window.location.href = "alternative.html";
});

    // Insert container after affiliateEl
    affiliateEl.parentNode.insertBefore(buttonsContainer, affiliateEl.nextSibling);
  }
  
// ---------------- MAIN PRODUCT BUTTONS ----------------
// ---------------- MAIN PRODUCT BUTTONS ----------------

  // ✅ Populate basic info
  if (titleEl) titleEl.textContent = productData.title;
  if (priceEl) priceEl.textContent = `$${productData.price}`;
  
  if (conditionEl) conditionEl.textContent = `Condition: ${productData.condition || "Unknown"}`;

  // ✅ Populate rating with custom rounding
  if (ratingEl) {
    if (productData.rating != null) {
      const ratingValue = Number(productData.rating).toFixed(1);
      const num = Number(ratingValue);
      const decimal = num - Math.floor(num);
      const roundedStars = decimal >= 0.8 ? Math.ceil(num) : Math.floor(num);
      const stars = "⭐".repeat(roundedStars);
      ratingEl.textContent = `${ratingValue} ${stars}`;
    } else {
      ratingEl.textContent = "";
    }
  }

  // ✅ Set main image
  const baseImageUrl = "http://localhost:8000/images/";

if (mainImg) {

  const mainImageUrl = productData.img || "placeholder.png"; // always use img
  mainImg.src = mainImageUrl;
  mainImg.alt = productData.title || "Product image";

  mainImg.onerror = () => {
    console.warn(`❌ Main image not found at: ${mainImageUrl}`);
  
    // Fallback to Supabase
    const fallbackFromSupabase = getProductImageUrl(mainImageUrl);
    mainImg.src = fallbackFromSupabase;
    mainImg.alt = "Image from Supabase";
  
    // Stop the next error from looping infinitely
    mainImg.onerror = () => {
      console.warn(`❌ Supabase fallback failed for: ${mainImageUrl}`);
      mainImg.src = "placeholder.png"; // or any valid local fallback
      mainImg.alt = "Image not available";
  
      // Disable onerror completely now
      mainImg.onerror = null;
    };
  };
  

  // ✅ Style
  mainImg.style.width = "400px";
  mainImg.style.height = "400px";
  mainImg.style.objectFit = "contain";
  mainImg.style.border = "1px solid #ddd";
  mainImg.style.borderRadius = "8px";

  // ---------------- Zoom logic ----------------
  const mainImageContainer = document.querySelector(".main-image-container");
  if (mainImageContainer) {
    mainImageContainer.style.cursor = "zoom-in";

    mainImageContainer.addEventListener("mousemove", (e) => {
      const rect = mainImageContainer.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      mainImg.style.transformOrigin = `${x}% ${y}%`;
      mainImg.style.transform = "scale(2)";
    });

    mainImageContainer.addEventListener("mouseleave", () => {
      mainImg.style.transformOrigin = "center center";
      mainImg.style.transform = "scale(1)";
      mainImageContainer.style.cursor = "default";
    });
  }
}



// ✅ Render clickable thumbnails
if (galleryEl && (productData.img || Array.isArray(productData.images))) {
  galleryEl.innerHTML = "";

  // ✅ Combine main image + additional images
  const allImages = [];
  if (productData.img) allImages.push(productData.img);
  if (Array.isArray(productData.images)) {
    productData.images.forEach(img => {
      if (img && img !== productData.img) allImages.push(img); // avoid duplicates
    });
  }

  allImages.forEach(url => {
    const thumb = document.createElement("img");
    thumb.src = url;
    thumb.alt = productData.title || "Thumbnail";
    thumb.className = "thumbnail";

    // Fallback for missing thumbnails
    thumb.onerror = () => {
      console.warn(`❌ Thumbnail not found at: ${url}`);
      const fallbackFromSupabase = getProductImageUrl(url);
      thumb.src = fallbackFromSupabase;
      thumb.alt = "Image from Supabase";
      thumb.onerror = () => {
        thumb.src = "placeholder.png";
        thumb.alt = "Image not available";
      };
    };

    // Hover or click → show image in main view
    const swapImage = (imgUrl) => {
      mainImg.style.transform = "scale(1)";
      mainImg.style.transformOrigin = "center center";

      const setSrcWithFallback = (imgEl, src) => {
        imgEl.src = src;
        imgEl.onerror = () => {
          const fallback = getProductImageUrl(src);
          imgEl.src = fallback || "placeholder.png";
          imgEl.onerror = null;
        };
      };

      setSrcWithFallback(mainImg, imgUrl);
    };

    thumb.addEventListener("mouseenter", () => swapImage(url));
    thumb.addEventListener("click", () => swapImage(url));

    galleryEl.appendChild(thumb);
  });
}


  // ---------------- Optional: AI description ----------------


  // ---------------- SEARCH + SUGGESTIONS ----------------
  const searchInput = document.getElementById("search");
  const searchBtn = document.getElementById("searchBtn");
  const suggestionsDiv = document.getElementById("suggestions");

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      const q = searchInput.value.trim();
      if (!q) return;
      window.location.href = `index.html?query=${encodeURIComponent(q)}`;
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        console.log("ENTER pressed");
  
        const q = searchInput.value.trim();
        if (!q) return;
        window.location.href = `index.html?query=${encodeURIComponent(q)}`;
      }
    });
  }
  
  if (suggestionsDiv) {
    suggestionsDiv.addEventListener("click", (e) => {
      if (e.target.classList.contains("suggestion-item")) {
        const query = e.target.dataset.query || e.target.textContent;
        console.log("🧠 Suggestion clicked:", query);
        if (searchInput) searchInput.value = query;
        window.location.href = `index.html?query=${encodeURIComponent(query)}`;
      }
    });
  }
  // ---------------- LOG PRICE + CURRENCY ----------------
(() => {
  const productData = JSON.parse(localStorage.getItem("selectedProduct") || "{}");
  if (productData && productData.id) {
    incrementProductViews(productData.id);
  }
  
  const currentCurrency = localStorage.getItem("currency") || "USD";

  const price = productData.price != null ? productData.price : "N/A";

  console.log("💰 Original product price:", price);
  console.log("💱 Current currency:", currentCurrency);
  // Get the product from localStorage


// Set a new price
// Get current product from localStorage


// Read the current price


})();
  // Load product data from localStorage


  // Log current price
  console.log("Current price:", productData.price);

 
});
