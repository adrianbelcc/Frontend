console.log("🟢 [LIKED PAGE] JS loaded");

window.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("search");
  const searchBtn = document.getElementById("searchBtn");
  const suggestionsDiv = document.getElementById("suggestions");

  // --- Search button click ---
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
  
  // --- Suggestions click ---
  if (suggestionsDiv) {
    suggestionsDiv.addEventListener("click", (e) => {
      if (e.target.classList.contains("suggestion-item")) {
        const query = e.target.dataset.query || e.target.textContent;
        if (searchInput) searchInput.value = query;
        window.location.href = `index.html?query=${encodeURIComponent(query)}`;
      }
    });
  }
});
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

// ------------------------------
// ✅ LOAD FAVORITES FROM DATABASE
// ------------------------------
import { supabase } from "./supabaseclient.js";

function truncateWords(str, num) {
  if (!str) return "";
  const words = str.split(" ");
  return words.length > num ? words.slice(0, num).join(" ") + "..." : str;
}

function formatPrice(price) {
  return price != null ? `$${Number(price).toFixed(2)}` : "N/A";
}

function getStarsEmoji(rating) {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5 ? "⭐" : "";
  return "⭐".repeat(fullStars) + halfStar;
}

async function loadFavorites() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    document.getElementById("favoritesList").innerHTML = `
      <div class="favorites-placeholder">
        <p>Please log in to see your favorites.</p>
        <a href="account.html" class="login-button">Log In</a>
      </div>
    `;
    return;
  }
  
  

  const userId = userData.user.id;
  console.log("🔍 Fetching all liked products for user:", userId);

  const { data, error } = await supabase
  .from("liked_products")
  .select("*")
  .eq("user_id", userId)
  .order("created_at", { ascending: false });  // 👈 newest first


  if (error) {
    console.error("❌ Error fetching liked products:", error);
    document.getElementById("favoritesList").innerHTML =
      "<p>Error loading favorites.</p>";
    return;
  }

  if (!data || data.length === 0) {
    const favoritesList = document.getElementById("favoritesList");
    favoritesList.style.display = "flex";
    favoritesList.style.justifyContent = "center";
    favoritesList.style.alignItems = "center";
    favoritesList.style.height = "80vh"; // take most of the viewport height
  
    favoritesList.innerHTML = `
     <div style="
  display:flex;
  justify-content:center;
  align-items:center;
  height:100vh;
  font-size:2em;
  color:#555;
  text-align:center;
">
  No liked products, go search 😉
</div>

    `;
    return;
  }
  
  
  

  console.log("✅ Fetched liked products:", data);

  const list = document.getElementById("favoritesList");
list.innerHTML = "";

// 🔹 Deduplicate first
// 🔹 Deduplicate by title, keeping newest (thanks to descending order)
const seenTitles = new Set();
const uniqueData = [];

for (const item of data) {
  const titleKey = (item.title || "").trim().toLowerCase(); // normalize title
  if (!titleKey) continue;
  if (!seenTitles.has(titleKey)) {
    seenTitles.add(titleKey);
    uniqueData.push(item); // first occurrence is newest due to order desc
  }
}


// 🔹 Now render only unique items
uniqueData.forEach((p, i) => {
  const div = document.createElement("div");
  div.className = "productone"; // match CSS
  div.style.cssText = `
      display:flex;
      flex-direction:column;
      justify-content:space-between;
      flex:0 0 auto;
      width:300px; /* slightly larger */
      margin:12px;
      padding:12px;
      box-sizing:border-box;
      border:1px solid #ddd;
      border-radius:10px;
      background:white;
      cursor:pointer;
    `;
  
    // Save all relevant product info for product.html
    div.dataset.product = JSON.stringify({
      title: p.title,
      description: p.description || "No description available",
      images: p.imaged || [p.img],
      price: p.price,
      rating: p.rating,
      source: p.source || "Unknown",
      detailedURL: p.detailedURL, // ✅ keep affiliate link
      id: p.id
    });
  
    // Card content
    div.innerHTML = `
  <div style="flex:1; display:flex; flex-direction:column;">

    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.5em; color:#777;">
      <p>#${i + 1}</p>
      <p>${p.source || "Unknown"}</p>
    </div>

    <div style="width:100%; aspect-ratio: 3 / 3.5; border-radius:12px; margin:4px 0; overflow:hidden; display:flex; justify-content:center; align-items:center; background:white;">
     <img 
  src="${(() => {
    const images = p.imaged || p.images || [p.img];
    if (p.source && p.source.toLowerCase() === "ebay" && images.length > 1) {
      return images[1];
    }
    return images[0];
  })()}"
  data-original-path="${p.img}"
  alt="${p.title}" 
  style="width:100%; height:100%; object-fit:cover; border-radius:12px;"
  onerror="
    this.onerror=null;
    this.src = getSupabasePublicImage(this.dataset.originalPath) || 'placeholder.png';
  "
>

    </div>

    <p style="font-size:1em; font-weight:500; margin:6px 0; min-height:3.2em; overflow:hidden;">
      ${truncateWords(p.title, 12)}
    </p>

    <p class="product-price" data-base-price="${p.price}" style="font-size:1.3em; font-weight:600; margin:4px 0;">
      ${formatPrice(p.price)}
    </p>

    <div style="min-height:20px; font-size:0.9em; color:#555;">
      ${p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0
        ? `${Number(p.rating).toFixed(1)} ${getStarsEmoji(Number(p.rating))}`
        : ""}
    </div>

  <div style="margin-top:auto; padding-top:10px;">

  <!-- Row 1: existing buttons -->
  <div style="
    display:flex;
    justify-content:space-between;
    align-items:center;
    margin-bottom:8px;
  ">
    <a href="${p.detailedURL}" target="_blank"
       style="background-color:orange; color:white; text-decoration:none; padding:8px 16px; border-radius:6px; font-size:0.85em; font-weight:500;">
      🔗 View on site
    </a>

    <button class="remove-btn" data-id="${p.id}"
      style="background-color:#ff4d4f; color:white; border:none; padding:8px 16px; border-radius:6px; font-size:0.85em; cursor:pointer;">
      ❌ Remove
    </button>
  </div>

  <!-- Row 2: Find Cheaper (FULL WIDTH) -->
  <a href="#"
     class="find-cheaper-btn"
     style="
       display:block;
       width:100%;
       text-align:center;
       background-color:#9ED7FF;
       color:black;
       text-decoration:none;
       padding:10px 0;
       border-radius:8px;
       font-size:0.9em;
       font-weight:600;
     ">
    🔍 Find Cheaper
  </a>

</div>

`;
const img = div.querySelector("img");
const imgBox = img.parentElement;

img.addEventListener("load", () => {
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
});

const findCheaperBtn = div.querySelector(".find-cheaper-btn");

findCheaperBtn.addEventListener("click", (e) => {
  e.stopPropagation();

  const productData = {
    title: p.title,
    description: p.description || "No description available",
    price: Number(p.price),
    img: p.img,
    detailUrl: p.detailedURL || p.detailUrl,
    source: p.source || "Unknown",
    rating: Number(p.rating) || null,
    condition: p.condition || "Unknown",
    images: p.imaged || p.images || [p.img]
  };

  localStorage.setItem("selectedProduct", JSON.stringify(productData));
  window.location.href = "alternative.html";
});

    // ------------------------------
    // Card click → open product.html
    // ------------------------------
    div.addEventListener("click", (e) => {
        if (e.target.closest("a") || e.target.closest("button")) return; // skip buttons/links
      
        const productData = {
          title: p.title || "Unknown",
          description: p.description || "No description available",
          price: p.price || 0,
          source: p.source || "Unknown",
          rating: p.rating || null,
          condition: p.condition || "Unknown",
          detailUrl: p.detailedURL || p.detailUrl || "#", // normalize here
          img: p.img || "",
          images: p.imaged || p.product_images || p.images || [p.img]
        };
      
        localStorage.setItem("selectedProduct", JSON.stringify(productData));
        window.location.href = "product.html";
      });
      
  // ------------------------------
// Remove button → delete product + duplicates
// ------------------------------
const removeBtn = div.querySelector(".remove-btn");
removeBtn.addEventListener("click", async (e) => {
  e.stopPropagation();

  // Normalize title the same way as in dedup
  const titleKey = (p.title || "").trim().toLowerCase();
  if (!titleKey) return;

  try {
    const { error } = await supabase
      .from("liked_products")
      .delete()
      .eq("user_id", userId)
      .ilike("title", p.title); // match same title text

    // If you want stricter normalization server-side, do:
    // .eq("title", p.title)

    if (error) {
      console.error("❌ Error deleting product:", error);
      alert("Failed to delete product.");
      return;
    }

    await loadFavorites(); // refresh UI
    console.log(`🗑️ Deleted all products with title: ${p.title}`);
  } catch (err) {
    console.error("❌ Unexpected error deleting product:", err);
  }
});


    list.appendChild(div);
  });
}  

// Run on page load
loadFavorites();
