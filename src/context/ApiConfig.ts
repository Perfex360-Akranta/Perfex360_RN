import { api ,authApi } from '../services/axios/axiosInstance';

let apiIp = '192.168.0.2';
let apiPort = '9090';
let apiApp = '';




export const setApiConfig = (ip: string, port: string, app: string) => {
  apiIp = ip;
  apiPort = port;
  apiApp = app?.trim() ?? '';

   const newUrl = getApiUrl();

  console.log('API CONFIG UPDATED:', newUrl);

  api.defaults.baseURL = newUrl;
  authApi.defaults.baseURL = newUrl;


};

export const getApiUrl = () => {
  const appPath = apiApp ? `/${apiApp}` : '';
  return `http://${apiIp}:${apiPort}${appPath}/api`;
};