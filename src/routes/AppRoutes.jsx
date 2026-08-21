import { Routes, Route } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import ManagerDashboardPage from "../pages/ManagerDashboardPage";
import AssistantChatPage from "../pages/AssistantChatPage";
import ManagerReviewPage from "../pages/ManagerReviewPage";
import ManagerFeedbackListPage from "../pages/ManagerFeedbackListPage";
import UploadMachinePage from "../pages/UploadMachinePage";
import FeedbackDetailsPage from "../pages/FeedbackDetailsPage";
import NotificationsPage from "../pages/NotificationsPage";
import NotificationDetailsPage from "../pages/NotificationDetailsPage";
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
                <Route path="/feedback/session/:sessionId" element={<FeedbackDetailsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/notifications/unavailable" element={<NotificationDetailsPage unavailable />} />
                <Route path="/notifications/:notificationId" element={<NotificationDetailsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["manager"]} />}>
                <Route
                    path="/manager"
                    element={<ManagerDashboardPage/>}
                />
                <Route path="/manager/review/:feedbackId" element={<ManagerReviewPage />} />
                <Route path="/manager/pending" element={<ManagerFeedbackListPage status="pending" />} />
                <Route path="/manager/approved" element={<ManagerFeedbackListPage status="approved" />} />
                <Route path="/manager/upload-machine" element={<UploadMachinePage />} />
            </Route>

        </Routes>

    );

}
