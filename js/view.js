console.log("view.js loaded");

(function () {
  const contentEl = document.getElementById("detailContent");
  const notFoundEl = document.getElementById("notFound");

  const params = new URLSearchParams(window.location.search);
  const idParam = params.get("id");

  if (!idParam) {
    notFoundEl.hidden = false;
    document.querySelector("#notFound h2").textContent = "No scholarship selected";
    return;
  }

  const id = Number(idParam);
  const sch = scholarships.find((s) => s.id === id);

  if (!sch) {
    notFoundEl.hidden = false;
    document.querySelector("#notFound h2").textContent = "Scholarship not found";
    return;
  }

  // Function to render the document list
  function renderDocuments() {
    // ALWAYS fetch fresh session data from localStorage
    const session = JSON.parse(localStorage.getItem("sr_session"));
    const vault = session && session.vault ? session.vault : {};
    
    let missingCount = 0;
    const docListEl = document.getElementById("docList");

    docListEl.innerHTML = sch.documents.map((d) => {
      // Foolproof matching: check if the doc name exists as a key OR is part of the string
      const searchName = d.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      const isReady = Object.keys(vault).some(key => key.includes(searchName) || searchName.includes(key));
      const uploadedFile = isReady ? vault[Object.keys(vault).find(key => key.includes(searchName) || searchName.includes(key))] : null;

      if (!isReady) missingCount++;

      return `
        <li class="doc-item" style="border-left: 4px solid ${isReady ? 'var(--accent)' : 'var(--danger)'}; padding-left: 12px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <div class="doc-name">${d.name}</div>
              <div class="doc-note">${d.note}</div>
              <div class="doc-rules" style="margin-top: 6px;">
                <span>Max size: ${d.maxKB} KB</span>
              </div>
            </div>
            <div style="text-align: right;">
              ${isReady 
                ? `<span style="color: var(--accent); font-weight: bold; font-size: 0.85rem;">✅ In Vault</span>
                   <div style="font-size: 0.7rem; color: var(--muted); margin-top: 4px;">${uploadedFile}</div>` 
                : `<span style="color: var(--danger); font-weight: bold; font-size: 0.85rem;">❌ Missing</span>
                   <br>
                   <button onclick="triggerQuickUpload('${d.name}')" style="margin-top: 6px; background: var(--primary); color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; cursor: pointer;">Upload Now</button>`}
            </div>
          </div>
        </li>
      `;
    }).join("");

    // Update the readiness panel at the top
    const readyAction = document.getElementById("readyAction");
    const missingAlert = document.getElementById("missingDocsAlert");
    const readinessMsg = document.getElementById("readinessMsg");
    const readinessPanel = document.getElementById("readinessPanel");

    if (!session) {
      readinessMsg.textContent = "Log in to check if your documents are ready for this scholarship.";
      missingAlert.style.display = "block";
    } else if (missingCount > 0) {
      readinessMsg.textContent = `You are missing ${missingCount} required document(s).`;
      missingAlert.style.display = "block";
      readyAction.style.display = "none";
      readinessPanel.style.background = "#f8fafc";
      readinessPanel.style.borderColor = "var(--border)";
    } else {
      readinessMsg.textContent = "All required documents found in your vault!";
      missingAlert.style.display = "none";
      readyAction.style.display = "block";
      readinessPanel.style.background = "#f0fdf4";
      readinessPanel.style.borderColor = "#bbf7d0";
    }
  }

  // Fill basic details
  document.getElementById("schName").textContent = sch.name;
  document.getElementById("schProvider").textContent = sch.provider;
  document.getElementById("schAmount").textContent = sch.amount;
  document.getElementById("schType").textContent = sch.type;
  
  const badge = document.getElementById("schBadge");
  badge.textContent = sch.type;
  badge.classList.add(sch.type.toLowerCase());

  const days = Math.ceil((new Date(sch.deadline) - new Date()) / (1000 * 60 * 60 * 24));
  const deadlineText = new Date(sch.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  document.getElementById("schDeadline").textContent = `${deadlineText}${days > 0 ? ` · ${days} days left` : " · closed"}`;
  document.getElementById("officialLink").href = sch.link;

  // --- QUICK UPLOAD LOGIC ---
  let currentDocNameToUpload = "";
  
  window.triggerQuickUpload = function(docName) {
    currentDocNameToUpload = docName;
    document.getElementById("quickUploadInput").click();
  };

  document.getElementById("quickUploadInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
      // Create a safe key (e.g., "Fee Receipt" -> "feereceipt")
      const key = currentDocNameToUpload.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      
      const session = JSON.parse(localStorage.getItem("sr_session"));
      if (!session.vault) session.vault = {};
      
      const sizeKB = Math.round(file.size / 1024);
      // Save the name
      session.vault[key] = `${file.name} (${sizeKB} KB)`;
      
      // Save the actual file data
      localStorage.setItem(`sr_file_${session.email}_${key}`, event.target.result);
      
      // Update storage
      localStorage.setItem("sr_session", JSON.stringify(session));
      let users = JSON.parse(localStorage.getItem("sr_users"));
      const userIndex = users.findIndex(u => u.email === session.email);
      if (userIndex !== -1) {
        users[userIndex] = session;
        localStorage.setItem("sr_users", JSON.stringify(users));
      }

      alert(`✅ ${currentDocNameToUpload} uploaded successfully!`);
      
      // Give localStorage 500ms to finish writing, then reload
      setTimeout(() => {
        window.location.reload();
      }, 500);
    };
    reader.readAsDataURL(file);
  });

  // Initialize the list
  renderDocuments();
  contentEl.hidden = false;

  // Generate PDF
  window.generatePack = function() {
    // PDF code remains the same...
    document.getElementById("printSchName").textContent = sch.name;
    document.getElementById("printProvider").textContent = sch.provider;
    document.getElementById("printDeadline").textContent = deadlineText;

    const tbody = document.getElementById("printTableBody");
    const session = JSON.parse(localStorage.getItem("sr_session"));
    const vault = session.vault || {};
    
    tbody.innerHTML = sch.documents.map(d => {
      const searchName = d.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      const keyFound = Object.keys(vault).find(key => key.includes(searchName) || searchName.includes(key));
      const file = keyFound ? vault[keyFound] : "Not uploaded";
      
      return `
        <tr>
          <td style="padding: 10px; border: 1px solid #ccc;">${d.name}</td>
          <td style="padding: 10px; border: 1px solid #ccc; font-family: monospace; font-size: 0.85rem;">${file}</td>
          <td style="padding: 10px; border: 1px solid #ccc; font-size: 0.85rem;">Upload to ${d.name} field.</td>
        </tr>
      `;
    }).join("");

    const element = document.getElementById('printTemplate');
    const opt = {
      margin:       0.5,
      filename:     `Scholarship_Pack_${sch.name.replace(/[^a-z0-9]/gi, '_')}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    element.style.display = "block";
    html2pdf().set(opt).from(element).save().then(() => {
      element.style.display = "none";
    });
  };

    // 6. Send Email Pack
  window.emailPack = function() {
    const session = JSON.parse(localStorage.getItem("sr_session"));
    if (!session) {
      alert("Please log in first.");
      return;
    }

    alert("Sending email... Please wait.");

    const templateParams = {
      to_name: session.name,
      to_email: session.email,
      scholarship_name: sch.name
    };

    // Make sure you have replaced 'YOUR_TEMPLATE_ID' with your actual ID from EmailJS
    emailjs.send('scholarship_service', 'template_ae20hlb', templateParams)
      .then(function(response) {
         alert(`✅ Success! The application pack checklist has been emailed to ${session.email}.`);
      }, function(error) {
         console.log('FAILED...', error);
         alert("❌ Failed to send email. Please check the console for details.");
      });
  };

    window.markAsAppliedView = function() {
    const session = JSON.parse(localStorage.getItem("sr_session"));
    if (!session) return;
    
    if (!session.applied) session.applied = {};
    const dateStr = new Date().toISOString().split('T')[0];
    
    session.applied[sch.id] = dateStr; 
    localStorage.setItem("sr_session", JSON.stringify(session));
    
    // Save to Supabase
    if (session && session.user) {
      window.db.from('profiles').update({
        applied_docs: JSON.stringify(session.applied)
      }).eq('id', session.user.id).then(({ error }) => {
        if (error) console.error("Error saving applied status:", error);
      });
    }
    
    alert("Marked as applied! You can track this in 'My Applications'.");
    window.location.href = "applications.html";
  };
})();