import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  pendingFeedbacks: [],
  approvedFeedbacks: [],
  rejectedFeedbacks: [],
  isLoading: false,
  error: null,
  listLoading: {
    pending: false,
    approved: false,
    rejected: false,
  },
  listErrors: {
    pending: null,
    approved: null,
    rejected: null,
  },
  currentFeedback: null,
  reviewLoading: false,
  reviewError: null,
};

const feedbackKeyByStatus = {
  pending: "pendingFeedbacks",
  approved: "approvedFeedbacks",
  rejected: "rejectedFeedbacks",
};

const managerSlice = createSlice({
  name: "manager",
  initialState,
  reducers: {
    managerStart(state) {
      state.isLoading = true;
      state.error = null;
    },

    managerSuccess(state, action) {
      state.isLoading = false;
      state.pendingFeedbacks = action.payload.pendingFeedbacks;
      state.approvedFeedbacks = action.payload.approvedFeedbacks;
      if (action.payload.rejectedFeedbacks) {
        state.rejectedFeedbacks = action.payload.rejectedFeedbacks;
      }
    },

    managerFailure(state, action) {
      state.isLoading = false;
      state.error = action.payload;
    },
    managerListStart(state, action) {
      state.listLoading[action.payload] = true;
      state.listErrors[action.payload] = null;
    },
    managerListSuccess(state, action) {
      const { status, feedbacks } = action.payload;
      state[feedbackKeyByStatus[status]] = feedbacks;
      state.listLoading[status] = false;
      state.listErrors[status] = null;
    },
    managerListFailure(state, action) {
      const { status, error } = action.payload;
      state.listLoading[status] = false;
      state.listErrors[status] = error;
    },
    managerReviewStart(state) {
      state.reviewLoading = true;
      state.reviewError = null;
      state.currentFeedback = null;
    },
    managerReviewSuccess(state, action) {
      state.reviewLoading = false;
      state.reviewError = null;
      state.currentFeedback = action.payload;
    },
    managerReviewFailure(state, action) {
      state.reviewLoading = false;
      state.reviewError = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase("auth/logout", () => ({ ...initialState }));
  },
});

export const {
  managerStart,
  managerSuccess,
  managerFailure,
  managerListStart,
  managerListSuccess,
  managerListFailure,
  managerReviewStart,
  managerReviewSuccess,
  managerReviewFailure,
} = managerSlice.actions;

export default managerSlice.reducer;
