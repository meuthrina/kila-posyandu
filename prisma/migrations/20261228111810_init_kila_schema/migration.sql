-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('KADER', 'ADMIN');

-- CreateEnum
CREATE TYPE "ChildGender" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "ReferralStatus" AS ENUM ('OPEN', 'FOLLOWED_UP', 'CLOSED');

-- CreateEnum
CREATE TYPE "StockCategory" AS ENUM ('VAKSIN', 'VITAMIN', 'OBAT');

-- CreateEnum
CREATE TYPE "StockStatus" AS ENUM ('TERSEDIA', 'TERBATAS', 'HABIS');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('TERJADWAL', 'SELESAI', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "HowItWorksAudience" AS ENUM ('PUBLIK', 'KADER', 'PUSKESMAS');

-- CreateEnum
CREATE TYPE "WhoIndicator" AS ENUM ('BBU', 'TBU', 'BBTB');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'KADER',
    "posyanduId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Posyandu" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rw" TEXT NOT NULL,
    "kelurahan" TEXT NOT NULL,
    "kecamatan" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Posyandu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Child" (
    "id" TEXT NOT NULL,
    "kmsCode" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "maskedName" TEXT NOT NULL,
    "gender" "ChildGender" NOT NULL,
    "birthDate" TIMESTAMP(3) NOT NULL,
    "guardianName" TEXT NOT NULL,
    "guardianPhoneHash" TEXT NOT NULL,
    "guardianPhoneLast4" TEXT NOT NULL,
    "allergies" TEXT,
    "posyanduId" TEXT NOT NULL,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "consentTextVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Child_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "clientMutationId" TEXT,
    "childId" TEXT NOT NULL,
    "posyanduId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "ageMonths" INTEGER NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "heightCm" DOUBLE PRECISION NOT NULL,
    "headCircCm" DOUBLE PRECISION,
    "muacCm" DOUBLE PRECISION,
    "zBbu" DOUBLE PRECISION NOT NULL,
    "zTbu" DOUBLE PRECISION NOT NULL,
    "zBbtb" DOUBLE PRECISION NOT NULL,
    "statusBbu" TEXT NOT NULL,
    "statusTbu" TEXT NOT NULL,
    "statusBbtb" TEXT NOT NULL,
    "whoVersion" TEXT NOT NULL,
    "givenItems" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "visitId" TEXT,
    "posyanduId" TEXT NOT NULL,
    "markedById" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "targetFacility" TEXT NOT NULL,
    "status" "ReferralStatus" NOT NULL DEFAULT 'OPEN',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpChallenge" (
    "id" TEXT NOT NULL,
    "phoneHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "consumedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OtpChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterStock" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "StockCategory" NOT NULL,
    "unit" TEXT NOT NULL,
    "minAgeMonths" INTEGER,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasterStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PosyanduStock" (
    "id" TEXT NOT NULL,
    "posyanduId" TEXT NOT NULL,
    "masterStockId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "lowThreshold" INTEGER NOT NULL DEFAULT 10,
    "status" "StockStatus" NOT NULL DEFAULT 'TERSEDIA',
    "updatedById" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PosyanduStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Schedule" (
    "id" TEXT NOT NULL,
    "posyanduId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "notes" TEXT,
    "status" "ScheduleStatus" NOT NULL DEFAULT 'TERJADWAL',
    "createdById" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Article" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "referenceSource" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "authorId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HowItWorksStep" (
    "id" TEXT NOT NULL,
    "stepOrder" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "audience" "HowItWorksAudience" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HowItWorksStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhoStandard" (
    "id" TEXT NOT NULL,
    "indicator" "WhoIndicator" NOT NULL,
    "version" TEXT NOT NULL,
    "lowThresholdSd" DOUBLE PRECISION NOT NULL,
    "highThresholdSd" DOUBLE PRECISION NOT NULL,
    "label" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhoStandard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "user_posyanduId_idx" ON "user"("posyanduId");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "Posyandu_code_key" ON "Posyandu"("code");

-- CreateIndex
CREATE INDEX "Posyandu_isActive_city_idx" ON "Posyandu"("isActive", "city");

-- CreateIndex
CREATE UNIQUE INDEX "Child_kmsCode_key" ON "Child"("kmsCode");

-- CreateIndex
CREATE INDEX "Child_posyanduId_idx" ON "Child"("posyanduId");

-- CreateIndex
CREATE INDEX "Child_guardianPhoneHash_idx" ON "Child"("guardianPhoneHash");

-- CreateIndex
CREATE UNIQUE INDEX "Visit_clientMutationId_key" ON "Visit"("clientMutationId");

-- CreateIndex
CREATE INDEX "Visit_childId_visitDate_idx" ON "Visit"("childId", "visitDate");

-- CreateIndex
CREATE INDEX "Visit_posyanduId_visitDate_idx" ON "Visit"("posyanduId", "visitDate");

-- CreateIndex
CREATE INDEX "Referral_posyanduId_status_idx" ON "Referral"("posyanduId", "status");

-- CreateIndex
CREATE INDEX "Referral_childId_idx" ON "Referral"("childId");

-- CreateIndex
CREATE INDEX "OtpChallenge_phoneHash_expiresAt_idx" ON "OtpChallenge"("phoneHash", "expiresAt");

-- CreateIndex
CREATE INDEX "OtpChallenge_ipAddress_createdAt_idx" ON "OtpChallenge"("ipAddress", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "MasterStock_code_key" ON "MasterStock"("code");

-- CreateIndex
CREATE INDEX "PosyanduStock_posyanduId_status_idx" ON "PosyanduStock"("posyanduId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PosyanduStock_posyanduId_masterStockId_key" ON "PosyanduStock"("posyanduId", "masterStockId");

-- CreateIndex
CREATE INDEX "Schedule_posyanduId_eventDate_idx" ON "Schedule"("posyanduId", "eventDate");

-- CreateIndex
CREATE UNIQUE INDEX "Article_slug_key" ON "Article"("slug");

-- CreateIndex
CREATE INDEX "Article_isPublished_publishedAt_idx" ON "Article"("isPublished", "publishedAt");

-- CreateIndex
CREATE INDEX "HowItWorksStep_audience_stepOrder_idx" ON "HowItWorksStep"("audience", "stepOrder");

-- CreateIndex
CREATE INDEX "WhoStandard_indicator_version_idx" ON "WhoStandard"("indicator", "version");

-- CreateIndex
CREATE UNIQUE INDEX "WhoStandard_indicator_version_label_key" ON "WhoStandard"("indicator", "version", "label");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosyanduStock" ADD CONSTRAINT "PosyanduStock_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosyanduStock" ADD CONSTRAINT "PosyanduStock_masterStockId_fkey" FOREIGN KEY ("masterStockId") REFERENCES "MasterStock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosyanduStock" ADD CONSTRAINT "PosyanduStock_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_posyanduId_fkey" FOREIGN KEY ("posyanduId") REFERENCES "Posyandu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhoStandard" ADD CONSTRAINT "WhoStandard_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
