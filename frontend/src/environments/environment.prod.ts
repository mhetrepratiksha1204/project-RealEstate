/**
 * The hosted API (the backend folder, deployed on Render with Docker; see render.yaml). If its address changes,
 * change it here and in vercel.json (Content-Security-Policy). Use https, with no slash at the end.
 */
export const environment = { production: true, apiBase: 'https://project-realestate-api-sr5n.onrender.com' };
