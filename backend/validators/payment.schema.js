import { z } from "zod";

// Name and email are taken from the logged-in user on the server, so the
// browser only has to send the delivery details.
export const checkoutSchema = z.object({
  shippingData: z.object({
    phoneNum: z.string().trim().min(6, "Phone number is required").max(20),
    address:  z.string().trim().min(1, "Address is required").max(200),
    city:     z.string().trim().min(1, "City is required").max(80),
  }),
});
