ALTER TABLE "InvoiceItem" ADD COLUMN "productId" TEXT;
ALTER TABLE "RecurringInvoice" ADD COLUMN "items" JSONB;
CREATE INDEX "InvoiceItem_productId_idx" ON "InvoiceItem"("productId");
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
