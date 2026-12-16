import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuthStore from "../store/auth.js";
import useCartStore from "../store/cart.js";
import useModalStore from "../store/modal.js";

// Logs out and clears the cart. Clearing the cart matters: otherwise the
// old user's cart stays in localStorage and the next login merges it
// as if it were a guest cart.
export default function useLogout() {
  const navigate = useNavigate();

  return async () => {
    await useAuthStore.getState().logout();
    useCartStore.getState().clearCart();
    useModalStore.getState().closeModal();
    toast.success("Logged out");
    navigate("/");
  };
}
