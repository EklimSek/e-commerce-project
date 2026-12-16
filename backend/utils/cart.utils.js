export const MAX_ITEM_QUANTITY = 10;

// Populate the user's cart and drop items whose product no longer exists.
// A deleted product populates as null, which would crash anything that
// reads item.product.price, so those items are removed and saved.
export const populateCart = async (user) => {
  await user.populate("cartItems.product");

  const before = user.cartItems.length;
  user.cartItems = user.cartItems.filter((item) => item.product);

  if (user.cartItems.length !== before) {
    await user.save();
  }
  return user.cartItems;
};
