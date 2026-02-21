console.log("🟢 [MAIN] main.js loaded");

window.addEventListener("DOMContentLoaded", async () => {
  // ---------------- HELPERS ----------------
  function truncateWords(str, numWords) {
    if (!str) return "";
    const words = str.split(/\s+/);
    return words.length > numWords ? words.slice(0, numWords).join(" ") + "…" : str;
  }
// Custom zig-zag sort: most, least, 2nd most, 2nd least...
// ✅ Event delegation for suggestions
const suggestionsDiv = document.getElementById("suggestions");

if (suggestionsDiv) {
  suggestionsDiv.addEventListener("click", (e) => {
    if (e.target.classList.contains("suggestion-item")) {
      const query = e.target.dataset.query || e.target.textContent;

      // 🧠 Log the clicked suggestion
      console.log("🧠 Suggestion clicked:", query);

      // Put into search bar
      const searchInput = document.getElementById("search");
      if (searchInput) searchInput.value = query;

      // Simulate clicking the Search button
      const searchBtn = document.getElementById("searchBtn");
      if (searchBtn) searchBtn.click();
    }
    
  });
}

// ---------------- PRODUCT SUGGESTIONS ----------------
// ---------------- PRODUCT SUGGESTIONS ----------------


function showSuggestions(list) {
  const suggestionsDiv = document.getElementById("suggestions");
  suggestionsDiv.innerHTML = ""; // clear old ones

  list.forEach(obj => {
    const text = typeof obj === "string" ? obj : obj.query;
    const item = document.createElement("div");
    item.className = "suggestion-item";
    item.textContent = text;
    item.dataset.query = text;

    // ✅ Attach click handler here
    item.onclick = () => {
      const query = item.dataset.query || item.textContent;
      const searchInput = document.getElementById("search");
      searchInput.value = query;

      // 🧠 Log the clicked suggestion
      console.log("🧠 Suggestion clicked:", query);

      // Simulate clicking the Search button
      const searchBtn = document.getElementById("searchBtn");
      if (searchBtn) {
        searchBtn.click();
      }
    };

    suggestionsDiv.appendChild(item);
  });
}



function zigZagSort(products) {
  const sorted = [...products].sort((a, b) => a.price - b.price);
  const result = [];
  let left = 0;
  let right = sorted.length - 1;

  while (left <= right) {
    if (right >= left) {
      result.push(sorted[right]); // most expensive
      right--;
    }
    if (left <= right) {
      result.push(sorted[left]);  // least expensive
      left++;
    }
  }
  return result;
}

  function formatPrice(price) {
    if (window.formatPrice) return window.formatPrice(price);
    return `$${Number(price).toFixed(2)}`;
  }

  function getStarsEmoji(rating) {
    if (rating == null || isNaN(rating) || Number(rating) <= 0) return "";
    const intPart = Math.floor(rating);
    const decimal = rating - intPart;
    
    let stars = intPart;
    if (decimal >= 0.75) stars += 1; // round up if decimal >= 0.75
    
    stars = Math.max(0, Math.min(5, stars)); // clamp between 0-5
    return "⭐".repeat(stars);
  }

  // ---------------- TOP SECTION FEATURED PRODUCTS ----------------
  const topSection = document.getElementById("topSection");
  const topCandidates = []; // one most-expensive product per category
  let currentCategoryIndex = 0;

  function createTopProductCard(product, categoryKey) {
    const div = document.createElement("div");
    div.className = "top-product-card";
    div.style.cssText = `
      display:flex;
      flex-direction:row;
      align-items:center;
      width:95%;
      max-width:1200px;
      margin:30px auto;
      padding:25px;
      border:2px solid #ddd;
      border-radius:12px;
      background:white;
      box-shadow:0 6px 14px rgba(0,0,0,0.12);
      cursor:pointer;
      transition:transform 0.8s ease, box-shadow 0.8s ease;
    `;
  
    // Determine image source
    const imagesArray = product.product_images || product.images || [product.img];
    const imgSrc = (product.source && product.source.toLowerCase() === "ebay" && imagesArray.length > 1)
                   ? imagesArray[1]  // second image for eBay
                   : imagesArray[0]; // first image for others
  
    div.innerHTML = `
      <!-- Left side: big image -->
      <div style="flex:1; min-width:350px; max-width:450px; height:280px; display:flex; justify-content:center; align-items:center; overflow:hidden; border-radius:12px; background:#fafafa;">
        <img src="${imgSrc}" alt="${product.title}" style="width:100%; height:100%; object-fit:contain;">
      </div>
  
      <!-- Right side: info -->
      <div style="flex:2; padding:0 25px; display:flex; flex-direction:column; justify-content:center;">
        <h2 style="font-size:1.6em; font-weight:600; margin:0 0 14px; color:#333;">
          ${product.title}
        </h2>
        <p style="font-size:1.3em; font-weight:700; color:#e67e22; margin:8px 0;">
          ${formatPrice(product.price)}
        </p>
        ${product.rating != null && !isNaN(Number(product.rating)) && Number(product.rating) > 0
          ? `<p style="font-size:1.1em; color:#555; margin:8px 0;">
               Rating: ${Number(product.rating).toFixed(1)} ${getStarsEmoji(Number(product.rating))}
             </p>`
          : ""}
        <a href="${product.detailUrl}" target="_blank" style="
          margin-top:14px;
          padding:12px 20px;
          background:#e67e22;
          color:white;
          text-decoration:none;
          border-radius:6px;
          font-size:1em;
          font-weight:600;
          text-align:center;
          max-width:180px;
        ">
          🔗 View Product
        </a>
      </div>
    `;
  
    return div;
  }
  

  function addTopCandidate(categoryKey, products) {
    const sorted = products
      .filter(p => p && p.price > 0)
      .sort((a, b) => b.price - a.price);

    if (!sorted.length) return;

    const product = sorted[0]; // most expensive in this category
    topCandidates.push({ categoryKey, product });

    // If this is the first category loaded, render immediately
    if (topCandidates.length === 1) {
      showTopCategory(0);
    }
  }
  function renderDots() {
    const dotsContainer = document.getElementById("topDots");
    dotsContainer.innerHTML = "";
  
    topCandidates.forEach((_, i) => {
      const dot = document.createElement("span");
      dot.className = "top-dot";
      dot.style.cssText = `
        width:12px;
        height:12px;
        margin:0 6px;
        border-radius:50%;
        background:#ccc;
        display:inline-block;
        cursor:pointer;
        transition:background 0.3s ease;
      `;
      dot.addEventListener("click", () => {
        currentCategoryIndex = i;
        showTopCategory(i);
      });
      dotsContainer.appendChild(dot);
    });
  
    updateDots();
  }
  
  function updateDots() {
    const dots = document.querySelectorAll("#topDots .top-dot");
    dots.forEach((dot, i) => {
      dot.style.background = i === currentCategoryIndex ? "#e67e22" : "#ccc";
    });
  }
  
  let autoCycleInterval = null;

function showTopCategory(index) {
  if (!topCandidates[index]) return;

  const { categoryKey, product } = topCandidates[index];

  // If card already exists, animate its inner content
  let card = topSection.querySelector(".top-product-card");

  if (card) {
    const content = card.querySelector(".top-card-content");

    // fade out old content
    content.style.transition = "opacity 0.6s ease";
    content.style.opacity = "0";

    setTimeout(() => {
      // replace content after fade-out
      content.innerHTML = `
        <div style="flex:1; min-width:350px; max-width:450px; height:280px; display:flex; justify-content:center; align-items:center; overflow:hidden; border-radius:12px; background:#fafafa;">
          <img src="${product.img}" alt="${product.title}" style="width:100%; height:100%; object-fit:contain;">
        </div>
        <div style="flex:2; padding:0 25px; display:flex; flex-direction:column; justify-content:center;">
          <h2 style="font-size:1.6em; font-weight:600; margin:0 0 14px; color:#333;">
            ${product.title}
          </h2>
        <p class="product-price" data-base-price="${product.price}" 
   style="font-size:1.3em; font-weight:700; color:#e67e22; margin:8px 0;">
  ${formatPrice(product.price)}
</p>

          ${product.rating != null && !isNaN(Number(product.rating)) && Number(product.rating) > 0
            ? `<p style="font-size:1.1em; color:#555; margin:8px 0;">
                 Rating: ${Number(product.rating).toFixed(1)} ${getStarsEmoji(Number(product.rating))}
               </p>`
            : ""}
          <a href="${product.detailUrl}" target="_blank" style="
            margin-top:14px;
            padding:12px 20px;
            background:#e67e22;
            color:white;
            text-decoration:none;
            border-radius:6px;
            font-size:1em;
            font-weight:600;
            text-align:center;
            max-width:180px;
          ">
            🔗 View Product
          </a>
        </div>
      `;

      // fade in new content
      content.style.opacity = "1";
    }, 600);
  } else {
    // First time: create the card box with hover + content wrapper
    card = document.createElement("div");
    card.className = "top-product-card";
    card.style.cssText = `
      display:flex;
      flex-direction:row;
      align-items:center;
      width:95%;
      max-width:1200px;
      margin:30px auto;
      padding:25px;
      border:2px solid #ddd;
      border-radius:12px;
      background:white;
      box-shadow:0 6px 14px rgba(0,0,0,0.12);
      cursor:pointer;
      transition:transform 0.8s ease, box-shadow 0.8s ease;
    `;

    // restore hover animation
    card.onmouseenter = () => {
      card.style.transform = "scale(1.02)";
      card.style.boxShadow = "0 10px 20px rgba(0,0,0,0.15)";
    };
    card.onmouseleave = () => {
      card.style.transform = "scale(1)";
      card.style.boxShadow = "0 6px 14px rgba(0,0,0,0.12)";
    };

    const content = document.createElement("div");
    content.className = "top-card-content";
    content.style.cssText = "display:flex; flex:1; opacity:0; transition:opacity 0.6s ease;";

    // initial content
    content.innerHTML = `
      <div style="flex:1; min-width:350px; max-width:450px; height:280px; display:flex; justify-content:center; align-items:center; overflow:hidden; border-radius:12px; background:#fafafa;">
        <img src="${product.img}" alt="${product.title}" style="width:100%; height:100%; object-fit:contain;">
      </div>
      <div style="flex:2; padding:0 25px; display:flex; flex-direction:column; justify-content:center;">
        <h2 style="font-size:1.6em; font-weight:600; margin:0 0 14px; color:#333;">
          ${product.title}
        </h2>
        <p  style="font-size:1.3em; font-weight:700; color:#e67e22; margin:8px 0;">
          ${formatPrice(product.price)}
        </p>
        ${product.rating != null && !isNaN(Number(product.rating)) && Number(product.rating) > 0
          ? `<p style="font-size:1.1em; color:#555; margin:8px 0;">
               Rating: ${Number(product.rating).toFixed(1)} ${getStarsEmoji(Number(product.rating))}
             </p>`
          : ""}
        <a href="${product.detailUrl}" target="_blank" style="
          margin-top:14px;
          padding:12px 20px;
          background:#e67e22;
          color:white;
          text-decoration:none;
          border-radius:6px;
          font-size:1em;
          font-weight:600;
          text-align:center;
          max-width:180px;
        ">
          🔗 View Product
        </a>
      </div>
    `;

    card.appendChild(content);
topSection.innerHTML = "";
topSection.appendChild(card);

// ← ADD THIS
card.dataset.title = product.title || "Unknown";
card.dataset.description = product.description || "No description available";
card.dataset.price = product.price || 0;
card.dataset.source = product.source || "Unknown";
card.dataset.rating = product.rating != null ? product.rating : null;
card.dataset.condition = product.condition || "Unknown";
card.dataset.detailUrl = product.detailUrl || "#";
card.dataset.img = product.img || "";
card.dataset.images = JSON.stringify(product.product_images || product.images || [product.img]);

    // fade in
    requestAnimationFrame(() => {
      content.style.opacity = "1";
    });

    // click cycles categories
   // Outer card click → product.html
   card.addEventListener("click", (e) => {
    if (e.target.closest("a")) return;

    let productData;
    try {
      productData = {
        title: card.dataset.title || "Unknown",
        description: card.dataset.description || "No description available",
        price: Number(card.dataset.price) || 0,
        source: card.dataset.source || "Unknown",
        rating: card.dataset.rating ? Number(card.dataset.rating) : null,
        condition: card.dataset.condition || "Unknown",
        detailUrl: card.dataset.detailUrl || "#",
        img: card.dataset.img || "",
        images: []
      };
      // safely parse images (guard against invalid JSON)
      if (card.dataset.images) {
        try {
          productData.images = JSON.parse(card.dataset.images);
          if (!Array.isArray(productData.images)) productData.images = [productData.img || ""];
        } catch (err) {
          // fallback if parsing fails
          productData.images = [card.dataset.img || ""];
          console.warn("Failed to parse card.dataset.images, using fallback:", err);
        }
      } else {
        productData.images = [card.dataset.img || ""];
      }
    } catch (err) {
      console.error("Failed to build productData from dataset:", err);
      productData = {
        title: "Unknown",
        description: "No description available",
        price: 0,
        source: "Unknown",
        rating: null,
        condition: "Unknown",
        detailUrl: "#",
        img: "",
        images: [""]
      };
    }

    try {
      localStorage.setItem("selectedProduct", JSON.stringify(productData));
      window.location.href = "product.html";
    } catch (err) {
      console.error("Failed to store product or navigate:", err, productData);
      alert("An error occurred while opening the product. See console for details.");
    }
  });

  
  


    // start auto-cycle every 5s
    if (!autoCycleInterval) {
      autoCycleInterval = setInterval(() => {
        currentCategoryIndex = (currentCategoryIndex + 1) % topCandidates.length;
        showTopCategory(currentCategoryIndex);
      }, 6500);
      
    }
  }
}

  

  // ---------------- SEARCH HISTORY HELPERS ----------------
  function getSearchHistory() {
    return JSON.parse(localStorage.getItem("searchHistory") || "[]");
  }

  function logLastFiveSearches() {
    const history = getSearchHistory();
    const lastFive = history.slice(-5).map(h => h.query);
    while (lastFive.length < 5) lastFive.push("");
    console.log("🧠 Last 5 searches:", lastFive.join(" | "));
  }

  // ---------------- LAST PRODUCTS (AT STARTUP) ----------------
  const lastProducts = JSON.parse(localStorage.getItem("lastProducts") || "[]");
  if (lastProducts.length) {
    const recentContainer = document.getElementById("recentProducts");
    if (recentContainer) {
      renderProducts(lastProducts, recentContainer);
      console.log(`[MAIN] Rendered ${lastProducts.length} last searched products at startup`);
    }
  } else {
    console.log("[MAIN] No last products found in localStorage");
  }

  // ✅ Log last 5 searches immediately
  logLastFiveSearches();

  // ---------------- RECOMMENDATION KEYWORDS (FOR BEAUTY/HEALTH) ----------------
  // Build dynamic keywords from last 5 searches:
  // - main: most frequent word (numbers excluded)
  // - expanded: first 2–3 words from combined last searches (numbers allowed)
  // - fallback: main="hot", expanded="trending"
  function getRecommendationKeywords() {
    const history = getSearchHistory();
    const lastFive = history.slice(-5).map(h => h.query).filter(Boolean);

    if (!lastFive.length) {
      return { main: "hot", expanded: "trending" };
    }

    const wordCounts = {};
    lastFive.forEach(q => {
      q.split(/\s+/).forEach(w => {
        const clean = w.toLowerCase().trim();
        if (!clean) return;
        if (/^\d+$/.test(clean)) return; // exclude pure numbers for main
        wordCounts[clean] = (wordCounts[clean] || 0) + 1;
      });
    });

    const main = Object.entries(wordCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "hot";

    const expandedWords = lastFive
      .join(" ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3) // allow numbers here
      .join(" ") || "trending";

    return { main, expanded: expandedWords };
  }

  const { main: beautyMain, expanded: beautyExpanded } = getRecommendationKeywords();
  console.log(`[MAIN] Beauty/Health dynamic keywords → main: "${beautyMain}", expanded: "${beautyExpanded}"`);

  // ---------------- RENDER FUNCTION ----------------
  const renderProducts = (products, container) => {
    const renderStart = performance.now();
    container.innerHTML = "";
  
    // Filter invalid products
    products = products.filter(p => p && p.title && p.img && !isNaN(p.price) && p.price > 0);
  
    if (!products.length) {
      container.innerHTML = "<p>No products found.</p>";
      return;
    }
  
    // 👉 Sorting logic
    if (container.classList.contains("scrollable-category")) {
      products = zigZagSort(products);
    } else {
      products = [...products].sort((a, b) => b.price - a.price).slice(0, 8);
    }
  
    products.forEach((p, i) => {
      const div = document.createElement("div");
      div.className = "product";
      div.style.cssText = `
        display:flex;
        flex-direction:column;
        justify-content:space-between;
        flex:0 0 auto;
        width:300px;
        margin-right:12px;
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
<div style="display:flex; flex-direction:column; justify-content:space-between; height:100%; width:100%; max-width:340px; padding:0px; box-sizing:border-box;">
  <div>
    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85em; color:#777;">
      <p>#${i + 1}</p>
      <p>${p.source || "Unknown"}</p>
    </div>

   <div class="product-image-box"
     style="
       width:100%;
       aspect-ratio: 3 / 3.5;  /* X:Y ratio matches your other page */
       border-radius:8px;
       margin:8px 0;
       overflow:hidden;
       display:flex;
       justify-content:center;
       align-items:center;
       background:#f5f5f5; /* slightly darker than white for default */
     ">
</div>

    <h3 style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
      ${truncateWords(p.title, 10)}
    </h3>

    <p class="product-price" data-base-price="${p.price}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
      ${formatPrice(p.price)}
    </p>

    ${p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0
      ? `<p style="font-size:0.85em; color:#555;">
           ${Number(p.rating).toFixed(1)} ${getStarsEmoji(Number(p.rating))}
         </p>`
      : `<div style="height:1.4em;"></div>`}
  </div>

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
// Prefer second image for thumbnail if exists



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

const imagesArray = p.product_images || p.images || [p.img];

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

// Apply Supabase fallback using the thumbnail
attachImageFallback(img, thumbnailImg);

imgBox.appendChild(img);


      // Heart / favorite button
// Select the heart button inside this product card
// Select all product cards after rendering
// Heart / favorite button handler
// Inside renderProducts(), after creating 'div' and setting innerHTML:

// Select the heart button for THIS product card only
const heartBtn = div.querySelector(".like-btn");

heartBtn.addEventListener("click", async (e) => {
  e.stopPropagation(); // prevent outer card click

  const productEl = heartBtn.closest(".product");
  const title = productEl.dataset.title || "Unknown";

  console.log(`🧡 Heart clicked for product: ${title}`);

  try {
    // --- Safely read product data ---
    const p = {
      title: productEl.dataset.title,
      description: productEl.dataset.description || "No description available",
      price: Number(productEl.dataset.price),
      img: productEl.dataset.img,
      detailUrl: productEl.dataset.detailUrl,
      source: productEl.dataset.source || "Unknown",
      rating: Number(productEl.dataset.rating) || null,
      condition: productEl.dataset.condition || "Unknown",
      images: productEl.dataset.images 
        ? JSON.parse(productEl.dataset.images) 
        : (productEl.dataset.img ? [productEl.dataset.img] : [])
    };
    
    // --- Check required fields ---
    const requiredFields = ["title", "price", "img", "detailUrl"];
    const missingDetails = requiredFields.filter(f => !p[f] || (f === "price" && isNaN(p[f])));

    if (missingDetails.length) {
      console.error(`❌ Cannot add to favorites. Missing/invalid fields: ${missingDetails.join(", ")}`, p);
      alert(`Cannot add to favorites. Missing/invalid fields: ${missingDetails.join(", ")}`);
      return;
    }

    // --- Ensure user is logged in ---
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert("You must be logged in to add favorites.");
      return;
    }

    // --- Insert into Supabase ---
    const { data, error } = await supabase.from("liked_products").insert([{
      user_id: user.id,
      title: p.title,
      price: p.price,
      img: p.img,
      detailedURL: p.detailUrl,
      description: p.description,
      source: p.source,
      rating: p.rating,
      condition: p.condition,
      imaged: p.images   // ✅ directly use the array
    }]);
    

    if (error) {
      console.error("❌ Supabase insert error:", error);
      alert(`Failed to add favorite: ${error.message}`);
      return;
    }

    console.log("✅ Added to favorites:", data);
    heartBtn.textContent = "💖";

  } catch (err) {
    console.error("❌ Unexpected error in heart button:");
    console.dir(err);
    alert("An unexpected error occurred. See console for details.");
  }
});




// Attach click handler
     // Attach click handler to the whole card
div.addEventListener("click", (e) => {
  // If the click was on the "View on site" link, let it work normally
  if (e.target.closest("a")) {
    return; // do nothing, browser will follow the link
  }

  // Otherwise → go to product.html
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

      
    
      if (container.classList.contains("scrollable-category")) {
        div.style.flex = "0 0 auto";    // fixed-size item
        div.style.width = "300px";      // fixed width
        div.style.maxWidth = "none";
        div.style.marginRight = "12px"; // spacing
      }
      
      container.appendChild(div);
      console.log(`Rendered product #${i + 1} in ${(performance.now() - renderStart).toFixed(2)}ms`);
    });
  };

  // ---------------- CATEGORIES (BEAUTY/HEALTH MADE DYNAMIC) ----------------
  const queries = [
    { query: "smartphones", expanded: "headphones", container: document.getElementById("electronics") },
    
    { query: "home and decor", expanded: "living room furniture", container: document.getElementById("homeLiving") },
    { query: "toys", expanded: "board games", container: document.getElementById("toysHobbies") },
    
    // Travel accessories stays exactly as is
    { query: "travel accessories", expanded: "backpacks, luggage", container: document.getElementById("travelOutdoor") },
    // CHANGED: Beauty/Health now uses dynamic keywords from last five searches
    { query: beautyMain, expanded: beautyExpanded, container: document.getElementById("beautyHealth") },
  ];
  queries.forEach((q, i) => {
    if ((i % 2) === 0) { // 0,2,4 → electronics, toys, beautyHealth
      q.container.classList.add("scrollable-category");
  
      // Force single-line horizontal scroll, overriding inline HTML styles
      q.container.style.flexWrap = "nowrap";
      q.container.style.justifyContent = "flex-start";
      q.container.style.alignItems = "stretch";
      q.container.style.overflowX = "auto";
      q.container.style.overflowY = "hidden";
      q.container.style.display = "flex";
      q.container.style.flexDirection = "row";
      q.container.style.gap = "12px";
    }
  });
  
  
  // ---------------- FETCH LOOP ----------------
// ---------------- FETCH LOOP (PARALLEL) ----------------
async function fetchAllCategories() {
  const promises = queries.map(async (q) => {
    if (!q.container) {
      console.warn(`[MAIN] Container for "${q.query}" not found, skipping.`);
      return;
    }

    try {
      let url = `${API_BASE_URL}/main?keyword=${encodeURIComponent(q.query)}`;
      if (q.expanded) url += `&expanded=${encodeURIComponent(q.expanded)}`;
      console.log(`[MAIN] Fetching products for: "${q.query}" (expanded: "${q.expanded || "none"}") from`, url);

      const res = await fetch(url);
      const data = await res.json();

      if (!Array.isArray(data.product) || !data.product.length) {
        q.container.innerHTML = `<p>No products found for "${q.query}".</p>`;
        return;
      }

      const normalized = window.normalizeBackendProducts ? window.normalizeBackendProducts(data.product) : data.product;
      renderProducts(normalized, q.container);
      console.log(`[MAIN] Rendered ${normalized.length} products for "${q.query}"`);

      const titleEl = q.container.previousElementSibling;
      if (titleEl && titleEl.tagName === "H2") {
        titleEl.classList.add("visible");
      }

      addTopCandidate(q.query, normalized);
    } catch (err) {
      console.error(`[MAIN] Error fetching products for "${q.query}":`, err);
      q.container.innerHTML = `<p>Failed to load products for "${q.query}".</p>`;
    }
  });

  await Promise.all(promises);
}

// Call once after DOMContentLoaded
fetchAllCategories();

  // Quick category buttons trigger same search as typing + clicking Search
document.querySelectorAll(".quick-cat").forEach(btn => {
  btn.addEventListener("click", () => {
    const query = btn.dataset.query;
    const searchInput = document.getElementById("search");
    searchInput.value = query;
  
    const qObj = queries.find(q => q.query === query);
    if (qObj) {
      qObj.container.innerHTML = "<p>Loading...</p>";
    }
  
    document.getElementById("searchBtn").click();
  });
  
 
  
  
  
});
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



// Suggestions click handler
// Suggestions click handler
document.querySelectorAll(".suggestion-item").forEach(item => {
  item.onclick = () => {
    const query = item.dataset.query || item.textContent;
    const searchInput = document.getElementById("search");
    searchInput.value = query;

    // 🧠 Log the clicked suggestion
    console.log("🧠 Suggestion clicked:", query);

    // ✅ Simulate clicking the Search button
    const searchBtn = document.getElementById("searchBtn");
    if (searchBtn) {
      searchBtn.click();
    }

  };
  
});







});
