'use client';

import { useState, ChangeEvent } from 'react';

export default function TestParsePage() {
  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadResponse, setUploadResponse] = useState<unknown>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Parsing State
  const [parsing, setParsing] = useState(false);
  const [parseResponse, setParseResponse] = useState<unknown>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadError(null);
      setUploadSuccess(false);
      setUploadResponse(null);
      setParseResponse(null);
      setParseError(null);
    }
  };

  const handleUploadCV = async () => {
    if (!file) {
      setUploadError('Please select a PDF or DOCX file first.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadResponse(null);
    setUploadSuccess(false);

    try {
      const formData = new FormData();
      formData.append('cv', file);

      // Do not set Content-Type header manually; fetch handles multipart/form-data boundary automatically
      const res = await fetch('/api/cv/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setUploadError(data.error || data.message || 'Failed to upload CV.');
      } else {
        setUploadSuccess(true);
      }

      setUploadResponse(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An error occurred during file upload.';
      setUploadError(message);
    } finally {
      setUploading(false);
    }
  };

  const handleParseCV = async () => {
    setParsing(true);
    setParseError(null);
    setParseResponse(null);

    try {
      const res = await fetch('/api/cv/parse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setParseError(data.error || data.message || 'Failed to parse CV.');
      }

      setParseResponse(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An error occurred during parsing.';
      setParseError(message);
    } finally {
      setParsing(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: '800px',
        margin: '40px auto',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '24px',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      }}
    >
      <div
        style={{
          padding: '8px 12px',
          backgroundColor: '#fef3c7',
          color: '#92400e',
          borderRadius: '4px',
          fontSize: '13px',
          fontWeight: 600,
          marginBottom: '20px',
          display: 'inline-block',
        }}
      >
        TEMPORARY DEVELOPMENT & TESTING PAGE
      </div>

      <h1 style={{ fontSize: '24px', margin: '0 0 8px 0', color: '#0f172a' }}>
        PlugMe Phase 2 — Pipeline Tester
      </h1>
      <p style={{ color: '#475569', fontSize: '14px', marginBottom: '24px' }}>
        Complete CV Pipeline Flow: <strong>Select File → Upload & Extract Raw Text → Gemini Structured Extraction → Candidate Profile</strong>.
      </p>

      {/* STEP 1: CV UPLOAD */}
      <section
        style={{
          padding: '20px',
          border: '1px solid #cbd5e1',
          borderRadius: '6px',
          marginBottom: '24px',
          backgroundColor: '#f8fafc',
        }}
      >
        <h2 style={{ fontSize: '18px', marginTop: 0, color: '#1e293b' }}>
          Step 1: Upload Master CV
        </h2>

        <div style={{ marginBottom: '16px' }}>
          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            disabled={uploading || parsing}
            style={{ fontSize: '14px' }}
          />
        </div>

        <button
          onClick={handleUploadCV}
          disabled={!file || uploading || parsing}
          style={{
            padding: '10px 20px',
            backgroundColor: !file || uploading || parsing ? '#94a3b8' : '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: !file || uploading || parsing ? 'not-allowed' : 'pointer',
          }}
        >
          {uploading ? 'Uploading CV...' : 'Upload CV'}
        </button>

        {uploadError && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#fef2f2',
              color: '#991b1b',
              borderRadius: '6px',
              fontSize: '14px',
            }}
          >
            <strong>Upload Error:</strong> {uploadError}
          </div>
        )}

        {uploadSuccess && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#f0fdf4',
              color: '#166534',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            ✓ CV uploaded successfully. Raw text extracted and stored in master_cvs.
          </div>
        )}

        {uploadResponse !== null && (
          <details style={{ marginTop: '16px' }}>
            <summary style={{ cursor: 'pointer', fontSize: '13px', color: '#475569' }}>
              View Upload API JSON Response
            </summary>
            <pre
              style={{
                marginTop: '8px',
                backgroundColor: '#0f172a',
                color: '#f8fafc',
                padding: '12px',
                borderRadius: '6px',
                overflowX: 'auto',
                fontSize: '12px',
                maxHeight: '300px',
              }}
            >
              {JSON.stringify(uploadResponse, null, 2)}
            </pre>
          </details>
        )}
      </section>

      {/* STEP 2: GEMINI PARSING */}
      <section
        style={{
          padding: '20px',
          border: '1px solid #cbd5e1',
          borderRadius: '6px',
          backgroundColor: '#f8fafc',
          opacity: uploadSuccess ? 1 : 0.6,
        }}
      >
        <h2 style={{ fontSize: '18px', marginTop: 0, color: '#1e293b' }}>
          Step 2: Parse CV with Gemini
        </h2>

        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
          Sends stored <code>master_cvs.raw_text</code> to Gemini, structures summary/skills/experience/education, saves to <code>candidate_profiles</code>, and marks <code>is_parsed = true</code>.
        </p>

        <button
          onClick={handleParseCV}
          disabled={!uploadSuccess || uploading || parsing}
          style={{
            padding: '10px 20px',
            backgroundColor: !uploadSuccess || uploading || parsing ? '#94a3b8' : '#059669',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: !uploadSuccess || uploading || parsing ? 'not-allowed' : 'pointer',
          }}
        >
          {parsing ? 'Parsing with Gemini...' : 'Parse My CV'}
        </button>

        {parseError && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px',
              backgroundColor: '#fef2f2',
              color: '#991b1b',
              borderRadius: '6px',
              fontSize: '14px',
            }}
          >
            <strong>Parsing Error:</strong> {parseError}
          </div>
        )}

        {parseResponse !== null && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ fontSize: '14px', color: '#1e293b', marginBottom: '8px' }}>
              Structured Candidate Profile Output:
            </h3>
            <pre
              style={{
                backgroundColor: '#0f172a',
                color: '#38bdf8',
                padding: '16px',
                borderRadius: '6px',
                overflowX: 'auto',
                fontSize: '12px',
                maxHeight: '400px',
              }}
            >
              {JSON.stringify(parseResponse, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}