import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Upload, X } from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import { ErrorState } from "../components/common/AsyncState";
import { MACHINE_DOCUMENT_EXTENSIONS, uploadMachine } from "../features/manager/managerService";
import { validateMachineUpload } from "../features/manager/managerValidation";
import "./upload-machine.css";

const getRequestError = (error) =>
  error.response?.data?.message || error.response?.data?.error || "Upload failed. Please try again.";

export default function UploadMachinePage() {
  const fileInputRef = useRef(null);
  const uploadRequestInFlight = useRef(false);
  const [machineName, setMachineName] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleFileChange = (event) => {
    setFile(event.target.files?.[0] || null);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (uploadRequestInFlight.current) return;
    const validationError = validateMachineUpload({ machineName, specifications, file });
    if (validationError) {
      setError(validationError);
      setSuccess(null);
      return;
    }

    try {
      uploadRequestInFlight.current = true;
      setIsLoading(true);
      setError(null);
      setSuccess(null);
      await uploadMachine({ machineName: machineName.trim(), specifications: specifications.trim(), file });
      setMachineName("");
      setSpecifications("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccess("Machine uploaded successfully");
    } catch (requestError) {
      setError(getRequestError(requestError));
    } finally {
      uploadRequestInFlight.current = false;
      setIsLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="upload-machine-page">
        <div className="dashboard-header">
          <div><h1>Upload Machine Data</h1><p>Add machine specifications and its supporting manual or data file.</p></div>
        </div>

        <p><Link to="/manager/knowledge-base?tab=documents">Add documents to an existing machine</Link></p>

        <form className="upload-machine-card" onSubmit={handleSubmit} noValidate>
          <label>Machine Name<input value={machineName} onChange={(event) => setMachineName(event.target.value)} placeholder="Hydraulic Press" disabled={isLoading} /></label>
          <label>Specifications<textarea value={specifications} onChange={(event) => setSpecifications(event.target.value)} placeholder="200 Ton Press" rows={4} disabled={isLoading} /></label>

          <div className="machine-file-field">
            <span>Machine manual/file</span>
            <input ref={fileInputRef} type="file" accept={MACHINE_DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",")} onChange={handleFileChange} disabled={isLoading} />
            <button type="button" className="file-picker-button" onClick={() => fileInputRef.current?.click()} disabled={isLoading}>
              <FileText size={22} />
              <span>{file ? file.name : "Choose machine manual/file"}</span>
            </button>
            {file && <button type="button" className="remove-file-button" onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} disabled={isLoading}><X size={16} />Remove</button>}
            <small>Supported: PDF, DOC, DOCX, TXT, CSV, XLS, XLSX</small>
          </div>

          {error && <ErrorState>{error}</ErrorState>}
          {success && <div className="upload-success" role="status">{success}</div>}

          <button className="upload-submit-button" type="submit" disabled={isLoading}>
            <Upload size={19} />{isLoading ? "Uploading..." : "Upload Machine"}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
