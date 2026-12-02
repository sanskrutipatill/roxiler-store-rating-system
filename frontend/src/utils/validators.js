const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(value, label = 'Name') {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return `${label} is required`;
  }
  if (trimmed.length < 20) {
    return `${label} must be at least 20 characters (${trimmed.length}/20)`;
  }
  if (trimmed.length > 60) {
    return `${label} must not exceed 60 characters`;
  }
  return '';
}

export function validateEmail(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Email address is required';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address';
  }
  if (trimmed.length > 255) {
    return 'Email address must not exceed 255 characters';
  }
  return '';
}

export function validateAddress(value, label = 'Address') {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return `${label} is required`;
  }
  if (trimmed.length > 400) {
    return `${label} must not exceed 400 characters`;
  }
  return '';
}

export function getPasswordRuleStatus(password) {
  const val = String(password || '');
  return {
    minMaxLength: val.length >= 8 && val.length <= 16,
    hasUppercase: UPPERCASE_REGEX.test(val),
    hasSpecial: SPECIAL_CHAR_REGEX.test(val),
  };
}

export function validatePassword(value) {
  const val = String(value || '');
  if (!val) {
    return 'Password is required';
  }
  if (val.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (val.length > 16) {
    return 'Password must not exceed 16 characters';
  }
  if (!UPPERCASE_REGEX.test(val)) {
    return 'Password must include at least one uppercase letter';
  }
  if (!SPECIAL_CHAR_REGEX.test(val)) {
    return 'Password must include at least one special character';
  }
  return '';
}

export function validateRating(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be an integer between 1 and 5';
  }
  return '';
}
