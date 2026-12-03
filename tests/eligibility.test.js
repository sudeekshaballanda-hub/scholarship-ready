// A sample automated test for your Smart Match logic
function isEligible(userIncome, scholarshipIncomeLimit) {
  return userIncome <= scholarshipIncomeLimit;
}

test('User with 2L income is eligible for 2.5L scholarship', () => {
  expect(isEligible(200000, 250000)).toBe(true);
});

test('User with 8L income is NOT eligible for 2.5L scholarship', () => {
  expect(isEligible(800000, 250000)).toBe(false);
});

