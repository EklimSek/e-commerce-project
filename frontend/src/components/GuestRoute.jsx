import useAuthStore from "../store/auth.js";
import { Navigate, useLocation } from "react-router-dom";

const GuestRoute = ({ children }) => {
  const location = useLocation();
  const destination = location.state?.from?.pathname || "/shop";
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  if (isLoggedIn) {
    return <Navigate to={destination} replace/>;
  }

  return children;
};

export default GuestRoute;
