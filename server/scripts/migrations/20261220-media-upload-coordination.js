import { MEDIA_UPLOAD_STATUS_ACTIVE } from "../../constants/mediaUploadCoordinationConstants.js";
import {
  AccountMediaCleanupJobModel,
  PrivateUploadModel,
  PublicUploadModel,
} from "../../models/index.js";

/**
 * Аддитивно проставляет status/linkSeq уже существующим строкам реестра.
 * Владельцев не угадывает и файлы не трогает.
 */
export const up = async () => {
  await PublicUploadModel.updateMany(
    { status: { $exists: false } },
    { $set: { status: MEDIA_UPLOAD_STATUS_ACTIVE, linkSeq: 0 } },
  );
  await PrivateUploadModel.updateMany(
    { status: { $exists: false } },
    { $set: { status: MEDIA_UPLOAD_STATUS_ACTIVE, linkSeq: 0 } },
  );
  await PublicUploadModel.createIndexes();
  await PrivateUploadModel.createIndexes();
  await AccountMediaCleanupJobModel.createIndexes();
};
