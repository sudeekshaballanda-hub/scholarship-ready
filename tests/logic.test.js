// --- MOCK LOGIC EXTRACTED FROM APP.JS AND VIEW.JS ---

const checkEligibility = (userProfile, scholarship) => {
  const matchesLevel = !userProfile.level || scholarship.level.includes(userProfile.level);
  const matchesCategory = !userProfile.category || scholarship.category.includes(userProfile.category);
  const matchesIncome = !userProfile.income || (scholarship.incomeLimit !== null && scholarship.incomeLimit >= Number(userProfile.income));
  return matchesLevel && matchesCategory && matchesIncome;
};

const validateFileSize = (fileSizeKB, maxSizeKB) => {
  return fileSizeKB <= maxSizeKB;
};

// --- JEST TEST SUITES ---

describe("Scholarship Eligibility Logic", () => {
  const scholarship = {
    level: ["UG", "PG"],
    category: ["OBC", "SC", "General"],
    incomeLimit: 250000
  };

  test("TC-A1: User is eligible if all criteria match", () => {
    const user = { level: "UG", category: "OBC", income: "200000" };
    expect(checkEligibility(user, scholarship)).toBe(true);
  });

  test("TC-A2: User is NOT eligible if income exceeds limit", () => {
    const user = { level: "UG", category: "OBC", income: "300000" };
    expect(checkEligibility(user, scholarship)).toBe(false);
  });

  test("TC-A3: User is NOT eligible if category mismatches", () => {
    const user = { level: "UG", category: "ST", income: "200000" }; // ST is not in scholarship
    expect(checkEligibility(user, scholarship)).toBe(false);
  });

  test("TC-A4: User is NOT eligible if level mismatches", () => {
    const user = { level: "Class 12", category: "OBC", income: "200000" };
    expect(checkEligibility(user, scholarship)).toBe(false);
  });
});

describe("File Size Validation Logic", () => {
  test("TC-A5: File under limit passes", () => {
    expect(validateFileSize(40, 50)).toBe(true);
  });

  test("TC-A6: File exactly on limit passes", () => {
    expect(validateFileSize(50, 50)).toBe(true);
  });

  test("TC-A7: File over limit fails", () => {
    expect(validateFileSize(60, 50)).toBe(false);
  });
});