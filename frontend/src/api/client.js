import axios from "axios";

// One Axios instance for the whole app. Every page imports THIS instead of repeating backend address, changing it later means editing one line.
const api = axios.create({
  baseURL: "http://localhost:8000/api",
});


// REQUEST interceptor: runs before every request leaves the browser.
// It reads the saved login token and attaches it as the Authorization header,
// which is how Django knows who is asking.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// RESPONSE interceptor: runs after every response comes back.
// A 401 means the token is missing, wrong or expired, so we clear it and
// send the user to the login page.
api.interceptors.response.use(
  (response) => response, // success: pass it through untouched
  (error) => {
    const url = error.config?.url || "";
    const isLoginCall = url.includes("/auth/login/"); // wrong password is also a 401, so skip it
 
    if (error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      window.location.href = "/login";
    }
    return Promise.reject(error); // let the calling page handle other errors itself
  }
);
 
export default api;