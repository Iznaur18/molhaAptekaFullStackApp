export const hasUnmappedOneCCategory = (product: Record<string, unknown>) =>
  product.productFromOneC === true && !product.productCategoryId;
