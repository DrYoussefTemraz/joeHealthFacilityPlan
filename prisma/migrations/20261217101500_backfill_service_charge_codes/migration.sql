-- Give every service a shareable charge code. Existing source tariff codes are
-- kept; blank charge codes receive the generated CHG-<service code> value.
UPDATE "ServiceTemplate"
SET "chargeCode" = 'CHG-' || "id"
WHERE "chargeCode" IS NULL OR "chargeCode" = '';
