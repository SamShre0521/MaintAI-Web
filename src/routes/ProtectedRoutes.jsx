import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { getDefaultAuthenticatedPath, isRoleAllowed } from "./routeAccess.js";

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

    if (!isRoleAllowed(user.role, allowedRoles)) {
        return <Navigate to={getDefaultAuthenticatedPath(user)} replace />;
    }

    return <Outlet />;
}
