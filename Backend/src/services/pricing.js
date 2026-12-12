// SHIPPING_FEE applies to every order unless FREE_SHIPPING_ABOVE is set and reached.
const shippingFee = (amount) => {
  const fee = Number(process.env.SHIPPING_FEE) || 0;
  const freeAbove = Number(process.env.FREE_SHIPPING_ABOVE) || 0;
  if (!fee) return 0;
  if (freeAbove && amount >= freeAbove) return 0;
  return fee;
};

module.exports = { shippingFee };
