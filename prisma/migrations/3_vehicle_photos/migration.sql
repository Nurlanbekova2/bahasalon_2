-- CreateTable
CREATE TABLE "vehicle_media_files" (
    "media_id" UUID NOT NULL,
    "content_type" VARCHAR(20) NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "vehicle_media_files_pkey" PRIMARY KEY ("media_id")
);

-- AddForeignKey
ALTER TABLE "vehicle_media_files" ADD CONSTRAINT "vehicle_media_files_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "vehicle_media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
