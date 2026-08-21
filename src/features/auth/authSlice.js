import { createSlice } from "@reduxjs/toolkit";
import {
    clearStoredAuth,
    readStoredAuth,
    writeStoredAuth,
} from "./authStorage";

const storedAuth = readStoredAuth();

if (!storedAuth.token || !storedAuth.user) {
    clearStoredAuth();
}

const initialState = {
    user: storedAuth.user,
    token: storedAuth.token,
    isLoading: false,
    error: null,
};

const authSlice = createSlice({

    name: "auth",

    initialState,

    reducers: {

        loginStart(state) {
            state.isLoading = true;
            state.error = null;
        },

        loginSuccess(state, action) {

            state.isLoading = false;

            state.user = action.payload.user;

            state.token = action.payload.token;

            writeStoredAuth(action.payload);
        },

        loginFailure(state, action) {

            state.isLoading = false;

            state.error = action.payload;
        },

        logout(state) {

            state.user = null;

            state.token = null;

            clearStoredAuth();
        },
    },
});

export const {
    loginStart,
    loginSuccess,
    loginFailure,
    logout,
} = authSlice.actions;

export default authSlice.reducer;
