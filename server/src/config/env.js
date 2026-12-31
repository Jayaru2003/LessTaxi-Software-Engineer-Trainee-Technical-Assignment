import 'dotenv/config';

// Stop at startup with a clear message instead of failing later on a request.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See server/.env.example.`);
  }
  return value;
}

function requiredSecret(name) {
  const value = required(name);
  if (value.length < 32) {
    throw new Error(`${name} must be at least 32 characters long.`);
  }
  return value;
}

function timeZone(name, fallback) {
  const value = process.env[name] || fallback;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
  } catch {
    throw new Error(`${name} must be a timezone name such as ${fallback}.`);
  }
  return value;
}

export const env = {
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  businessTimeZone: timeZone('BUSINESS_TIME_ZONE', 'Asia/Colombo'),
  jwtSecret: requiredSecret('JWT_SECRET'),
};
