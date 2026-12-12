export const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export const calcDiscountPercent = (price, discountPrice) => {
  if (!discountPrice) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
};
