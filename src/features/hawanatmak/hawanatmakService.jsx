// Hawanatmak bookings are stored in the abhishek collection.
// All old /hawanatmak/* endpoints are replaced by /abhishek/viewAll with typeOfAbhishek filter.
import axios from 'axios';
import { base_booking_url2 } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const TYPE = 'Hawanatmak Shanti';

const getAllHwanatmak = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}`,
    config
  );
  return response.data;
};

const searchHwanatmak = async (query) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewAll`, {
    ...config,
    params: { ...query, typeOfAbhishek: TYPE },
  });
  return response.data;
};

const getTotalBookings = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}&page=1&limit=1`,
    config
  );
  return response.data;
};

const deleteHwanatmak = async (id) => {
  const response = await axios.delete(`${base_booking_url2}abhishek/delete/${id}`, config);
  return response.data;
};

const getSingleHwanatmak = async (id) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewOne/${id}`, config);
  return response.data;
};

const hawanatmakService = {
  getAllHwanatmak,
  searchHwanatmak,
  deleteHwanatmak,
  getSingleHwanatmak,
  getTotalBookings,
};

export default hawanatmakService;
