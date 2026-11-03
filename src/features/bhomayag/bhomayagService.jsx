// Bhomayag bookings are stored in the abhishek collection.
// All old /bhomyag/* endpoints are replaced by /abhishek/viewAll with typeOfAbhishek filter.
import axios from 'axios';
import { base_booking_url2 } from '../../utils/base_url';
import { config } from '../../utils/axiosconfig';

const TYPE = 'Bhomyag';

const getAllBhomayag = async () => {
  const response = await axios.get(
    `${base_booking_url2}abhishek/viewAll?typeOfAbhishek=${encodeURIComponent(TYPE)}`,
    config
  );
  return response.data;
};

const searchBhomayag = async (query) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewAll`, {
    ...config,
    params: { ...query, typeOfAbhishek: TYPE },
  });
  return response.data;
};

const deleteBhomyag = async (id) => {
  const response = await axios.delete(`${base_booking_url2}abhishek/delete/${id}`, config);
  return response.data;
};

const getSingleBhomayag = async (id) => {
  const response = await axios.get(`${base_booking_url2}abhishek/viewOne/${id}`, config);
  return response.data;
};

const bhomayagService = {
  getAllBhomayag,
  searchBhomayag,
  deleteBhomyag,
  getSingleBhomayag,
};

export default bhomayagService;
