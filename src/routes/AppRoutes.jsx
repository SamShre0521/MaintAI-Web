import { Routes, Route } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import ManagerDashboardPage from "../pages/ManagerDashboardPage";
import AssistantChatPage from "../pages/AssistantChatPage";
import ManagerReviewPage from "../pages/ManagerReviewPage";
import { ProtectedRoute, PublicOnlyRoute } from "./ProtectedRoutes";


export default function AppRoutes(){

    return(

        <Routes>

            <Route element={<PublicOnlyRoute />}>
                <Route
                    path="/"
                    element={<LoginPage/>}
                />
            </Route>

            <Route element={<ProtectedRoute />}>
                <Route
                    path="/assistant"
                    element={<AssistantChatPage/>}
                />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["manager"]} />}>
                <Route
                    path="/manager"
                    element={<ManagerDashboardPage/>}
                />
                <Route path="/manager/review/:feedbackId" element={<ManagerReviewPage />} />
            </Route>

        </Routes>

    );

}
