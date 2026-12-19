/** The API the extension talks to. Set AUTOAPPLY_API_URL when building for production. */
export const API_BASE_URL = (process.env.AUTOAPPLY_API_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');
