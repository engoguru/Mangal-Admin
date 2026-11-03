import axios from 'axios';
import { base_booking_url2,  } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const base_url = base_booking_url2.replace(/\/$/, "");

// const getAllDonate = async () => {
//   // base_booking_url2
//   const response = await axios.get(`${base_booking_url2}donate/all`, config);
//   return response.data;
// };
const getAllDonate = async ({ page = 1, limit = 10, search = "" }) => {
  const response = await axios.get(
    `${base_booking_url2}donate/all?page=${page}&limit=${limit}&search=${search}`,
    config
  );

  return response.data;
};
  
const searchDonate = async (query) => {
  const response = await axios.get(`${base_url}/donate/all`, { ...config, params: query });
  return response.data;
};

const deleteDonate = async (id) => {
  const response = await axios.delete(`${base_booking_url2}donate/delete/${id}`, config);
  return response.data;
};

const getSingleDonate = async (id) => {
  // There is no single-donation endpoint: look it up in the list
  const response = await axios.get(`${base_url}/donate/all`, { ...config, params: { search: id, limit: 1 } });
  return response.data;
};
  
const donateService = {
  getAllDonate,
  searchDonate,
  deleteDonate,
  getSingleDonate
};
  
export default donateService;