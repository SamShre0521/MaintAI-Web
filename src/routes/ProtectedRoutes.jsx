import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const getDefaultAuthenticatedPath = (user) =>
    user?.role?.toLowerCase() === "manager" ? "/manager" : "/assistant";

export function PublicOnlyRoute() {
    const { token, user } = useSelector((state) => state.auth);

    if (token && user) {
        return <Navigate to={getDefaultAuthenticatedPath(user)} replace />;
    }

    return <Outlet />;
}

export function ProtectedRoute({ allowedRoles }) {
    const location = useLocation();
    const { token, user } = useSelector((state) => state.auth);

    if (!token || !user) {
        return <Navigate to="/" replace state={{ from: location }} />;
    }

    const role = user.role?.toLowerCase();
    const normalizedAllowedRoles = allowedRoles?.map((item) =>
        item.toLowerCase(),
    );

    if (normalizedAllowedRoles && !normalizedAllowedRoles.includes(role)) {
        return <Navigate to={getDefaultAuthenticatedPath(user)} replace />;
    }

    return <Outlet />;
}
