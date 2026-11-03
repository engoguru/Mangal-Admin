import axios from 'axios';
import { base_booking_url2, } from '../../utils/base_url';

// was an undefined `base_url` — every call below threw a ReferenceError
const base_url = base_booking_url2.replace(/\/$/, "");
import { config } from '../../utils/axiosconfig';

const getAllAbhishek = async (
  page,
  limit,
  search,
  typeOfAbhishek
) => {
  base_booking_url2
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?page=${page}&limit=${limit}&search=${search}&typeOfAbhishek=${typeOfAbhishek}`,
    config
  );

  return response.data;
};

const getTotalBookings = async () => {
  const response = await axios.get(`${base_url}/abhishek/viewAll`, { ...config, params: { page: 1, limit: 1 } });
  return response.data;
};
  
const searchAbhishek = async (query) => {
  const response = await axios.get(`${base_url}/abhishek/viewAll`, { ...config, params: query });
  return response.data;
};

const deleteAbhishek = async (id) => {
  const response = await axios.delete(`${base_url}/abhishek/delete/${id}`, config);
  return response.data;
};

const getSingleAbhishek = async (id) => {
  const response = await axios.get(`${base_url}/abhishek/viewOne/${id}`, config);
  return response.data;
};
  
const abhishekService = {
  getAllAbhishek,
  searchAbhishek,
  deleteAbhishek,
  getSingleAbhishek,
  getTotalBookings
};
  
export default abhishekService;