import { Navigate } from "react-router-dom";
import PropTypes from "prop-types";
import { isSuperAdmin } from "../utils/auth";

// Screens only a super admin may open (the API enforces this too)
export const SuperAdminRoute = ({ children }) =>
  isSuperAdmin() ? children : <Navigate to="/admin" replace />;

SuperAdminRoute.propTypes = { children: PropTypes.node };
