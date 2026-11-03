// Panchamrit bookings are stored in the abhishek collection.
// All old /panchamrit/* endpoints are replaced by /abhishek/viewAll with typeOfAbhishek filter.
import axios from 'axios';
import { base_booking_url2 } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const TYPE = 'Panchamrit Abhishek';

const getAllPanchamrit = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}`,
    config
  );
  return response.data;
};

const searchPanchamrit = async (query) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewAll`, {
    ...config,
    params: { ...query, typeOfAbhishek: TYPE },
  });
  return response.data;
};

const deletePanchamrit = async (id) => {
  const response = await axios.delete(`${base_booking_url2}abhishek/delete/${id}`, config);
  return response.data;
};

const getSinglePanchamrit = async (id) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewOne/${id}`, config);
  return response.data;
};

const panchamritService = {
  getAllPanchamrit,
  searchPanchamrit,
  deletePanchamrit,
  getSinglePanchamrit,
};

export default panchamritService;
