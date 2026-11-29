import { Routes, Route } from "react-router-dom";
import DocumentSubmissionsPage from "../pages/DocumentSubmissionsPage";
import KnowledgeBasePage from "../pages/KnowledgeBasePage";
import InviteUserPage from "../pages/InviteUserPage";
import PasswordResetPage from "../pages/PasswordResetPage";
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
                <Route path="/forgot-password" element={<PasswordResetPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
                <Route
                    path="/assistant"
                    element={<AssistantChatPage/>}
                />
                <Route path="/documents" element={<DocumentSubmissionsPage />} />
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
                <Route path="/manager/feedback" element={<ManagerFeedbackListPage key="all" status="all" />} />
                <Route path="/manager/pending" element={<ManagerFeedbackListPage key="pending" status="pending" />} />
                <Route path="/manager/approved" element={<ManagerFeedbackListPage key="approved" status="approved" />} />
                <Route path="/manager/knowledge-base" element={<KnowledgeBasePage />} />
                <Route path="/manager/invite" element={<InviteUserPage />} />
                <Route path="/manager/upload-machine" element={<UploadMachinePage />} />
            </Route>

        </Routes>

    );

}
