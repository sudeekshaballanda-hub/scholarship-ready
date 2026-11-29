# 🎓 ScholarshipReady

A free, trust-first web platform that helps students find scholarships they are eligible for, prepare their documents securely, and generate a ready-to-submit application pack—eliminating the need for paid cyber cafés.

## 🚀 The Problem
Students from low-income backgrounds often miss out on scholarships because the application process is confusing. They struggle with strict file size limits, misunderstand eligibility criteria, and frequently pay cyber cafés ₹100–₹200 to submit forms for them. Furthermore, scammers exploit this by asking for OTPs and bank details.

## 💡 Our Solution
ScholarshipReady acts as a preparation and verification bridge. We **never** ask for OTPs or portal passwords. Instead, we:
1. **Smart Match:** Filter scholarships based on the student's category, income, and education level.
2. **Document Vault:** Allow students to upload documents once. Our built-in HTML5 Canvas automatically compresses heavy images to fit strict government limits (e.g., 50KB).
3. **Ready-to-Submit Pack:** Generate a custom PDF that tells the student exactly which file to upload to which field on the official NSP portal.
4. **Application Tracker:** Track applied scholarships, deadlines, and status.

## 🛠️ Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend / Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth
- **Libraries:** `html2pdf.js` (PDF generation), HTML5 Canvas API (Image Compression)
- **Deployment:** Vercel

## 🚦 How to Run Locally
1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/scholarshipready.git
   cd scholarshipready