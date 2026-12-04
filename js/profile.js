// 1. Check if user is logged in
const session = JSON.parse(localStorage.getItem("sr_session"));
if (!session) window.location.href = "login.html";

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
  { id: "aadhaar", name: "Aadhaar Card", note: "PDF/Image (Max 200KB)" },
  { id: "income", name: "Income Certificate", note: "PDF/Image (Max 200KB)" },
  { id: "caste", name: "Caste Certificate", note: "PDF/Image (Max 200KB)" },
  { id: "marksheet", name: "Last Marksheet", note: "PDF/Image (Max 500KB)" },
  { id: "bank", name: "Bank Passbook", note: "PDF/Image (Max 300KB)" },
  { id: "photo", name: "Passport Photo", note: "JPG/PNG Only (Max 50KB)" }
];

if (!session.vault) session.vault = {};
const vaultList = document.getElementById("vaultList");

// Size limits in KB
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
        
        <input type="file" id="file-${doc.id}" class="file-input" accept="${doc.id === 'photo' ? 'image/jpeg, image/png' : '.pdf,.jpg,.png'}" onchange="handleUpload('${doc.id}', this)" />
        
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

  // Calculate progress
  const totalDocs = standardDocs.length;
  const uploadedDocs = standardDocs.filter(doc => session.vault[doc.id]).length; 
  const percentage = Math.min(Math.round((uploadedDocs / totalDocs) * 100), 100); 
  
  const progressBar = document.getElementById("vaultProgressBar");
  const progressText = document.getElementById("vaultProgressText");
  
  if (progressBar && progressText) {
    progressBar.style.width = percentage + "%";
    progressText.textContent = `${uploadedDocs}/${totalDocs} Documents (${percentage}%)`;
    
    if (percentage === 100) progressBar.style.background = "#0f9d58"; 
    else if (percentage > 50) progressBar.style.background = "#f59e0b"; 
    else progressBar.style.background = "#ef4444"; 
  }
}

// --- AI OCR VALIDATION ---
async function validateDocumentWithOCR(file, docName, fileDataUrl) {
    const keywords = {
    "Aadhaar Card": ["aadhaar", "government", "india", "unique", "identification", "vid", "enrolment", "male", "female", "dob", "year of birth", "address", "pin code"],
    "Income Certificate": ["income", "tehsildar", "revenue", "annual", "salary", "certificate", "form", "office"],
    "Caste Certificate": ["caste", "sc", "st", "obc", "community", "certificate", "district", "state"],
    "Bank Passbook": ["bank", "account", "ifsc", "branch", "passbook", "savings", "customer", "name", "micr"],
    "Last Marksheet": ["marksheet", "marks", "grade", "board", "university", "semester", "roll", "exam", "subject", "pass", "fail"],
    "Passport Photo": []
  };

  const expectedKeywords = keywords[docName] || [];
  if (expectedKeywords.length === 0) return true; 

  let extractedText = "";

  try {
    if (file.type === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
      const page = await pdf.getPage(1); 
      const textContent = await page.getTextContent();
      extractedText = textContent.items.map(item => item.str).join(" ");
      
    } else if (file.type.startsWith("image/")) {
      const result = await Tesseract.recognize(fileDataUrl, 'eng');
      extractedText = result.data.text;
    }

    const lowerText = extractedText.toLowerCase();
    return expectedKeywords.some(keyword => lowerText.includes(keyword));

  } catch (err) {
    console.error("Validation Error:", err);
    return false; 
  }
}

// Handle the file upload
window.handleUpload = async function(docId, inputElement) {
  const file = inputElement.files[0];
  if (!file) return;

  // 1. Format Check
  const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!validTypes.includes(file.type)) {
    showToast("❌ Invalid format. Please upload PDF, JPG, or PNG.", true);
    inputElement.value = "";
    return;
  }

  // 2. STRICT PHOTO CHECK: Only allow images for Passport Photo
  if (docId === "photo" && file.type === "application/pdf") {
    showToast("❌ Passport Photo must be an image (JPG/PNG), not a PDF.", true);
    inputElement.value = "";
    return;
  }

  // 3. Size Check (No Auto-Compression, strict rejection)
  const maxSizeKB = sizeLimits[docId] || 200;
  const fileSizeKB = Math.round(file.size / 1024);
  
  if (fileSizeKB > maxSizeKB) {
    showToast(`❌ File is too large (${fileSizeKB}KB). Max allowed is ${maxSizeKB}KB. Please compress it manually.`, true);
    inputElement.value = "";
    return;
  }

  // 4. AI OCR Check
  const docName = standardDocs.find(d => d.id === docId)?.name || "Document";
  
  // Skip OCR for Passport Photo since it's just an image of a face
  if (docId !== "photo") {
    showToast("🤖 AI is scanning your document to verify it...", false);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const fileData = e.target.result;
      const isValid = await validateDocumentWithOCR(file, docName, fileData);
      
      if (!isValid) {
        showToast(`❌ Rejected! This doesn't look like a valid ${docName}.`, true);
        inputElement.value = "";
        return;
      }

      saveFileToVault(docId, file, fileData, fileSizeKB);
    };
    reader.readAsDataURL(file);
  } else {
    // If it's a photo, skip AI and just save
    const reader = new FileReader();
    reader.onload = async (e) => {
      saveFileToVault(docId, file, e.target.result, fileSizeKB);
    };
    reader.readAsDataURL(file);
  }
};

// Helper to save after all checks pass
function saveFileToVault(docId, file, fileData, fileSizeKB) {
  showToast("✅ Document verified and saved!", false);
  
  session.vault[docId] = `${file.name} (${fileSizeKB} KB)`;
  try {
    localStorage.setItem(`sr_file_${session.email}_${docId}`, fileData);
  } catch (err) {
    console.warn("LocalStorage full");
  }

  saveSession();
  renderVault();
}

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

// Helper to save session to localStorage and Supabase
async function saveSession() {
  localStorage.setItem("sr_session", JSON.stringify(session));

  if (session && session.user) {
    // 1. Update Profile
    window.db.from('profiles').update({
      level: session.profile.level,
      category: session.profile.category,
      income: session.profile.income
    }).eq('id', session.user.id).then(({ error }) => {
      if (error) console.error("Error saving profile to Supabase:", error);
    });

    // 2. Sync Vault
    for (const docId in session.vault) {
      // Parse the size out of the string (e.g., "file.pdf (145 KB)" -> "145 KB")
      const sizeMatch = session.vault[docId].match(/\((.*?)\)/);
      const fileSize = sizeMatch ? sizeMatch[1] : "Verified";

      window.db.from('documents').upsert({
        user_id: session.user.id,
        doc_key: docId,
        file_name: session.vault[docId],
        file_size: fileSize
      }, { onConflict: 'user_id, doc_key' }).then(({ error }) => {
        if (error) console.error("Error saving doc to Supabase:", error);
      });
    }
  }
}

// Toast notification
function showToast(message, isError = false) {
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
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", (e) => {
  e.preventDefault();
  localStorage.removeItem("sr_session");
  window.location.href = "index.html";
});

// Initial render
renderVault();