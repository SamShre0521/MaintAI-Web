import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import { EmptyState, ErrorState, LoadingState } from "../components/common/AsyncState";
import AttachmentCard from "../features/attachments/AttachmentCard";
import { normalizeAttachments } from "../features/attachments/attachmentService";
import { getMachines } from "../features/chat/chatService";
import {
  KNOWLEDGE_DOCUMENT_ACCEPT,
  knowledgeService,
  validateKnowledgeFiles,
} from "../features/knowledge/knowledgeService";
import "./knowledge-base.css";

const requestError = (error, fallback) =>
  error.response?.data?.message || error.response?.data?.error || fallback;

function personName(person) {
  if (!person || typeof person !== "object") return person || "Unavailable";
  return [person.name, person.email].filter(Boolean).join(" • ") || "Unavailable";
}

function Metadata({ item }) {
  return (
    <div className="knowledge-metadata">
      <span>Uploaded by {personName(item.uploadedBy)}</span>
      {item.approvedBy && <span>Approved or updated by {personName(item.approvedBy)}</span>}
      {item.createdAt && <span>Created {new Date(item.createdAt).toLocaleString()}</span>}
      {item.updatedAt && <span>Updated {new Date(item.updatedAt).toLocaleString()}</span>}
    </div>
  );
}

export default function KnowledgeBasePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const showDocuments = searchParams.get("tab") === "documents";
  const [data, setData] = useState({ knowledge: [], documents: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState(null);
  const dialog = useRef(null);
  const loadRequest = useRef(null);
  const actionInFlight = useRef(false);

  const load = useCallback(() => {
    loadRequest.current?.abort();
    const request = new AbortController();
    loadRequest.current = request;

    return knowledgeService.load(request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!request.signal.aborted) setError(requestError(err, "Could not load the knowledge base."));
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    void load();
    return () => loadRequest.current?.abort();
  }, [load]);

  function refresh() {
    setLoading(true);
    return load();
  }

  async function runAction(action) {
    if (actionInFlight.current) return;

    actionInFlight.current = true;
    setBusy(true);
    setActionError("");
    try {
      await action();
    } catch (err) {
      setActionError(requestError(err, err.message || "Could not update the knowledge base."));
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }

  function mutate(action, onSuccess) {
    return runAction(async () => {
      await action();
      if (!dialog.current) return;
      onSuccess?.();
      await refresh();
    });
  }

  function openDialog(nextModal) {
    if (!dialog.current) return;
    setActionError("");
    setModal(nextModal);
    dialog.current.showModal();
  }

  function openUpload() {
    return runAction(async () => {
      const machines = await getMachines();
      openDialog({ kind: "upload", machines });
    });
  }

  function handleDialogSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);

    if (modal.kind === "upload") {
      const machineId = values.get("machine");
      const files = values.getAll("files").filter((file) => file.name);
      const validationError = validateKnowledgeFiles(files);
      if (!machineId || validationError) {
        setActionError(!machineId ? "Select a machine." : validationError);
        return;
      }
      void mutate(() => knowledgeService.uploadDocuments(machineId, files), () => {
        dialog.current.close();
        setSearchParams({ tab: "documents" });
      });
    } else {
      const question = values.get("question").trim();
      const answer = values.get("answer").trim();
      if (!question || !answer) {
        setActionError("Enter both the issue and the solution.");
        return;
      }
      void mutate(() => knowledgeService.updateSolution(modal.item._id, { question, answer }), () => dialog.current.close());
    }
  }

  const handleProcessingChange = useCallback((id, processing) => {
    setData((current) => ({
      ...current,
      documents: current.documents.map((item) =>
        String(item.id ?? item._id) === id ? { ...item, ...processing } : item
      ),
    }));
  }, []);

  return (
    <AppLayout pageClassName="page--scrollable">
      <section className="knowledge-base">
        <header>
          <h1>Knowledge base</h1>
          <div className="knowledge-actions">
            <button type="button" onClick={refresh} disabled={loading || busy}>Refresh</button>
            <button type="button" onClick={openUpload} disabled={loading || busy}>Add documents to an existing machine</button>
          </div>
        </header>
        <div className="knowledge-actions" aria-label="Knowledge base views">
          <button type="button" aria-pressed={!showDocuments} onClick={() => setSearchParams({})}>Stored solutions</button>
          <button type="button" aria-pressed={showDocuments} onClick={() => setSearchParams({ tab: "documents" })}>Documents</button>
        </div>
        {loading && <LoadingState>Loading knowledge base…</LoadingState>}
        {busy && <LoadingState>Working…</LoadingState>}
        {error && <ErrorState>{error}</ErrorState>}
        {!modal && actionError && <ErrorState>{actionError}</ErrorState>}

        {!loading && !error && !showDocuments && (
          <>
            {data.knowledge.length === 0 && <EmptyState>No stored solutions.</EmptyState>}
            {data.knowledge.map((item) => (
              <article className="knowledge-card" key={item._id}>
                <h2>{item.question}</h2>
                <p className="knowledge-answer">{item.answer}</p>
                <p>{item.isActive === true ? "Active" : "Inactive"}</p>
                {item.machineName && <p>Machine: {item.machineName}</p>}
                <Metadata item={item} />
                <div className="knowledge-actions">
                  <button type="button" disabled={busy} onClick={() => openDialog({ kind: "edit", item })}>Edit</button>
                  <button type="button" disabled={busy} onClick={() => mutate(() => knowledgeService.updateSolution(item._id, { isActive: item.isActive !== true }))}>
                    {item.isActive === true ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </article>
            ))}
          </>
        )}

        {!loading && !error && showDocuments && (
          <>
            {data.documents.length === 0 && <EmptyState>No uploaded documents.</EmptyState>}
            {data.documents.map((item) => {
              const [attachment] = normalizeAttachments([item]);
              const { id, processingStatus, knowledgeStatus } = attachment;
              return (
                <article className="knowledge-card" key={id}>
                  <AttachmentCard attachment={attachment} onProcessingChange={handleProcessingChange} />
                  {item.machineId?.machineName && <p>Machine: {item.machineId.machineName}</p>}
                  <Metadata item={item} />
                  {id && (
                    <div className="knowledge-actions">
                      {knowledgeStatus !== "rejected" && (
                        <button type="button" disabled={busy} onClick={() => mutate(() => knowledgeService.removeDocument(id))}>Remove from AI knowledge</button>
                      )}
                      {processingStatus === "completed" && knowledgeStatus !== "permanent" && (
                        <button type="button" disabled={busy} onClick={() => mutate(() => knowledgeService.restoreDocument(id))}>Add to AI knowledge</button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </>
        )}

        <dialog ref={dialog} className="knowledge-dialog" aria-labelledby="knowledge-dialog-title"
          onClose={() => setModal(null)} onCancel={(event) => { if (busy) event.preventDefault(); }}>
          {modal && (
            <form onSubmit={handleDialogSubmit}>
              <h2 id="knowledge-dialog-title">{modal.kind === "upload" ? "Add machine documents" : "Edit stored solution"}</h2>
              {modal.kind === "edit" ? (
                <>
                  <label>Issue<textarea name="question" defaultValue={modal.item.question} rows={3} disabled={busy} /></label>
                  <label>Solution<textarea name="answer" defaultValue={modal.item.answer} rows={6} disabled={busy} /></label>
                </>
              ) : modal.machines.length > 0 ? (
                <>
                  <label>
                    Machine
                    <select name="machine" defaultValue="" disabled={busy}>
                      <option value="" disabled>Select machine</option>
                      {modal.machines.map((machine) => <option key={machine._id} value={machine._id}>{machine.machineName}</option>)}
                    </select>
                  </label>
                  <label>
                    Documents
                    <input name="files" type="file" multiple accept={KNOWLEDGE_DOCUMENT_ACCEPT} disabled={busy} />
                    <small>Up to five files, 25 MB each.</small>
                  </label>
                </>
              ) : (
                <p><Link to="/manager/upload-machine">Create a machine</Link> before adding documents.</p>
              )}
              {actionError && <ErrorState>{actionError}</ErrorState>}
              <div className="knowledge-actions">
                <button type="button" onClick={() => dialog.current.close()} disabled={busy}>Cancel</button>
                {(modal.kind === "edit" || modal.machines.length > 0) && (
                  <button type="submit" disabled={busy}>{modal.kind === "edit" ? "Save" : "Upload"}</button>
                )}
              </div>
            </form>
          )}
        </dialog>
      </section>
    </AppLayout>
  );
}
