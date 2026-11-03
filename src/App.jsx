
import { Toaster } from 'react-hot-toast'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
// import { OpenRoute } from './routing/OpenRoutes'
import Login from './pages/Login'
// import { PrivateRoute } from './routing/PrivateRoute'
import MainLayout from './components/MainLayout'
import Contact from './pages/contactform/Contact'
import Abhishek from './pages/abhishek/Abhishek'
import Admins from './pages/users/Admins'
import Dashboard from './pages/dashboard/Dashboard'
import ActivityLog from './pages/activity/ActivityLog'
import ContentManager from './pages/content/ContentManager'
import GalleryManager from './pages/content/GalleryManager'
import { SuperAdminRoute } from './routing/SuperAdminRoute'
import { ThemeProvider } from '@mui/material/styles'
import muiTheme from './theme/muiTheme'
import BookingDashboard from './pages/booking/BookingDashboard'
import Donate from './pages/abhishek/Donate'
import Prasad from './pages/prasad/Prasad'
import BookingReport from './pages/booking/BookingReport'
import AddLink from './pages/live/AddLink'
import Links from './pages/live/Links'
import UserwiseReport from './pages/booking/UserwiseReport'
import ScannerMain from './pages/ticketScanner/ScannerMain'
import { PrivateRoute } from './routing/PrivateRoute'

// [route, ritual name saved by the backend, page title]
const RITUAL_PAGES = [
  ['panchamrit--registration', 'Panchamrit Abhishek', 'Panchamrit Abhishek'],
  ['hawanatmak--registration', 'Hawanatmak Shanti', 'Hawanatmak Shanti'],
  ['nitya--mangal--registration', 'Nitya Prabhat Shri Mangal Abhishek', 'Nitya Mangal Abhishek'],
  ['special--registration', 'Independent Special Abhishek', 'Special Abhishek'],
  ['bhomayag--registration', 'Bhomyag', 'Bhomyag'],
  ['laghu-bhaum-yag--registration', 'laghu bhaum yog', 'Laghu Bhaum Yag'],
  ['maha-bhaum-yag--registration', 'maha bhaum yag', 'Maha Bhaum Yag'],
  ['darshan--booking', 'Sugam Darshan', 'Sugam Darshan'],
]

function App() {

  return (
    <ThemeProvider theme={muiTheme}>
      <Toaster />
      <BrowserRouter>
        <Routes> 
          <Route
            path="/"
            element={
              //<OpenRoute>
                <Login />
              //</OpenRoute>
            }
          />
          <Route
            path="/admin"
            element={
          <PrivateRoute>
            {/* <PrivateRoute */}
                <MainLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path='contact-query' element={<Contact/>} />
            {/* Website content */}
            <Route path='content/seva' element={<ContentManager key='seva' type='seva' />} />
            <Route path='content/events' element={<ContentManager key='events' type='events' />} />
            <Route path='content/blog' element={<ContentManager key='blog' type='blog' />} />
            <Route path='content/gallery' element={<GalleryManager />} />
            {/* Super admin only */}
            <Route path='admins' element={<SuperAdminRoute><Admins /></SuperAdminRoute>} />
            <Route path='add-admins' element={<SuperAdminRoute><Admins openAdd /></SuperAdminRoute>} />
            <Route path='activity-log' element={<SuperAdminRoute><ActivityLog /></SuperAdminRoute>} />
            {/* All rituals live in the abhishek collection; each page is the same list filtered by type */}
            <Route path={`abhishek--registration`} element={<Abhishek key='all' />} />
            {RITUAL_PAGES.map(([path, type, title]) => (
              <Route key={path} path={path} element={<Abhishek key={path} fixedType={type} title={title} />} />
            ))}
            <Route path='donate' element={<Donate />} />
            <Route path={`temple-booking`} element={<BookingDashboard />} />
            <Route path='offline-prasad' element={<Prasad />} />
             
             <Route path="scan-ticket" element={<ScannerMain/>}/>

            <Route path='booking-report' element={<BookingReport />} />
            <Route path='user-wise-report' element={<UserwiseReport />} />
            <Route path='add-live-link' element={<AddLink />} />
            <Route path='link-list' element={<Links />} />

          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
