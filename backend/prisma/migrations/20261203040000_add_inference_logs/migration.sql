CREATE TABLE "inference_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "endpoint" VARCHAR(50) NOT NULL,
    "input_summary" TEXT NOT NULL,
    "detected_intent" VARCHAR(50),
    "confidence" DOUBLE PRECISION,
    "model_version" VARCHAR(50),
    "fallback_used" BOOLEAN NOT NULL,
    "latency_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inference_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inference_logs_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "inference_logs_user_id_idx" ON "inference_logs"("user_id");
