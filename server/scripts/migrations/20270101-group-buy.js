export const up = async ({ isApply }) => {
  if (!isApply) return { indexes: "planned" };
  const { default: GroupBuy } = await import("../../models/GroupBuyModel.js");
  await GroupBuy.createIndexes();
};
