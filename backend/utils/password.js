const crypto = require('crypto');

/**
 * Hash a password using Node's scrypt with a random salt.
 * @param {string} password 
 * @returns {{ hash: string, salt: string }}
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password || '', salt, 64).toString('hex');
  return { hash, salt };
}

/**
 * Verify a password against stored scrypt hash and salt.
 * @param {string} password 
 * @param {string} storedHash 
 * @param {string} storedSalt 
 * @returns {boolean}
 */
function verifyPassword(password, storedHash, storedSalt) {
  try {
    if (!storedHash || !storedSalt) return false;
    const key = crypto.scryptSync(password || '', storedSalt, 64);
    const storedKey = Buffer.from(storedHash, 'hex');
    if (key.length !== storedKey.length) {
      return false;
    }
    return crypto.timingSafeEqual(key, storedKey);
  } catch (err) {
    return false;
  }
}

/**
 * Generate a random opaque token.
 * @returns {string}
 */
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Compute SHA-256 hash of a session token for secure storage.
 * @param {string} token 
 * @returns {string}
 */
function hashToken(token) {
  if (!token || typeof token !== 'string') return '';
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateToken,
  hashToken
};
