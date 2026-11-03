// Special Abhishek bookings are stored in the abhishek collection.
// All old /special/* endpoints are replaced by /abhishek/viewAll with typeOfAbhishek filter.
import axios from 'axios';
import { base_booking_url2 } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const TYPE = 'Independent Special Abhishek';

const getAllSpecial = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}`,
    config
  );
  return response.data;
};

const searchSpecial = async (query) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewAll`, {
    ...config,
    params: { ...query, typeOfAbhishek: TYPE },
  });
  return response.data;
};

const deleteSpecial = async (id) => {
  const response = await axios.delete(`${base_booking_url2}abhishek/delete/${id}`, config);
  return response.data;
};

const getSingleSpecial = async (id) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewOne/${id}`, config);
  return response.data;
};

const specialService = {
  getAllSpecial,
  searchSpecial,
  deleteSpecial,
  getSingleSpecial,
};

export default specialService;
