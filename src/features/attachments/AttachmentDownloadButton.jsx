import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { getAttachmentDownloadUrl } from "./attachmentService.js";

export default function AttachmentDownloadButton({ id, label = "Download" }) {
  const [downloadError, setDownloadError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const downloadRequest = useRef(null);

  useEffect(() => () => downloadRequest.current?.abort(), []);

  async function download() {
    if (downloadRequest.current) return;

    setDownloadError("");
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      setDownloadError("Allow pop-ups for this site to open the attachment.");
      return;
    }
    tab.opener = null;

    const request = new AbortController();
    downloadRequest.current = request;
    setIsDownloading(true);
    try {
      const url = await getAttachmentDownloadUrl(id, request.signal);
      if (request.signal.aborted) {
        tab.close();
        return;
      }
      tab.location.replace(url);
    } catch (error) {
      tab.close();
      if (!request.signal.aborted) {
        setDownloadError(error.response?.data?.message || error.response?.data?.error || error.message || "Could not download the attachment.");
      }
    } finally {
      downloadRequest.current = null;
      if (!request.signal.aborted) setIsDownloading(false);
    }
  }

  return (
    <div className="attachment-download">
      <button type="button" onClick={download} disabled={isDownloading}>
        <Download size={16} aria-hidden="true" /> {isDownloading ? "Opening…" : label}
      </button>
      {downloadError && <span role="alert">{downloadError}</span>}
    </div>
  );
}
