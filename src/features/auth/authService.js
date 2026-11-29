import apiClient from "../../api/apiClient.js";

export const login = async (email, password) => {

    const response = await apiClient.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
    });

    return response.data;
};
export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export async function signup({ name, email, password, invitationToken }) {
    const response = await apiClient.post("/auth/signup", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        invitationToken: invitationToken.trim(),
    });
    return response.data;
}

export async function createInvitation(email, role) {
    const response = await apiClient.post("/auth/invitations", {
        email: email.trim().toLowerCase(),
        role,
    });
    return response.data;
}

export async function requestPasswordReset(email) {
    await apiClient.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
    });
}

export async function resetPassword(token, newPassword) {
    await apiClient.post("/auth/reset-password", { token, newPassword });
}
