import { z } from 'zod';

export const indexProductSchema = z.object({
  id:           z.string().min(1),
  name:         z.string().min(1),
  description:  z.string().default(''),
  category:     z.string().min(1),
  subCategory:  z.string().min(1),
  sellerId:     z.string().min(1),
  sellerName:   z.string().min(1),
  location:     z.string().min(1),
  pincode:      z.string().min(1),
  lat:          z.number(),
  lng:          z.number(),
  shipsTo:      z.string().min(1),
  price:        z.number().int().positive(),
  originalPrice: z.number().int().positive().optional(),
  unit:         z.string().min(1),
  isVerified:   z.boolean(),
  isHandmade:   z.boolean(),
  status:       z.string().min(1),
  rating:       z.number(),
  images:       z.array(z.string()).default([]),
});

export const indexSellerSchema = z.object({
  id:            z.string().min(1),
  name:          z.string().min(1),
  type:          z.string().min(1),
  description:   z.string().optional(),
  location:      z.string().min(1),
  pincode:       z.string().min(1),
  lat:           z.number(),
  lng:           z.number(),
  deliveryZones: z.array(z.string()),
  verified:      z.boolean(),
});
