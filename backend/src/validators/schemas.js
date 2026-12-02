const { z } = require('zod');

const ROLES = ['SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER'];

const nameSchema = z
  .string({ required_error: 'Name is required' })
  .trim()
  .min(20, 'Name must be at least 20 characters long')
  .max(60, 'Name must not exceed 60 characters');

const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address')
  .max(255, 'Email must not exceed 255 characters');

const userAddressSchema = z
  .string({ required_error: 'Address is required' })
  .trim()
  .min(1, 'Address is required')
  .max(400, 'Address must not exceed 400 characters');

const storeAddressSchema = z
  .string({ required_error: 'Store address is required' })
  .trim()
  .min(1, 'Store address is required')
  .max(400, 'Address must not exceed 400 characters');

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .max(16, 'Password must not exceed 16 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(
    /[^A-Za-z0-9\s]/,
    'Password must contain at least one special character'
  );

const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: userAddressSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Current password is required' })
      .min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: userAddressSchema,
  password: passwordSchema,
  role: z.enum(ROLES, {
    errorMap: () => ({
      message: 'Role must be SYSTEM_ADMIN, NORMAL_USER, or STORE_OWNER',
    }),
  }),
});

const createStoreSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: storeAddressSchema,
  ownerId: z.coerce
    .number({ invalid_type_error: 'Valid store owner is required' })
    .int('Valid store owner is required')
    .positive('Valid store owner is required'),
});

const ratingSchema = z.object({
  rating: z
    .number({ invalid_type_error: 'Rating must be an integer between 1 and 5' })
    .int('Rating must be a whole number between 1 and 5')
    .min(1, 'Rating must be at least 1')
    .max(5, 'Rating must not exceed 5'),
});

module.exports = {
  ROLES,
  registerSchema,
  loginSchema,
  changePasswordSchema,
  createUserSchema,
  createStoreSchema,
  ratingSchema,
};
