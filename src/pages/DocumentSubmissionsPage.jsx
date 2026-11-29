import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { RefreshCw } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import { EmptyState, ErrorState, LoadingState } from "../components/common/AsyncState";
import AttachmentCard from "../features/attachments/AttachmentCard";
import {
  getDocumentSubmissions,
  normalizeAttachments,
  reviewDocument,
  submitDocument,
} from "../features/attachments/attachmentService";
import { isRoleAllowed } from "../routes/routeAccess";
import "./document-submissions.css";

const apiError = (error, fallback) =>
  error.response?.data?.message || error.response?.data?.error || fallback;

function personName(person) {
  if (person && typeof person === "object") return person.name ?? person.email ?? "Unavailable";
  return person ?? "Unavailable";
}

export default function DocumentSubmissionsPage() {
  const role = useSelector((state) => state.auth.user?.role);
  const isManager = isRoleAllowed(role, ["manager"]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [action, setAction] = useState(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);
  const loadRequest = useRef(null);
  const savingRequest = useRef(false);

  const loadDocuments = useCallback(() => {
    loadRequest.current?.abort();
    const request = new AbortController();
    loadRequest.current = request;

    return getDocumentSubmissions(request.signal)
      .then((result) => {
        if (!request.signal.aborted) {
          setDocuments(result);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) setLoadError(apiError(error, "Could not load documents."));
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    void loadDocuments();
    function refreshWhenVisible() {
      if (document.visibilityState === "visible" && !savingRequest.current) {
        void loadDocuments();
      }
    }

    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      loadRequest.current?.abort();
    };
  }, [loadDocuments]);

  function refreshDocuments() {
    setLoading(true);
    setLoadError("");
    return loadDocuments();
  }

  const handleProcessingChange = useCallback((id, processing) => {
    setDocuments((current) => current.map((document) => (
      String(document.id ?? document._id) === id ? { ...document, ...processing } : document
    )));
  }, []);

  function openAction(document, id, kind) {
    setActionError("");
    setAction({ id, kind });
    setText(kind === "submit" ? document.documentTitle ?? "" : "");
    dialog.current.showModal();
  }

  async function confirmAction(event) {
    event.preventDefault();
    if (!action || savingRequest.current) return;

    savingRequest.current = true;
    setSaving(true);
    dialog.current.close();

    try {
      if (action.kind === "submit") {
        await submitDocument(action.id, text);
      } else {
        await reviewDocument(action.id, action.kind, text);
      }
    } catch (error) {
      setActionError(apiError(error, "Could not save the document decision."));
    } finally {
      if (dialog.current) {
        await refreshDocuments();
        if (dialog.current) setSaving(false);
      }
      savingRequest.current = false;
    }
  }

  const submitting = action?.kind === "submit";

  return (
    <AppLayout pageClassName="page--scrollable">
      <section className="document-submissions">
        <header>
          <h1>Document submissions</h1>
          <button className="document-button" type="button" disabled={loading || saving} onClick={refreshDocuments}>
            <RefreshCw size={16} /> Refresh
          </button>
        </header>
        <p>{isManager
          ? "Review processed files submitted for your company."
          : "Upload files in chat for the selected machine. Submit them here after processing to share them with your company."}</p>
        {saving && <LoadingState>Saving document decision…</LoadingState>}
        {actionError && <ErrorState>{actionError}</ErrorState>}
        {loadError && <ErrorState>{loadError}</ErrorState>}
        {loading && <LoadingState>Loading documents…</LoadingState>}
        {!loading && !loadError && documents.length === 0 && <EmptyState>No documents yet.</EmptyState>}
        {!loadError && documents.map((document) => {
          const [attachment] = normalizeAttachments([document]);
          const { id, processingStatus, processingError, knowledgeStatus } = attachment;
          const ready = Boolean(id) && processingStatus === "completed";
          const canSubmit = ready && !isManager && ["temporary", "rejected"].includes(knowledgeStatus);
          const canReview = ready && isManager && knowledgeStatus === "pending_approval";
          return (
            <article className="document-submission" key={id}>
              <h2>{document.documentTitle || attachment.originalName || "Document"}</h2>
              <AttachmentCard
                key={JSON.stringify([processingStatus, processingError, knowledgeStatus])}
                attachment={attachment}
                onProcessingChange={handleProcessingChange}
              />
              <div className="document-submission-details">
                <span>Uploaded by {personName(document.uploadedBy)}</span>
                {document.createdAt && <span>Uploaded {new Date(document.createdAt).toLocaleString()}</span>}
                {document.reviewedBy != null && <span>Reviewed by {personName(document.reviewedBy)}</span>}
                {document.reviewedAt && <span>Reviewed {new Date(document.reviewedAt).toLocaleString()}</span>}
                {document.reviewComment && <span>Review comment: {document.reviewComment}</span>}
              </div>
              {canSubmit && (
                <button className="document-button" type="button" disabled={saving || loading} onClick={() => openAction(document, id, "submit")}>
                  {knowledgeStatus === "rejected" ? "Resubmit for approval" : "Submit for approval"}
                </button>
              )}
              {canReview && (
                <div className="document-actions">
                  <button className="document-button" type="button" disabled={saving || loading} onClick={() => openAction(document, id, "approved")}>Approve</button>
                  <button className="document-button" type="button" disabled={saving || loading} onClick={() => openAction(document, id, "rejected")}>Reject</button>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <dialog ref={dialog} className="document-dialog" aria-labelledby="document-dialog-title">
        <form onSubmit={confirmAction}>
          <h2 id="document-dialog-title">{submitting ? "Submit for approval" : action?.kind === "approved" ? "Approve document?" : "Reject document?"}</h2>
          <label>
            {submitting ? "Document title (optional)" : "Review comment (optional)"}
            <textarea value={text} maxLength={submitting ? 200 : 2000} rows={submitting ? 2 : 4} onChange={(event) => setText(event.target.value)} />
          </label>
          <div className="document-actions">
            <button className="document-button" type="button" onClick={() => dialog.current.close()}>Cancel</button>
            <button className="document-button" type="submit">Confirm</button>
          </div>
        </form>
      </dialog>
    </AppLayout>
  );
}
