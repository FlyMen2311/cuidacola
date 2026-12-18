-- A payment keeps its booking (spec 022, FR-011): deleting a booking with a payment is refused instead of taking the payment.
ALTER TABLE "payment" DROP CONSTRAINT "payment_booking_id_booking_id_fk";
--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;