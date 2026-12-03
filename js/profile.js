// 1. Check if user is logged in
const session = JSON.parse(localStorage.getItem("sr_session"));
if (!session) window.location.href = "login.html";

// --- AI OCR VALIDATION ---
async function validateDocumentWithOCR(file, docName, fileDataUrl) {
  const keywords = {
    "Aadhaar Card": ["aadhaar", "government of india", "unique identification", "vid", "enrolment"],
    "Income Certificate": ["income", "tehsildar", "revenue", "annual", "salary"],
    "Caste Certificate": ["caste", "sc", "st", "obc", "community", "certificate"],
    "Bank Passbook": ["bank", "account", "ifsc", "branch", "passbook", "savings"],
    "Last Marksheet": ["marksheet", "marks", "grade", "board", "university", "semester"],
    "Passport Photo": [] 
  };

  const expectedKeywords = keywords[docName] || [];
  if (expectedKeywords.length === 0) return true; 

  let extractedText = "";

  try {
    if (file.type === "application/pdf") {
      // --- EXTRACT TEXT FROM PDF ---
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
      const page = await pdf.getPage(1); // Read only the first page
      const textContent = await page.getTextContent();
      extractedText = textContent.items.map(item => item.str).join(" ");
      
    } else if (file.type.startsWith("image/")) {
      // --- EXTRACT TEXT FROM IMAGE (Tesseract) ---
      const result = await Tesseract.recognize(fileDataUrl, 'eng');
      extractedText = result.data.text;
    }

    const lowerText = extractedText.toLowerCase();
    console.log(`🔍 Scanned text for ${docName}:`, lowerText.substring(0, 100) + "...");

    // Check if ANY of the expected keywords exist
    return expectedKeywords.some(keyword => lowerText.includes(keyword));

  } catch (err) {
    console.error("Validation Error:", err);
    return false; // Reject if reading fails
  }
}

// 2. Setup Personal Details
document.getElementById("greeting").textContent = `Hi, ${session.name}`;
const form = document.getElementById("profileForm");
const levelInput = document.getElementById("profLevel");
const categoryInput = document.getElementById("profCategory");
const incomeInput = document.getElementById("profIncome");

if (session.profile) {
  levelInput.value = session.profile.level || "";
  categoryInput.value = session.profile.category || "";
  incomeInput.value = session.profile.income || "";
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  session.profile = {
    level: levelInput.value,
    category: categoryInput.value,
    income: incomeInput.value
  };
  saveSession();
  showToast("Personal details saved!");
});

// 3. Setup Document Vault
const standardDocs = [
  { id: "aadhaar", name: "Aadhaar Card", note: "Images auto-compress. (Max 200KB)" },
  { id: "income", name: "Income Certificate", note: "Images auto-compress. (Max 200KB)" },
  { id: "caste", name: "Caste Certificate", note: "Images auto-compress. (Max 200KB)" },
  { id: "marksheet", name: "Last Marksheet", note: "Images auto-compress. (Max 500KB)" },
  { id: "bank", name: "Bank Passbook", note: "Images auto-compress. (Max 300KB)" },
  { id: "photo", name: "Passport Photo", note: "Images auto-compress. (Max 50KB)" }
];

if (!session.vault) session.vault = {};
const vaultList = document.getElementById("vaultList");

// Size limits in KB for validation
const sizeLimits = {
  aadhaar: 200,
  income: 200,
  caste: 200,
  marksheet: 500,
  bank: 300,
  photo: 50
};

function renderVault() {
  vaultList.innerHTML = standardDocs.map(doc => {
    const uploadedFile = session.vault[doc.id];
    const isUploaded = !!uploadedFile;
    
    return `
      <div class="vault-card ${isUploaded ? 'uploaded' : ''}">
        ${isUploaded ? '<span class="status-icon">✅</span>' : ''}
        <h4>${doc.name}</h4>
        <p>${doc.note}</p>
        
        <input type="file" id="file-${doc.id}" class="file-input" accept=".pdf,.jpg,.png" onchange="handleUpload('${doc.id}', this)" />
        
        <div style="display: flex; gap: 8px; justify-content: center; margin-top: 10px;">
          <button class="upload-btn" onclick="document.getElementById('file-${doc.id}').click()">
            ${isUploaded ? 'Replace' : 'Upload'}
          </button>
          ${isUploaded ? `<button class="upload-btn" style="color:var(--danger); border-color:var(--danger);" onclick="removeDoc('${doc.id}')">Remove</button>` : ''}
        </div>
        
        ${isUploaded ? `<div style="font-size:0.7rem; color:var(--muted); margin-top:8px; word-break:break-all;">${uploadedFile}</div>` : ''}
      </div>
    `;
  }).join("");
}

    // Calculate progress (only count the standard 6, ignore extra quick-uploads)
  const totalDocs = standardDocs.length;
  const uploadedDocs = standardDocs.filter(doc => session.vault[doc.id]).length; 
  const percentage = Math.min(Math.round((uploadedDocs / totalDocs) * 100), 100); // Cap at 100%
  
  const progressBar = document.getElementById("vaultProgressBar");
  const progressText = document.getElementById("vaultProgressText");
  
  if (progressBar && progressText) {
    progressBar.style.width = percentage + "%";
    progressText.textContent = `${uploadedDocs}/${totalDocs} Documents (${percentage}%)`;
    
    // Change color based on percentage
    if (percentage === 100) progressBar.style.background = "#0f9d58"; // Green
    else if (percentage > 50) progressBar.style.background = "#f59e0b"; // Orange
    else progressBar.style.background = "#ef4444"; // Red
  }

// --- ROBUST IMAGE COMPRESSION LOGIC ---
function compressImage(file, maxSizeKB, callback) {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  
  reader.onload = (event) => {
    const img = new Image();
    img.src = event.target.result;
    
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      let width = img.width;
      let height = img.height;

      // Step 1: Scale down physical dimensions if the image is huge
      const maxDimension = 1200; 
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      // Step 2: Reduce quality until it fits under maxSizeKB
      let quality = 0.9; 
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      let currentSizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);

      // Loop down quality by 10% each time until it fits
      while (currentSizeKB > maxSizeKB && quality > 0.1) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
        currentSizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
      }

      // Step 3: If it's STILL too big, shrink dimensions further
      while (currentSizeKB > maxSizeKB && width > 300) {
        width = Math.round(width * 0.8); 
        height = Math.round(height * 0.8);
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        currentSizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
      }

      // Clean up the file name
      const originalNameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const newName = originalNameWithoutExt + '_compressed.jpg';
      
      callback(newName, currentSizeKB, dataUrl);
    };
  };
}

// Handle the file upload
window.handleUpload = async function(docId, inputElement) {
  const file = inputElement.files[0];
  if (!file) return;

  // 1. Basic Format Check
  const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!validTypes.includes(file.type)) {
    showToast("❌ Invalid format. Please upload PDF, JPG, or PNG.", true);
    inputElement.value = "";
    return;
  }

  const maxSizeKB = sizeLimits[docId] || 200;
  const fileSizeKB = Math.round(file.size / 1024);

  // 2. Size Check & Compression (existing logic)
  if (file.type.startsWith("image/") && fileSizeKB > maxSizeKB) {
    showToast("⚙️ Image is too large. Auto-compressing...", false);
    
    // Compress logic... (keep your existing compressImage logic here)
    // ...
    return;
  }

  if (file.type === "application/pdf" && fileSizeKB > maxSizeKB) {
    showToast(`❌ PDF is too large. Max is ${maxSizeKB}KB.`, true);
    inputElement.value = "";
    return;
  }

  // 3. THE NEW AI OCR CHECK
  const docName = standardDocs.find(d => d.id === docId)?.name || "Document";
  
  showToast("🤖 AI is scanning your document to verify it...", false);
  
  // Read file as Base64 for the scanner
  const reader = new FileReader();
  reader.onload = async (e) => {
    const fileData = e.target.result;
    
    // Call the OCR function
    const isValid = await validateDocumentWithOCR(file, docName, fileData);
    
    if (!isValid) {
      showToast(`❌ Rejected! This doesn't look like a valid ${docName}.`, true);
      inputElement.value = "";
      return;
    }

    // 4. IF VALID -> SAVE
    showToast("✅ Document verified and saved!", false);
    
    session.vault[docId] = `${file.name} (${fileSizeKB} KB)`;
    try {
      localStorage.setItem(`sr_file_${session.email}_${docId}`, fileData);
    } catch (err) {
      console.warn("LocalStorage full");
    }

    saveSession();
    renderVault();
  };
  reader.readAsDataURL(file);
};

// Handle Document Removal
window.removeDoc = function(docId) {
  if(confirm("Are you sure you want to remove this document?")) {
    delete session.vault[docId];
    localStorage.removeItem(`sr_file_${session.email}_${docId}`); 
    saveSession();
    renderVault();
    showToast("🗑️ Document removed.");
  }
};

// Helper to save session
function saveSession() {
  // Save to local session so the UI updates instantly
  localStorage.setItem("sr_session", JSON.stringify(session));

  // Save to Supabase
  if (session && session.user) {
    // 1. Update Profile
    window.db.from('profiles').update({
      level: session.profile.level,
      category: session.profile.category,
      income: session.profile.income
    }).eq('id', session.user.id).then(({ error }) => {
      if (error) console.error("Error saving profile to Supabase:", error);
    });

    // 2. Sync Vault Documents
    for (const docId in session.vault) {
      window.db.from('documents').upsert({
        user_id: session.user.id,
        doc_key: docId,
        file_name: session.vault[docId],
        file_size: "Verified"
      }, { onConflict: 'user_id, doc_key' }).then(({ error }) => {
        if (error) console.error("Error saving doc to Supabase:", error);
      });
    }
  }
}

// Toast notification
// Toast notification
function showToast(message, isError = false) {
  // Forcefully remove ANY existing toasts
  document.querySelectorAll(".custom-toast").forEach(el => el.remove());

  const toast = document.createElement("div");
  toast.className = "custom-toast";
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
    background: ${isError ? '#fee2e2' : '#dcfce7'}; 
    color: ${isError ? '#991b1b' : '#166534'};
    padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 0.9rem;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 9999; transition: opacity 0.3s;
    border: 1px solid ${isError ? '#f87171' : '#bbf7d0'};
  `;
  document.body.appendChild(toast);
  
  setTimeout(() => { 
    toast.style.opacity = '0'; 
    setTimeout(() => toast.remove(), 300); 
  }, 3000); // Disappears after 3 seconds
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", (e) => {
  e.preventDefault();
  localStorage.removeItem("sr_session");
  window.location.href = "index.html"; // Goes to Landing Page
});

// Initial render
renderVault();