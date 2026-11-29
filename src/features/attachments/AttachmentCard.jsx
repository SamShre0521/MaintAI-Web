import { useCallback, useEffect, useRef, useState } from "react";
import AttachmentDownloadButton from "./AttachmentDownloadButton.jsx";
import { updateAttachmentProcessing } from "./attachmentService.js";
import "./attachment-card.css";

const errorMessage = (error, fallback) =>
  error.response?.data?.message || error.response?.data?.error || error.message || fallback;

export default function AttachmentCard({ attachment, onProcessingChange }) {
  const { id, originalName, knowledgeStatus } = attachment;
  const [status, setStatus] = useState(attachment.processingStatus);
  const [processingError, setProcessingError] = useState(attachment.processingError);
  const [isUpdating, setIsUpdating] = useState(false);
  const [polls, setPolls] = useState(0);
  const processingRequest = useRef(null);

  useEffect(() => () => {
    processingRequest.current?.abort();
  }, []);

  const updateProcessing = useCallback(async (retry) => {
    if (processingRequest.current) return;

    const request = new AbortController();
    processingRequest.current = request;
    setIsUpdating(true);
    setProcessingError("");
    try {
      const data = await updateAttachmentProcessing(id, retry, request.signal);
      if (request.signal.aborted) return;
      setStatus((currentStatus) => data.processingStatus ?? currentStatus);
      setProcessingError(data.processingError ?? "");
      setPolls((count) => retry ? 0 : count + 1);
      if (data.processingStatus === "completed") {
        onProcessingChange?.(id, {
          processingStatus: data.processingStatus,
          processingError: data.processingError ?? "",
          knowledgeStatus: data.knowledgeStatus ?? knowledgeStatus,
        });
      }
    } catch (error) {
      if (!request.signal.aborted) {
        setProcessingError(errorMessage(error, "Could not check extraction status."));
      }
    } finally {
      processingRequest.current = null;
      if (!request.signal.aborted) setIsUpdating(false);
    }
  }, [id, knowledgeStatus, onProcessingChange]);

  useEffect(() => {
    if (!id || status !== "processing" || isUpdating || processingError || polls >= 60) return;

    const timer = setTimeout(() => void updateProcessing(false), 5000);
    return () => clearTimeout(timer);
  }, [id, status, isUpdating, processingError, polls, updateProcessing]);


  return (
    <div className="chat-attachment-card">
      <strong>{originalName || "Attachment"}</strong>
      <span role="status">{isUpdating ? "Checking extraction…" : status || "Status unavailable"}</span>
      {knowledgeStatus && <span>Knowledge status: {knowledgeStatus}</span>}
      {processingError && <span role="alert">{processingError}</span>}
      {status === "completed" && <span>Ready. Ask your question to use this file.</span>}
      {id && (
        <div className="chat-attachment-actions">
          <AttachmentDownloadButton id={id} />
          {status === "processing" && (
            <button type="button" onClick={() => updateProcessing(false)} disabled={isUpdating}>Check status</button>
          )}
          {(status === "failed" || processingError) && (
            <button type="button" onClick={() => updateProcessing(true)} disabled={isUpdating}>Retry extraction</button>
          )}
        </div>
      )}
    </div>
  );
}
