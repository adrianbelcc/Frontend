import { supabase } from "./supabaseclient.js";
// 🧠 TRACK EVERY IMAGE ACTION (NEW + REMOVED)
const imageActionLog = [];

// Global object to store currency rates
let currencyRates = {};
function getRemainingAdditionalImagesFromDOM() {
  return Array.from(
    document.querySelectorAll("#editAdditionalImagesBox button[data-path]")
  ).map(btn => btn.dataset.path);
}

// Fetch rates from Supabase
async function loadCurrencyRates() {
  try {
    const { data, error } = await supabase
      .from("currency_rates")
      .select("*");

    if (error) throw error;

    data.forEach(r => {
      currencyRates[r.code] = parseFloat(r.rate_to_usd);
    });

    console.log("✅ Currency rates loaded:", currencyRates);

    // Update prices on page if any products are already rendered
    if (window.updatePrices) window.updatePrices();

  } catch (err) {
    console.error("❌ Failed to load currency rates:", err);
  }
}

// Convert price helper
function convertPrice(price, from = "USD", to = "USD") {
  if (!currencyRates[from] || !currencyRates[to]) return price;
  return (price / currencyRates[from]) * currencyRates[to];
}

// Format price for display
function formatPrice(price) {
  if (price == null) return "—";
  const currentCurrency = localStorage.getItem("currency") || "USD";
  const converted = convertPrice(price, "USD", currentCurrency);

  switch (currentCurrency) {
    case "EUR": return `€ ${converted.toFixed(2)}`;
    case "GBP": return `£ ${converted.toFixed(2)}`;
    case "PLN": return `zł ${converted.toFixed(2)}`;
    default:    return `$ ${converted.toFixed(2)}`;
  }
}

// Example: call it on DOMContentLoaded
document.addEventListener("DOMContentLoaded", async () => {
  await loadCurrencyRates();

  // Now you can use formatPrice() anywhere
  console.log("Price example in EUR:", formatPrice(10));
});



document.addEventListener("DOMContentLoaded", async () => {
  console.log("createProducts.js: DOMContentLoaded");
 
  
  
  // --- 1) Get DOM elements ---
  const tabMyProducts = document.getElementById("tabMyProducts");
  const tabCreateProduct = document.getElementById("tabCreateProduct");
  const myProductsSection = document.getElementById("myProductsSection");
  const createProductsSection = document.getElementById("createProductsSection");
  const createForm = document.getElementById("create-product-form");
  const msgBox = document.getElementById("create-product-msg");
// ---- Helper: remove a file from <input type="file"> ----

  
  if (!tabMyProducts || !tabCreateProduct || !myProductsSection || !createProductsSection) {
    console.error("createProducts.js — required DOM elements missing.");
    return;
  }
  document.getElementById("closeEditModal").addEventListener("click", () => {
    if (confirm("Are you sure you want to cancel editing?")) {
      currentEditingProduct = null;
      document.getElementById("editModal").style.display = "none";
    }
  });
  
  // --- 2) Check session ---
  console.log("createProducts.js: checking session...");
  function truncateWords(str, num) {
    return str.split(" ").slice(0, num).join(" ") + (str.split(" ").length > num ? "..." : "");
  }

  function formatPrice(price) {
    if (price == null) return "—";
    const currentCurrency = localStorage.getItem("currency") || "USD";
    const rates = { USD: 1, EUR: 0.92, GBP: 0.80, PLN: 4.20 };
    const converted = price * (rates[currentCurrency] || 1);
    switch (currentCurrency) {
      case "EUR": return `€ ${converted.toFixed(2)}`;
      case "GBP": return `£ ${converted.toFixed(2)}`;
      case "PLN": return `zł ${converted.toFixed(2)}`;
      default:    return `$ ${converted.toFixed(2)}`;
    }
  }

  function getStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? "½" : "";
    return "★".repeat(fullStars) + halfStar;
  }

  let user;
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;

    user = sessionData?.session?.user;
    if (!user) {
      console.log("User not logged in → redirect");
      window.location.href = "main.html";
      return;
    }
  } catch (err) {
    console.error("Session error:", err);
    window.location.href = "main.html";
    return;
  }

  // --- 3) Check Pro account ---
  console.log("Checking pro account...");

  try {
    const { data: proData, error: proError } = await supabase
      .from("pro_accounts")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (proError) throw proError;
    if (!proData) {
      console.log("User is NOT pro → redirect");
      window.location.href = "main.html";
      return;
    }
  } catch (err) {
    console.error("Pro check error:", err);
    window.location.href = "main.html";
    return;
  }

  console.log("User is PRO → access granted");
  function clearCreateForm() {
    if (!createForm) return;
  
    createForm.reset(); // clears all input fields
  
    // Clear main image preview, but keep the "Add Main Image" text
    const mainBox = document.getElementById("createMainImageBox");
    if (mainBox) {
      mainBox.querySelectorAll("img").forEach(img => img.remove());
    }
  
    // Clear additional images preview, but keep the "Add Additional Images" text
    const addBox = document.getElementById("createAdditionalImagesBox");
    if (addBox) {
      addBox.querySelectorAll("div.preview").forEach(div => div.remove());
    }
  
    // Clear input file arrays
    mainInput.value = "";
    additionalFilesArray = [];
    addInput.value = "";
  }
  // 🔥 Images scheduled for deletion on SAVE
const imagesToDelete = [];

  // --- 4) Tabs system ---
  function activateTab(tab) {
    console.log("Activating tab:", tab);

    if (tab === "my") {
      myProductsSection.style.display = "block";
      createProductsSection.style.display = "none";

      tabMyProducts.style.background = "#b3d7ff";
      tabCreateProduct.style.background = "#cce5ff";

      // Load products when switching to "My Products"
      loadMyProducts();
    } else {
      myProductsSection.style.display = "none";
      createProductsSection.style.display = "block";

      tabMyProducts.style.background = "#e6f2ff";
      tabCreateProduct.style.background = "#b3d7ff";
     
    }
  }

  // --- Currency price updater ---
  function updatePrices() {
    const currentCurrency = localStorage.getItem("currency") || "USD";
    document.querySelectorAll(".product-price").forEach(el => {
        const basePrice = parseFloat(el.dataset.basePrice);
        if (isNaN(basePrice)) return;
      
        const converted = convertPrice(basePrice, "USD", currentCurrency);
      
        let symbol = "$";
        switch (currentCurrency) {
          case "EUR": symbol = "€"; break;
          case "GBP": symbol = "£"; break;
          case "PLN": symbol = "zł"; break;
        }
      
        el.textContent = `${symbol} ${converted.toFixed(2)}`;
      });
      
  }

  // Expose globally so your HTML currency script can call it
  window.updatePrices = updatePrices;

  tabMyProducts.addEventListener("click", (e) => {
    e.preventDefault();
    activateTab("my");
  });
  
  tabCreateProduct.addEventListener("click", (e) => {
    e.preventDefault();
    activateTab("create");
  });
  
  // ---- ADD THIS ----
  activateTab("my"); // ✅ show My Products by default
  
  const myProductsContainer = document.getElementById("my-products-container");

  // Removed: image deletion tracking and edit-modal image UI
  let currentEditingProduct = null; // add this at the top of your script
  let removedAdditionalImages = [];
  let oldMainImageToDelete = null;
  
  // Open edit modal (no image logic)
// --- Open Edit Modal ---
// --- Open Edit Modal ---
let isSavingProduct = false;
function openEditModal(product) {
    window.currentEditingProduct = product;
  
    const editForm = document.getElementById("editForm");
    editForm.id.value = product.id;
    editForm.title.value = product.title || "";
    editForm.description.value = product.description || "";
    const siteCurrency = localStorage.getItem("currency") || "USD";

    console.group("🟦 EDIT MODAL OPEN");
    console.log("DB price (USD):", product.price);
    console.log("DB original_price:", product.original_price);
    console.log("DB original_currency:", product.original_currency);
    console.log("Site currency:", siteCurrency);
    
    const displayCurrency = siteCurrency;
    const displayPrice = convertPrice(
      product.price,
      "USD",
      displayCurrency
    );
    
    console.log("Displayed currency:", displayCurrency);
    console.log("Displayed price:", displayPrice);
    
    editForm.price.dataset.currency = displayCurrency;
    
    const symbols = { USD: "$", EUR: "€", GBP: "£", PLN: "zł" };
    editForm.price.placeholder = symbols[displayCurrency] || "$";
    editForm.price.value = displayPrice.toFixed(2);
    
    console.groupEnd();
    

    editForm.detailed_url.value = product.detailed_url || "";
    editForm.tags.value = product.tags ? product.tags.join(", ") : "";
    removedAdditionalImages = [];
    oldMainImageToDelete = null;
  
    // --- Show main image ---
    const mainBox = document.getElementById("editMainImageBox");
    mainBox.innerHTML = "";
    if (product.img) {
      const imgUrl = supabase.storage.from("product-images").getPublicUrl(product.img).data.publicUrl;
      const imgEl = document.createElement("img");
      imgEl.src = imgUrl;
      imgEl.style.maxWidth = "100%";
      imgEl.style.borderRadius = "6px";
      imgEl.style.objectFit = "contain";
      mainBox.appendChild(imgEl);
    }
  
    // --- Show additional images ---
    const addBox = document.getElementById("editAdditionalImagesBox");
    addBox.innerHTML = "";
    const additionalImages = Array.isArray(product.imaged)
      ? product.imaged
      : (product.imaged ? JSON.parse(product.imaged) : []);
  
    additionalImages.forEach(path => {
      const container = document.createElement("div");
      container.style.position = "relative";
      container.style.width = "80px";
      container.style.height = "80px";
  
      const imgUrl = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      const imgEl = document.createElement("img");
      imgEl.src = imgUrl;
      imgEl.style.width = "100%";
      imgEl.style.height = "100%";
      imgEl.style.objectFit = "cover";
      imgEl.style.borderRadius = "6px";
  
      const removeBtn = document.createElement("button");
      removeBtn.type = "button"; // ✅ prevent form submit
      removeBtn.textContent = "❌";
      removeBtn.style.position = "absolute";
      removeBtn.style.top = "2px";
      removeBtn.style.right = "2px";
      removeBtn.style.background = "transparent";
      removeBtn.style.color = "white";
      removeBtn.style.border = "none";
      removeBtn.style.borderRadius = "50%";
      removeBtn.style.cursor = "pointer";
      removeBtn.dataset.path = path;
  
      removeBtn.addEventListener("click", () => {
        removedAdditionalImages.push(path);
        container.classList.add("removed");
        container.style.display = "none";
      
        // --- LOG THE REMOVAL ---
        imageActionLog.push({
          path, // real DB path
          status: "removed", // not yet saved
          timestamp: Date.now(),
          finalStatus: null
        });
      });
      
      container.appendChild(imgEl);
      container.appendChild(removeBtn);
      addBox.appendChild(container);
    });
  
    document.getElementById("editModal").style.display = "flex";
  
    // --- Prevent double submit ---
    if (!editForm.dataset.listenerAttached) {
     
  
editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (isSavingProduct) return;
// --- MARK FINAL STATUS OF EACH IMAGE ---
imageActionLog.forEach(img => {
  if (img.status === "removed") img.finalStatus = "deleted";
  else if (img.status === "added") img.finalStatus = "saved";
});

// --- OPTIONAL: log it in console ---
console.group("%c🧾 IMAGE ACTION LOG SNAPSHOT", "color:#1e88e5;font-weight:bold;font-size:16px");

console.table(
  imageActionLog.map((img, i) => ({
    "#": i + 1,
    "Name / Path": img.name || img.path,
    "Current Status": img.status,
    "Final Status": img.finalStatus || "—",
    "Timestamp": new Date(img.timestamp).toLocaleString()
  }))
);

console.groupEnd();

  console.group("🟥 EDIT MODAL SAVE");

  const rawInput = editForm.price.value;
  const inputPrice = parseFloat(rawInput);

  const saveCurrency =
    localStorage.getItem("currency") ||
    editForm.price.dataset.currency ||
    "USD";

  console.log("User typed price:", rawInput);
  console.log("Parsed price:", inputPrice);
  console.log("Currency at save time:", saveCurrency);

  if (isNaN(inputPrice) || inputPrice < 0.01) {
    console.warn("Invalid price input");
    console.groupEnd();
    alert("⚠️ Price must be at least 0.01");
    return;
  }

  const usdPrice = convertPrice(
    inputPrice,
    saveCurrency,
    "USD"
  );

  console.log("Converted to USD:", usdPrice);

  const updatedProduct = {
    title: editForm.title.value,
    description: editForm.description.value,

    original_price: inputPrice,
    original_currency: saveCurrency,
    price: usdPrice,

    detailed_url: editForm.detailed_url.value,
    tags: editForm.tags.value
      .split(",")
      .map(t => t.trim())
      .filter(Boolean),
  };

  console.log("FINAL DATA SENT TO DB:", updatedProduct);

  try {
    isSavingProduct = true;

    const { error } = await supabase
      .from("pro_products")
      .update(updatedProduct)
      .eq("id", editForm.id.value);

    if (error) throw error;
    imageActionLog.length = 0;

    console.log("✅ Save successful");
    document.getElementById("editModal").style.display = "none";

  } catch (err) {
    console.error("❌ Save failed:", err);
    alert("Failed to save changes.");
  } finally {
    isSavingProduct = false;
    console.groupEnd();
  }
});

      
  
      editForm.dataset.listenerAttached = "true";
    }
  }
  
  // --- Preview main image immediately ---
  document.querySelector("input[name='mainImage']").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Track old main image for deletion later
    oldMainImageToDelete = currentEditingProduct?.img || null;

    const reader = new FileReader();
    reader.onload = () => {
      const mainBox = document.getElementById("editMainImageBox");
      mainBox.innerHTML = "";
      const imgEl = document.createElement("img");
      imgEl.src = reader.result;
      imgEl.style.maxWidth = "100%";
      imgEl.style.borderRadius = "6px";
      imgEl.style.objectFit = "contain";
      mainBox.appendChild(imgEl);
    };
    reader.readAsDataURL(file);
});

  
  // --- Preview newly selected additional images ---
// --- Preview newly selected additional images (with X + max 6) ---
document.querySelector("input[name='additionalImages']").addEventListener("change", (e) => {
    const additionalBox = document.getElementById("editAdditionalImagesBox");
    const existingCount = additionalBox.querySelectorAll("div:not(.removed)").length;
    const newFiles = Array.from(e.target.files);
  
    // --- Max limit = existing images + new ones cannot exceed 6 ---
    if (existingCount + newFiles.length > 6) {
      alert("You can have a maximum of 6 additional images.");
      e.target.value = "";
      return;
    }
  
    newFiles.forEach((file, index) => {
      const wrapper = document.createElement("div");
      wrapper.style.position = "relative";
      wrapper.style.width = "80px";
      wrapper.style.height = "80px";
  
      const imgEl = document.createElement("img");
      imgEl.style.width = "100%";
      imgEl.style.height = "100%";
      imgEl.style.objectFit = "cover";
      imgEl.style.borderRadius = "6px";
  
      const reader = new FileReader();
      reader.onload = () => imgEl.src = reader.result;
      reader.readAsDataURL(file);
  
      // --- REMOVE BUTTON for new images ---
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.textContent = "❌";
      removeBtn.style.position = "absolute";
      removeBtn.style.top = "2px";
      removeBtn.style.right = "2px";
      removeBtn.style.background = "rgba(255,0,0,0.7)";
      removeBtn.style.color = "white";
      removeBtn.style.border = "none";
      removeBtn.style.borderRadius = "50%";
      removeBtn.style.cursor = "pointer";
  
      const tempId = crypto.randomUUID(); // unique temp id
      imageActionLog.push({
        tempId,
        name: file.name,
        status: "added",
        timestamp: Date.now(),
        finalStatus: null, // will be set on save
      });
    
      // attach remove button
      removeBtn.addEventListener("click", () => {
        wrapper.remove();
    
        // Mark this file as deleted in the log
        const logEntry = imageActionLog.find(i => i.tempId === tempId);
        if (logEntry) logEntry.status = "removed";
    
        // Rebuild FileList correctly: only include files that are not removed
        const dt = new DataTransfer();
        Array.from(e.target.files).forEach(file => {
            const fileLog = imageActionLog.find(i => i.name === file.name && i.status !== "removed");
            if (fileLog) dt.items.add(file);
        });
    
        e.target.files = dt.files;
    });
    
  
      wrapper.appendChild(imgEl);
      wrapper.appendChild(removeBtn);
      additionalBox.appendChild(wrapper);
    });
  });
  
  
  // --- Submit handler ---
  document.getElementById("editForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    // ✅ SNAPSHOT images that are STILL visible at SAVE time
const remainingImages = getRemainingAdditionalImagesFromDOM();

    const form = e.target;
    const product = window.currentEditingProduct;
    if (!product) {
      alert("Error: no product loaded for editing!");
      return;
    }
    const successModal = document.getElementById("successModal");
    const successOkBtn = document.getElementById("successOkBtn");
    
    function showSuccessModal(message = "✅ Product created successfully!") {
      const successMessage = document.getElementById("successMessage");
      successMessage.textContent = message;
      successModal.style.display = "flex";
    }
    
    successOkBtn.addEventListener("click", () => {
        successModal.style.display = "none";
      
        // Switch to "My Products" tab
        const tabMyProducts = document.getElementById("tabMyProducts");
        if (tabMyProducts) tabMyProducts.click();
      });
      
    
    const currentCurrency = form.price.dataset.currency || "USD";
    // Use live rates loaded from Supabase
const rates = currencyRates;

    
    const enteredValue = parseFloat(form.price.value) || 0;
    
    // Convert back to USD for DB
    const usdPrice = currentCurrency === "USD"
      ? enteredValue
      : enteredValue / (rates[currentCurrency] || 1);
    
    const updated = {
      title: form.title.value.trim(),
      description: form.description.value.trim(),
      price: usdPrice, // ✅ always stored in USD
      detailed_url: form.detailed_url.value.trim(),
      tags: form.tags.value.split(",").map(t => t.trim()).filter(Boolean)
    };
    // --- validate description length (max 200 chars) ---
if ((updated.description || "").length > 200) {
    alert("Description must be 200 characters or less.");
    // bring focus back to textarea
    const descEl = form.description || document.getElementById("editForm").description;
    if (descEl) {
      descEl.focus();
    }
    return;
  }
  
    
    
    try {
      // --- Replace main image if new ---
    // --- Replace main image if new ---
if (form.mainImage.files[0]) {
    // Mark old main image for deletion
    oldMainImageToDelete = product.img;
  
    const file = form.mainImage.files[0];
    const ext = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const { data, error } = await supabase.storage.from("product-images").upload(fileName, file);
    if (error) throw error;
  
    updated.img = data.path; // new path
  }
  
  
      // --- Upload new additional images ---
  // --- LIMIT: Max 6 new images ---
if (form.additionalImages.files.length > 6) {
    alert("You can upload a maximum of 6 new additional images.");
    return;
  }
  
  // --- Upload new additional images ---
  const newAdditional = [];
  for (const file of form.additionalImages.files) {
    const ext = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const { data, error } = await supabase.storage.from("product-images").upload(fileName, file);
    if (error) throw error;
    newAdditional.push(data.path);
  }
  
  
      const removed = [...removedAdditionalImages];


  
  
      // --- Merge remaining + new additional images ---
 // --- Merge remaining + new additional images ---
// --- Step 1: Normalize existing images ---
// --- Normalize existing images safely ---
// ✅ Read images that are STILL VISIBLE in the UI
// ✅ Step 1: Get images still visible in UI
let currentAdditional = Array.from(
  document.querySelectorAll("#editAdditionalImagesBox button[data-path]")
).map(btn => btn.dataset.path);

// ✅ Step 2: Remove images marked for deletion
currentAdditional = currentAdditional.filter(
  path => !removedAdditionalImages.includes(path)
);

// ✅ Step 3: Merge with newly uploaded images
const finalImages = [...currentAdditional, ...newAdditional];

// ✅ Step 4: Assign to DB update
updated.imaged = finalImages;

console.group(
  "%c🧠 PRODUCT IMAGE SAVE SNAPSHOT",
  "color:#00e5ff;font-weight:bold;font-size:15px"
);

console.log(
  "%c🟢 Remaining images (VISIBLE at save time):",
  "color:#4caf50;font-weight:bold"
);
remainingImages.forEach((img, i) => {
  console.log(`%c${i + 1}. ${img}`, "color:#81c784");
});

console.log(
  "%c🟠 Images marked for deletion:",
  "color:#ff7043;font-weight:bold"
);
removedAdditionalImages.forEach((img, i) => {
  console.log(`%c${i + 1}. ${img}`, "color:#ffab91");
});

console.log(
  "%c🔵 New images uploaded:",
  "color:#42a5f5;font-weight:bold"
);
newAdditional.forEach((img, i) => {
  console.log(`%c${i + 1}. ${img}`, "color:#90caf9");
});



console.log(
  "%c✅ FINAL images array sent to database:",
  "color:#00c853;font-weight:bold;font-size:13px"
);
finalImages.forEach((img, i) => {
  console.log(`%c${i + 1}. ${img}`, "color:#69f0ae");
});

console.groupEnd();





// --- Remove images marked for deletion ---
currentAdditional = currentAdditional.filter(
  path => !removedAdditionalImages.includes(path)
);

// --- Add newly uploaded images ---
updated.imaged = finalImages;


// --- FIX: remove duplicates ---
updated.imaged = [...new Set(updated.imaged)];

// --- Remove empty values ---
updated.imaged = updated.imaged.filter(Boolean);

// --- Ensure array is always valid ---
if (!updated.imaged.length) updated.imaged = [];


      // --- Update DB ---
    // --- Update DB ---
const { error } = await supabase
.from("pro_products")
.update({
    title: updated.title,
    description: updated.description,
    price: updated.price,
    detailed_url: updated.detailed_url,
    tags: updated.tags,
    img: updated.img,         // if main image changed
    imaged: updated.imaged    // always explicitly update
})
.eq("id", form.id.value)
.eq("user_id", product.user_id);

if (error) throw error;

      if (error) throw error;
  // --- Delete old main image if replaced ---
if (oldMainImageToDelete) {
    console.log("Deleting old main image:", oldMainImageToDelete);
    await supabase.storage.from("product-images").remove([oldMainImageToDelete]);
    oldMainImageToDelete = null;
  }
  
  // --- Delete removed additional images ---
  if (removedAdditionalImages.length > 0) {
    console.log("Deleting removed additional images:", removedAdditionalImages);
    await supabase.storage.from("product-images").remove(removedAdditionalImages);
    removedAdditionalImages = [];
  }
  
      
      form.mainImage.value = "";
form.additionalImages.value = "";

      document.getElementById("editModal").style.display = "none";
      loadMyProducts();
    } catch (err) {
      console.error("Error updating product:", err);
      alert("Error updating product: " + err.message);
    }
  });
  
  
  // Submit edit form
  const editForm = document.getElementById("editForm");
  // Note: implement your non-image edit submission here as needed.

  async function loadMyProducts() {
    if (!user || !myProductsContainer) return;
    console.log("Loading my products...");

    try {
        const { data: products, error } = await supabase
        .from("pro_products")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      // assign globally
      window.products = products;
      
      myProductsContainer.innerHTML = "";
      
    if (!products.length) {
  myProductsContainer.innerHTML = `
  <div class="empty-state" style="
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  width: 100%;
  text-align: center;
  flex-direction: column;
  font-family: Arial, sans-serif;
  color: #555;
  box-sizing: border-box;
  padding: 20px;
">

      <p style="font-size: 3rem; margin-bottom: 20px;">😔 Oops! Your product list is empty</p>
      <p style="font-size: 1.25rem; margin-bottom: 30px;  ">
        Add some amazing products and start filling this space with awesome stuff!
      </p>
      <button id="addProductBtn" style="
        background-color: rgba(238, 113, 29);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-weight: bold;
        font-size: 1rem;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s;
      ">
        ➕ Add a Product
      </button>
    </div>
  `;

  // Attach click event to simulate clicking #tabCreateProduct
  const addBtn = document.getElementById("addProductBtn");
  const tabCreate = document.getElementById("tabCreateProduct");
  if (addBtn && tabCreate) {
    addBtn.addEventListener("click", () => {
      tabCreate.click();
    });
  }

  return;
}

      
      
      

      // Render product cards WITHOUT any image logic
     // Render product cards WITH main image logic
products.forEach((p, i) => {
    const imgUrl = p.img
      ? supabase.storage.from("product-images").getPublicUrl(p.img).data.publicUrl
      : "placeholder.png";
  
    const productHTML = `
   <div class="product-card ${p.is_promoted ? "promoted" : ""}">


        <div>
         <div style="
  display:flex;
  justify-content:space-between;
  align-items:center;
  font-size:0.85em;
  color:#777;
  gap:6px;
">
  <p>#${i + 1}</p>

  ${p.is_promoted ? `
    <span style="
      background:#ffe08a;
      color:#8a5a00;
      padding:2px 6px;
      border-radius:6px;
      font-size:0.7em;
      font-weight:600;
      white-space:nowrap;
    ">
      ⭐ PROMOTED
    </span>
  ` : `<span></span>`}

  <p>${p.source || ""}</p>
</div>

  
          <!-- ✅ Main image restored -->
          <div style="width:100%; height:250px; border-radius:8px; margin:8px 0; overflow:hidden; display:flex; justify-content:center; align-items:center; background:white;">
            <img src="${imgUrl}" alt="${p.title}" 
              style="width:100%; height:100%; object-fit:contain; border-radius:8px;">
          </div>
  
          <div class="product-card-content" style="flex:1; display:flex; flex-direction:column; justify-content:space-between; min-height:80px;">
  <h3 style="font-size:0.95em; font-weight:500; margin:6px 0; min-height:2.8em; overflow:hidden;">
    ${truncateWords(p.title || "", 10)}
  </h3>

  <p class="product-price" data-base-price="${p.price ?? ""}" style="font-size:1.25em; font-weight:600; margin:4px 0;">
    ${formatPrice(p.price)}
  </p>

  ${p.tags && p.tags.length ? `<p class="product-tags" style="font-size:0.75em; color:#555;">Tags: ${p.tags.join(", ")}</p>` : `<p class="product-tags" style="font-size:0.75em; color:#555;">&nbsp;</p>`}
</div>

  
        <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <a href="${p.detailed_url || "#"}" target="_blank"
              style="background-color:orange; color:white; text-decoration:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; white-space:nowrap;">
              🔗 View on site
            </a>
  
            <button class="delete-btn" data-id="${p.id}" style="background-color:red; color:white; border:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; cursor:pointer;">
              🗑️ Delete
            </button>
  
            <button class="promote-btn" data-id="${p.id}" style="background-color:#d0f0ff; color:#007bff; border:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; cursor:pointer;">
              🚀 Promote
            </button>
          </div>
  
          <button class="renew-btn" data-id="${p.id}" style="display:block; width:100%; box-sizing:border-box; background-color:green; color:white; border:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; cursor:pointer; margin:0;">
            ♻️ Renew
          </button>
  
          <button class="edit-btn" data-id="${p.id}" style="display:block; width:100%; box-sizing:border-box; background-color:orange; color:white; border:none; padding:7px 14px; border-radius:6px; font-size:0.8em; font-weight:500; cursor:pointer; margin:0;">
            ✏️ Edit
          </button>
  
          <p style="font-size:0.75em; color:#555; margin:2px 0 0 0;">
            Expires at: ${p.expires_at ? new Date(p.expires_at).toLocaleDateString() : "N/A"}
            <p style="font-size:0.75em; color:#555; margin:2px 0 0 0;">
  Views: ${p.views ?? "error"}
</p>

          </p>
        </div>
      </div>
    `;
    myProductsContainer.insertAdjacentHTML("beforeend", productHTML);
  });
  
  updatePrices();
  
  console.log("My products loaded:", products.length);
  
  // ✅ Attach event delegation ONCE, outside loadMyProducts

  

      updatePrices();

      // Event delegation for my products container
     

      console.log("My products loaded:", products.length);
    } catch (err) {
      console.error("Error loading products:", err);
      myProductsContainer.innerHTML = `<p>Error loading products: ${err.message}</p>`;
    }
  }
  myProductsContainer.addEventListener("click", async (e) => {
    const btn = e.target;
    const card = btn.closest(".product-card");
    if (!card) return;
  
    const productId = card.querySelector("[data-id]")?.dataset.id;
    if (!productId) return;
  
    const product = window.products.find(p => p.id === productId);
    if (!product) return;
  
    // PROMOTE
    if (btn.classList.contains("promote-btn")) {
      window.location.href = `promote.html?productId=${productId}`;
      return;
    }
  
    // EDIT
    if (btn.classList.contains("edit-btn")) {
      openEditModal(product);
      return;
    }
  
    // DELETE
    if (btn.classList.contains("delete-btn")) {
      if (!confirm("Are you sure?")) return;
  
      console.log("🔥 Deleting product:", productId);
  
      const { data: prod } = await supabase
        .from("pro_products")
        .select("img, imaged")
        .eq("id", productId)
        .single();
  
      if (prod?.img) {
        await supabase.storage.from("product-images").remove([prod.img]);
      }
  
      if (prod?.imaged?.length) {
        await supabase.storage.from("product-images").remove(prod.imaged);
      }
  
      await supabase.from("pro_products").delete().eq("id", productId);
  
      await loadMyProducts();
      alert("✅ Product deleted");
      return;
    }
  
    // RENEW
    if (btn.classList.contains("renew-btn")) {
      await supabase
        .from("pro_products")
        .update({ expires_at: new Date(Date.now() + 30*24*60*60*1000) })
        .eq("id", productId);
  
      await loadMyProducts();
      alert("✅ Product renewed");
      return;
    }
  });
  
  
  myProductsContainer.addEventListener("click", async (e) => {
    const card = e.target.closest(".product-card");
    if (!card) return;
  
    const productId = card.querySelector("[data-id]")?.dataset.id;
    if (!productId) return;
  
    const product = window.products?.find(p => p.id === productId);
    if (!product) return;
  
    const btn = e.target;
  
    // --- Promote ---
    if (btn.classList.contains("promote-btn")) {
      e.stopPropagation(); // ← stop it from triggering "click elsewhere"
      window.location.href = `promote.html?productId=${productId}`;
      return;
    }
  
    // --- Edit ---
    if (btn.classList.contains("edit-btn")) {
      e.stopPropagation();
      openEditModal(product);
      return;
    }
  
    // --- Delete ---
    if (btn.classList.contains("delete-btn")) {
      e.stopPropagation();
      if (!confirm("Are you sure you want to delete this product?")) return;
      // ... your delete logic
      return;
    }
  
    // --- Renew ---
    if (btn.classList.contains("renew-btn")) {
      e.stopPropagation();
      // ... your renew logic
      return;
    }
  
    // --- Delete ---
    if (btn.classList.contains("delete-btn")) {
      if (!confirm("Are you sure you want to delete this product?")) return;
      try {
        // 1. Get product data including images
const { data: prod, error: fetchErr } = await supabase
.from("pro_products")
.select("img, imaged")
.eq("id", productId)
.single();

if (fetchErr) {
console.error("Fetch error:", fetchErr);
alert("Error deleting product: unable to fetch images.");
return;
}

// 2. Delete main image
if (prod.img) {
await supabase.storage.from("product-images").remove([prod.img]);
}

// 3. Delete additional images
if (prod.imaged && prod.imaged.length > 0) {
await supabase.storage.from("product-images").remove(prod.imaged);
}

// 4. Delete the DB row
const { error: deleteErr } = await supabase
.from("pro_products")
.delete()
.eq("id", productId);

if (deleteErr) {
console.error("Delete error:", deleteErr);
alert("Error deleting product: " + deleteErr.message);
return;
}

alert("✅ Product deleted successfully!");
await loadMyProducts();
      alert("✅ Product deleted successfully!");
        await loadMyProducts();
      } catch (err) {
        console.error("Error deleting product:", err);
        alert("Error deleting product: " + err.message);
      }
      return;
    }
  
    // --- Renew ---
    if (btn.classList.contains("renew-btn")) {
      try {
        await supabase
          .from("pro_products")
          .update({ expires_at: new Date(Date.now() + 30*24*60*60*1000) })
          .eq("id", productId);
  
        alert("✅ Product renewed!");
        await loadMyProducts();
      } catch (err) {
        console.error("Error renewing product:", err);
        alert("Error renewing product: " + err.message);
      }
      return;
    }
  
    // --- Click elsewhere → go to product page ---
    if (!btn.closest("a") && !btn.classList.contains("edit-btn") &&
    !btn.classList.contains("delete-btn") && !btn.classList.contains("renew-btn") &&
    !btn.classList.contains("promote-btn")) {
      localStorage.setItem("selectedProduct", JSON.stringify({
        id: product.id,
        title: product.title,
        description: product.description || "No description available",
        price: product.price,
        source: product.source || "Unknown",
        rating: product.rating || null,
        condition: product.condition || "Unknown",
        detailUrl: product.detailed_url || "#",
        img: product.img,
        images: Array.isArray(product.imaged) ? product.imaged : []
      }));
      
  window.location.href = "product.html";
}
});
   // ← This is the closing of myProductsContainer listener
  // default tab
  activateTab("create");




  // --- 5) Create Product functionality (no image upload) ---
  if (createForm) {
    // Success modal (global)
const successModal = document.getElementById("successModal");
const successOkBtn = document.getElementById("successOkBtn");

function showSuccessModal(message = "✅ Product created successfully!") {
  const successMessage = document.getElementById("successMessage");
  successMessage.textContent = message;
  successModal.style.display = "flex";
}
successOkBtn.addEventListener("click", () => {
    successModal.style.display = "none";
  
    // Switch to "My Products" tab
    const tabMyProducts = document.getElementById("tabMyProducts");
    if (tabMyProducts) tabMyProducts.click();
  });
  

    createForm.addEventListener("submit", async (e) => {
      e.preventDefault();
  
      console.log("Create product form submitted");
  
      if (!msgBox) return;
      msgBox.textContent = "Uploading...";
  
      const title = createForm.title.value.trim();
      const description = createForm.description.value.trim();
      if (description.length > 200) {
        msgBox.textContent = "Description must be 200 characters or less.";
        createForm.description.focus();
        return;
      }
  // Set currency context when showing the create form
const currentCurrency = localStorage.getItem("currency") || "USD";
createForm.price.dataset.currency = currentCurrency;

// Optional: show symbol in placeholder
const symbols = { USD: "$", EUR: "€", GBP: "£", PLN: "zł" };
createForm.price.placeholder = symbols[currentCurrency] || "$";
const condition = createForm.condition.value; // 👈 get selected condition
      const rawPrice = parseFloat(createForm.price.value) || null;
      const currency = createForm.price.dataset.currency || "USD"; 
      const detailed_url = createForm.detailed_url.value.trim();
      const mainFile = mainInput.files[0];
     
      let additionalFiles = [...additionalFilesArray]; // ✅ use the array

      if (additionalFiles.length > 6) {
        msgBox.textContent = "You can upload a maximum of 6 additional images.";
        addInput.value = "";   // 🔥 reset input completely
        return;
      }
      
      
      
      const tagsInput = createForm.tags.value.trim();
  // ✅ Require price > 0.01
if (!rawPrice || rawPrice <= 0.01) {
    msgBox.textContent = "Price must be greater than 0.01.";
    createForm.price.focus();
    return;
  }
      if (!title) {
        msgBox.textContent = "Title is required.";
        return;
      }
      if (!mainFile) {
        msgBox.textContent = "Please select a main image.";
        return;
      }
  
      // --- Parse tags ---
      const tags = tagsInput
        ? tagsInput.split(",").map(t => t.trim()).filter(Boolean)
        : [];
  
      try {
        // --- Convert entered price to USD ---
        let priceUSD = rawPrice;
        if (rawPrice) {
          priceUSD = convertPrice(rawPrice, currency, "USD");
        }
  
        // ✅ Log currency, raw price, and USD value
        console.log("Currency set:", currency);
        console.log("Raw entered price:", rawPrice);
        console.log("Converted USD value:", priceUSD);
  
        // --- Upload main image ---
        const mainExt = mainFile.name.split(".").pop();
        const mainFileName = `${crypto.randomUUID()}.${mainExt}`;
        console.log("Uploading main image:", mainFileName);
  
        const { data: mainData, error: mainError } = await supabase.storage
          .from("product-images")
          .upload(mainFileName, mainFile);
  
        if (mainError) {
          console.error("Upload error for main image", mainError);
          msgBox.textContent = `Error uploading main image: ${mainError.message}`;
          return;
        }
  
        const mainImgPath = mainData.path;
  
        // --- Upload additional images ---
        const uploadedAdditional = [];
        for (const file of additionalFiles) {
          const fileExt = file.name.split(".").pop();
          const fileName = `${crypto.randomUUID()}.${fileExt}`;
          console.log("Uploading additional image:", fileName);
  
          const { data, error } = await supabase.storage
            .from("product-images")
            .upload(fileName, file);
  
          if (error) {
            console.error("Upload error for file", file.name, error);
            msgBox.textContent = `Error uploading ${file.name}: ${error.message}`;
            return;
          }
          uploadedAdditional.push(data.path);
        }
  
        console.log("Images uploaded:", { mainImgPath, uploadedAdditional });
  
        // --- Insert into DB ---
       // --- Insert into DB ---
const { data: productData, error: productError } = await supabase
  .from("pro_products")
  .insert([{
    user_id: user.id,
    title,
    description,
    price: priceUSD,          // always saved in USD
    original_price: rawPrice, // NEW
    original_currency: currency, // NEW
    detailed_url,
    img: mainImgPath,
    imaged: uploadedAdditional,
    tags,
    condition
  }]);

  
        if (productError) {
          console.error("Error inserting product:", productError);
          msgBox.textContent = `Error creating product: ${productError.message}`;
          return;
        }
  
        console.log("Product created:", productData);
      showSuccessModal("✅ Product created successfully!");

        createForm.reset();
      } catch (err) {
        console.error("Unexpected error:", err);
        msgBox.textContent = "Unexpected error: " + err.message;
      }
    });
  }
  
  
  

  console.log("createProducts.js fully initialized ✅");
  // Force My Products to show by default
myProductsSection.style.display = "block";
createProductsSection.style.display = "none";

tabMyProducts.style.background = "#b3d7ff";    // active
tabCreateProduct.style.background = "#cce5ff"; // inactive

// Load products immediately
if (typeof loadMyProducts === "function") {
  loadMyProducts();
}

});

//6-4=4 , 1-1=0 , 2-1=1 , 4-2=3 ,3-2=1 , 3-2=2 , 5-4=3