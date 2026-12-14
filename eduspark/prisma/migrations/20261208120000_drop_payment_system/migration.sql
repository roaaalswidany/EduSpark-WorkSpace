-- Payments / escrow are postponed to Senior Project II.
-- This migration removes everything added by 20261207164208_add_payment_system, so main contains
-- no half-built money feature. The design is preserved in the `feature/payments` branch.
--
-- Safety: it refuses to run if any financial row exists, so nothing can be lost silently.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Payment")
     OR EXISTS (SELECT 1 FROM "Payout")
     OR EXISTS (SELECT 1 FROM "LedgerEntry")
     OR EXISTS (SELECT 1 FROM "Refund")
     OR EXISTS (SELECT 1 FROM "Dispute") THEN
    RAISE EXCEPTION 'drop_payment_system aborted: financial rows exist; export them first';
  END IF;
END $$;

-- Tables (children before parents)
DROP TABLE IF EXISTS "Dispute";
DROP TABLE IF EXISTS "Refund";
DROP TABLE IF EXISTS "LedgerEntry";
DROP TABLE IF EXISTS "Payment";
DROP TABLE IF EXISTS "Payout";
DROP TABLE IF EXISTS "WebhookEvent";
DROP TABLE IF EXISTS "PlatformSettings";

-- Columns added to users
DROP INDEX IF EXISTS "users_stripeConnectId_key";
ALTER TABLE "users"
  DROP COLUMN IF EXISTS "kycVerified",
  DROP COLUMN IF EXISTS "kycVerifiedAt",
  DROP COLUMN IF EXISTS "stripeConnectId";

-- Enums
DROP TYPE IF EXISTS "DisputeStatus";
DROP TYPE IF EXISTS "RefundStatus";
DROP TYPE IF EXISTS "PayoutStatus";
DROP TYPE IF EXISTS "EscrowStatus";
DROP TYPE IF EXISTS "PaymentPurpose";
DROP TYPE IF EXISTS "PaymentStatus";
