import * as Yup from 'yup';

const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const indianPincodeRegex = /^[1-9]\d{5}$/;

export const signInSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Please enter your email or mobile number'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Please enter your password'),
});

export const signUpSchema = Yup.object({
  fullName: Yup.string()
    .trim()
    .min(2, 'Enter your full name')
    .required('Full name is required'),
  email: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .required('Email is required'),
  phone: Yup.string()
    .trim()
    .matches(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number')
    .required('Mobile number is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .required('Please create a password'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords do not match')
    .required('Please confirm your password'),
  storeName: Yup.string().trim().max(100, 'Store name is too long').optional(),
});

export const forgotPasswordRequestSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Please enter your registered email or mobile number'),
});

export const forgotPasswordResetSchema = Yup.object({
  code: Yup.string()
    .trim()
    .min(4, 'Enter the verification code sent to you')
    .required('Verification code is required'),
  newPassword: Yup.string()
    .min(8, 'New password must be at least 8 characters')
    .required('Please enter a new password'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords do not match')
    .required('Please confirm your new password'),
});

export const storeOnboardingSchema = Yup.object({
  ownerName: Yup.string().trim().min(2, 'Enter owner full name').required('Owner name is required'),
  storeName: Yup.string().trim().min(2, 'Enter your store name').required('Store name is required'),
  phone: Yup.string()
    .trim()
    .matches(indianPhoneRegex, 'Enter a valid 10-digit Indian mobile number')
    .required('Mobile number is required'),
  address: Yup.string().trim().min(8, 'Enter complete shop delivery address').required('Delivery address is required'),
  city: Yup.string().trim().min(2, 'Enter town or city').required('City is required'),
  pincode: Yup.string()
    .trim()
    .matches(indianPincodeRegex, 'Enter a valid 6-digit pincode')
    .required('Pincode is required'),
});

export const snackItemSchema = Yup.object({
  code: Yup.string().trim().min(2, 'Enter item code').required('Item code is required'),
  name: Yup.string().trim().min(2, 'Enter snack name').required('Snack name is required'),
  category: Yup.string()
    .oneOf(['sev', 'chawana_mix', 'tumtum_kurkure', 'chakri_gathiya', 'wafers'])
    .required('Select a snack category'),
  packWeightGrams: Yup.number()
    .oneOf([250, 500, 1000, 5000])
    .required('Select pack weight'),
  unitPriceInr: Yup.number()
    .typeError('Enter a valid price')
    .positive('Price must be greater than zero')
    .required('Wholesale rate is required'),
  availableStockKg: Yup.number()
    .typeError('Enter stock weight')
    .min(0, 'Stock cannot be negative')
    .required('Opening stock is required'),
  lowStockThresholdKg: Yup.number()
    .typeError('Enter alert limit')
    .min(1, 'Alert limit must be at least 1 kg')
    .required('Low stock limit is required'),
});

export const restockSchema = Yup.object({
  addKg: Yup.number()
    .typeError('Enter weight in kg')
    .positive('Weight must be greater than zero')
    .max(5000, 'Maximum 5,000 kg per batch')
    .required('Restock weight is required'),
});

export const checkoutOrderSchema = Yup.object({
  deliverySlot: Yup.string()
    .oneOf(['tomorrow_morning', 'afternoon_route', 'urgent'])
    .required('Select a delivery slot'),
  notes: Yup.string().max(240, 'Keep delivery note under 240 characters').optional(),
});
