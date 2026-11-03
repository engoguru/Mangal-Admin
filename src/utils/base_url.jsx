// export const base_url = "http://localhost:8348/api/v1";
// export const base_url = "https://backend.mangalagrahmandir.in/api/v1";
// export const base_booking_url = "https://api.mangalagrahmandir.in/api/v1";



// export const base_booking_url2 = "http://localhost:5000/api/";
// Set VITE_API_URL (e.g. in .env.local: VITE_API_URL=http://localhost:5000/api/) to use another backend
export const base_booking_url2 = import.meta.env.VITE_API_URL || "https://mangal-backend-05fz.onrender.com/api/";
//  export const base_booking_url2 ="https://7bcd-116-75-246-23.ngrok-free.app/api/"