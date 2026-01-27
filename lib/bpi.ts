import axios from "axios";
import { message } from "antd";

// const BASE_URL = "http://127.0.0.1:1336/api";
const BASE_URL = "http://172.30.0.200:1337/api";

// 💥 Full-access token (use only for secure admin dashboards)
const ADMIN_TOKEN =
  "9a2f5bdac92f751fab9acf3590c535de7936c44b2bd199599aeec837ebdd169801bed114973bddef62cda0763a186d820e95e60f0c3fc01490cd25340726411fc731912c4307b8c70a9212dfecf680945ff58b32cbb5ea1e2392c27d023dfe4fe56d53363394ec0e6ce3eedc79fb9683ececd6e3f30480a2655c6f1e3e266bdc";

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
