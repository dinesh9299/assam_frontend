import axios from "axios";
import { message } from "antd";

// const BASE_URL = "http://127.0.0.1:1336/api";
const BASE_URL = "http://172.30.0.200:1337/api";

// 💥 Full-access token (use only for secure admin dashboards)
// const ADMIN_TOKEN =
//   "9f622acd2035e3ae704d2fc4914a52e6beba7442dfcef490c38c44763b53e3eb0416d4fbbc28c320837048ed71544f0a306b65fede220fac91523263d4ff43f753ca5bd4bbc9440615c07256cec588cd54b0fb859f7186e79e9e97b9a80dc4f330bcf699b86fbd7b19de3452c1a2827cf492ee80ecd1b3d8b57517cc46e03d58";

// const ADMIN_TOKEN =
//   "9f622acd2035e3ae704d2fc4914a52e6beba7442dfcef490c38c44763b53e3eb0416d4fbbc28c320837048ed71544f0a306b65fede220fac91523263d4ff43f753ca5bd4bbc9440615c07256cec588cd54b0fb859f7186e79e9e97b9a80dc4f330bcf699b86fbd7b19de3452c1a2827cf492ee80ecd1b3d8b57517cc46e03d58";

const ADMIN_TOKEN =
  "23c61f690c5da9373bcfcb393c7a2823c2b165c308ab5b3944834f4e16c32cc0edeef4e32e03fddc9a3025a672b0a275d0f5c06583d129a97515025516fac48f09953956e6b110eb7267be0e9e83a3c0ae925983f45e0509e1dcffd19ee7652eb1498bee7d0df17e096df5aeff80110478047b3186fcc65125123271ae8bd40b";

// ✅ Create Axios instance
const bpi = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    Authorization: `Bearer ${ADMIN_TOKEN}`, // 🔒 Always use admin token
  },
});

// ✅ Global error handler
bpi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      message.error("Unauthorized access — check your admin token.");
    } else if (error.code === "ECONNABORTED") {
      message.error("Request timed out.");
    } else if (error.message === "Network Error") {
      message.error("Network connection issue.");
    } else if (error.response?.status === 403) {
      message.error("Forbidden — your token lacks access rights.");
    }
    return Promise.reject(error);
  },
);

export default bpi;
