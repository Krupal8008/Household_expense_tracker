
import axios from "axios";

// Backend API address.
// VITE_API_BASE_URL can override this for deployment.
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Shared promise prevents multiple simultaneous 401 responses
// from sending multiple refresh requests.
let refreshPromise = null;


// REQUEST INTERCEPTOR
// Runs before every API request.
api.interceptors.request.use((config) => {

  const token = localStorage.getItem("access");

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});


// RESPONSE INTERCEPTOR
// Runs after Django responds.
api.interceptors.response.use(

  // Successful response: return normally.
  (response) => response,

  async (error) => {

    const originalRequest = error.config;
    const url = originalRequest?.url || "";

    // Don't attempt refresh for login/register/refresh requests.
    const isAuthRequest =
      url.includes("/auth/login/") ||
      url.includes("/auth/register/") ||
      url.includes("/auth/refresh/");

    // Only handle 401 responses.
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem("refresh");

    // No refresh token means the session cannot be restored.
    if (!refreshToken) {

      localStorage.removeItem("access");
      localStorage.removeItem("refresh");

      window.location.href = "/login";

      return Promise.reject(error);
    }

    // Prevent this request from being retried repeatedly.
    originalRequest._retry = true;

    try {

      // If another request is already refreshing,
      // wait for that same refresh request.
      if (!refreshPromise) {

        refreshPromise = axios
          .post(`${API_BASE_URL}/auth/refresh/`, {
            refresh: refreshToken,
          })

          .then((response) => {

            const newAccessToken = response.data.access;

            localStorage.setItem(
              "access",
              newAccessToken
            );

            // SimpleJWT may also return a new refresh token
            // when token rotation is enabled.
            if (response.data.refresh) {
              localStorage.setItem(
                "refresh",
                response.data.refresh
              );
            }

            return newAccessToken;
          })

          .finally(() => {
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      // Attach new token to the original request.
      originalRequest.headers =
        originalRequest.headers || {};

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      // Retry the failed request.
      return api(originalRequest);

    } catch (refreshError) {

      // Refresh token is expired or invalid.
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");

      window.location.href = "/login";

      return Promise.reject(refreshError);
    }
  }
);

export default api;
