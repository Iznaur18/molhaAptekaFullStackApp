import GroupBuy from "../../models/GroupBuyModel.js";
export const up = async () => {
  await GroupBuy.createIndexes();
};
