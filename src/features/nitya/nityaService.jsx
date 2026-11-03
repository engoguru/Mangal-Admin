// Nitya Mangal bookings are stored in the abhishek collection.
// All old /nitya/* endpoints are replaced by /abhishek/viewAll with typeOfAbhishek filter.
import axios from 'axios';
import { base_booking_url2 } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const TYPE = 'Nitya Prabhat Shri Mangal Abhishek';

const getAllNitya = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}`,
    config
  );
  return response.data;
};

const searchNitya = async (query) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewAll`, {
    ...config,
    params: { ...query, typeOfAbhishek: TYPE },
  });
  return response.data;
};

const deleteNitya = async (id) => {
  const response = await axios.delete(`${base_booking_url2}abhishek/delete/${id}`, config);
  return response.data;
};

const getSingleNitya = async (id) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewOne/${id}`, config);
  return response.data;
};

const nityaService = {
  getAllNitya,
  searchNitya,
  deleteNitya,
  getSingleNitya,
};

export default nityaService;
