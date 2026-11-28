/**
 * Sends a consistent JSON success envelope across all REST endpoints.
 */
function sendSuccess(res, statusCode, message, data = null) {
  const payload = {
    success: true,
    message,
  };
  if (data !== null) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
};
