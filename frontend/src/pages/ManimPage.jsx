import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { examples } from '../data/examples';
import CodeEditor from '../components/CodeEditor';
import Navbar from '../components/Navbar';
import SaveNewModal from '../components/SaveNewModal';
import ShareModal from '../components/ShareModal';
import '../styles/manim.css';

const DEFAULT_CODE = `from manim import *

# enter your manim code here `;

export default function ManimPage() {
  const { isAuthenticated } = useAuth();
  const { editorTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [code, setCode] = useState(DEFAULT_CODE);
  const [savedCodes, setSavedCodes] = useState([]);
  const [currentCodeId, setCurrentCodeId] = useState(null);
  const [currentCodeName, setCurrentCodeName] = useState(null);

  // Dropdown & modal state
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [openListVisible, setOpenListVisible] = useState(false);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareIsPublic, setShareIsPublic] = useState(true);

  // Execution & output state
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [resultMedia, setResultMedia] = useState(null); // { url, downloadUrl, type: 'video' | 'image' | 'none' }

  // Resizable split pane
  const [codePercent, setCodePercent] = useState(50);
  const containerRef = useRef(null);
  const draggingRef = useRef(false);
  const editorRef = useRef(null);
  const pollTimerRef = useRef(null);
  const toolbarRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  // Initial data load
  const shareIdParam = searchParams.get('id');
  useEffect(() => {
    const query = shareIdParam ? `?id=${encodeURIComponent(shareIdParam)}` : '';
    apiRequest(`/api/manim/init/${query}`)
      .then((data) => {
        if (data.alert_message) {
          alert(data.alert_message);
          setSearchParams({}, { replace: true });
          return;
        }
        if (typeof data.previous_code === 'string') {
          setCode(data.previous_code);
        }
        setSavedCodes(data.saved_codes || []);
        setCurrentCodeId(data.current_code_id ?? null);
        setCurrentCodeName(data.current_code_name ?? null);
      })
      .catch((err) => {
        console.error('Failed to initialize Manim workspace:', err);
      });
  }, [shareIdParam, setSearchParams]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setFileMenuOpen(false);
        setOpenListVisible(false);
        setExamplesOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // Split pane drag handling
  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const next = ((e.clientX - rect.left) / rect.width) * 100;
      setCodePercent(Math.max(30, Math.min(80, next)));
      editorRef.current?.refresh();
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Polling helper
  const pollTaskStatus = useCallback(
    (taskId, mediaBase, outputType, startTime) => {
      const maxPollingTime = 140000;
      if (Date.now() - startTime > maxPollingTime) {
        setStatusMessage('❌ Error: Task timed out. The server may be busy.');
        setIsRunning(false);
        return;
      }

      apiRequest(`/api/manim/task-status/${taskId}/`)
        .then((data) => {
          if (data.status === 'queued') {
            setStatusMessage('You are Queued...');
          } else if (data.status === 'processing') {
            setStatusMessage('processing...');
          } else if (data.status === 'done') {
            setStatusMessage('Finalizing...');
            if (outputType === 'none') {
              setResultMedia({ type: 'none', url: '', downloadUrl: '' });
              setStatusMessage('');
              setIsRunning(false);
              return;
            }
            const ext = outputType === 'video' ? '.mp4' : '.png';
            const mediaUrl = `${mediaBase}${ext}`;
            const urlWithBust = `${mediaUrl}${mediaUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;

            fetch(urlWithBust, { method: 'HEAD', cache: 'no-store' })
              .then((res) => {
                if (res.ok) {
                  setResultMedia({
                    type: outputType,
                    url: urlWithBust,
                    downloadUrl: mediaUrl,
                  });
                  setStatusMessage('');
                } else {
                  setStatusMessage(data.error || '❌ Error: Could not render media.');
                }
                setIsRunning(false);
              })
              .catch(() => {
                setStatusMessage(
                  data.error || '❌ Error: network problem while checking media.'
                );
                setIsRunning(false);
              });
            return;
          } else if (data.status === 'failed') {
            setStatusMessage(data.error || '❌ Task failed.');
            setIsRunning(false);
            return;
          }

          pollTimerRef.current = setTimeout(
            () => pollTaskStatus(taskId, mediaBase, outputType, startTime),
            2000
          );
        })
        .catch(() => {
          setStatusMessage('status unknown');
          pollTimerRef.current = setTimeout(
            () => pollTaskStatus(taskId, mediaBase, outputType, startTime),
            2000
          );
        });
    },
    []
  );

  // Actions
  const handleRun = useCallback(async () => {
    stopPolling();
    setShowPlaceholder(false);
    setResultMedia(null);
    setErrorMessage('');
    setStatusMessage('Starting Up...');
    setIsRunning(true);

    try {
      const data = await apiRequest('/api/manim/execute/', {
        method: 'POST',
        body: { code },
      });

      if (data.status === 'already_running') {
        setStatusMessage('This code is already running...');
        pollTaskStatus(data.task_id, '', 'none', Date.now());
        return;
      }

      const mediaBase = `${data.media_url}${data.media_name}`;
      pollTaskStatus(data.task_id, mediaBase, data.output_type, Date.now());
    } catch (err) {
      setErrorMessage(err.message || 'Failed to execute code.');
      setStatusMessage('');
      setIsRunning(false);
    }
  }, [code, pollTaskStatus, stopPolling]);

  const handleSaveCurrent = useCallback(async () => {
    setFileMenuOpen(false);
    if (!isAuthenticated) {
      alert('You have to log in to save.');
      return;
    }
    if (!currentCodeId || !currentCodeName) {
      alert('Create a new project first.');
      return;
    }
    if (!code.trim()) {
      alert('Input cannot be empty.');
      return;
    }
    try {
      await apiRequest('/api/manim/codes/save/', {
        method: 'POST',
        body: { code_text: code, code_id: currentCodeId },
      });
      alert('Code saved successfully!');
    } catch (err) {
      alert(err.message || 'Failed to save code.');
    }
  }, [code, currentCodeId, currentCodeName, isAuthenticated]);

  const handleOpenNewModal = useCallback(() => {
    setFileMenuOpen(false);
    if (!isAuthenticated) {
      alert('You have to log in to create a new project.');
      return;
    }
    setSaveModalOpen(true);
  }, [isAuthenticated]);

  const handleCreateProject = async ({ name, is_public }) => {
    const data = await apiRequest('/api/manim/codes/create/', {
      method: 'POST',
      body: { name, code_text: code, is_public },
    });
    const created = data.code;
    setSavedCodes((prev) => [
      ...prev,
      {
        id: created.id,
        name: created.name,
        share_id: created.share_id,
        is_public: created.is_public,
      },
    ]);
    setCurrentCodeId(created.id);
    setCurrentCodeName(created.name);
  };

  const handleOpenProject = async (codeId) => {
    try {
      const data = await apiRequest(`/api/manim/codes/${codeId}/`);
      setCode(data.code_text);
      setCurrentCodeId(data.id);
      setCurrentCodeName(data.name);
      setOpenListVisible(false);
      setFileMenuOpen(false);
    } catch (err) {
      alert(err.message || 'Failed to open project.');
    }
  };

  const handleRenameProject = async (e, item) => {
    e.stopPropagation();
    const newName = window.prompt('Rename project:', item.name);
    if (!newName || newName.trim() === item.name) return;

    try {
      const data = await apiRequest(`/api/manim/codes/${item.id}/rename/`, {
        method: 'POST',
        body: { name: newName.trim() },
      });
      setSavedCodes((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, name: data.code.name } : c))
      );
      if (currentCodeId === item.id) {
        setCurrentCodeName(data.code.name);
      }
    } catch (err) {
      alert(err.message || 'Failed to rename.');
    }
  };

  const handleDeleteProject = async (e, item) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project?')) return;

    try {
      await apiRequest(`/api/manim/codes/${item.id}/delete/`, {
        method: 'POST',
      });
      setSavedCodes((prev) => prev.filter((c) => c.id !== item.id));
      if (currentCodeId === item.id) {
        setCurrentCodeId(null);
        setCurrentCodeName(null);
      }
    } catch (err) {
      alert(err.message || 'Failed to delete.');
    }
  };

  const handleOpenShare = async () => {
    if (!isAuthenticated) {
      alert('Please log in to share projects.');
      return;
    }
    try {
      const query = currentCodeId ? `?code_id=${currentCodeId}` : '';
      const data = await apiRequest(`/api/manim/share/${query}`);
      if (data.no_code_id) {
        alert(data.no_code_id);
        return;
      }
      setShareUrl(data.url);
      setShareIsPublic(Boolean(data.is_public));
      setShareModalOpen(true);
    } catch (err) {
      alert(err.message || 'Failed to fetch share link.');
    }
  };

  const handleTogglePublic = async (nextPublic) => {
    try {
      const data = await apiRequest('/api/manim/share/visibility/', {
        method: 'POST',
        body: { is_public: nextPublic, code_id: currentCodeId },
      });
      setShareIsPublic(Boolean(data.is_public));
      setSavedCodes((prev) =>
        prev.map((c) =>
          c.id === currentCodeId ? { ...c, is_public: Boolean(data.is_public) } : c
        )
      );
    } catch (err) {
      alert(err.message || 'Failed to update visibility.');
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveCurrent();
      } else if (mod && !e.shiftKey && e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleOpenNewModal();
      } else if (mod && !e.shiftKey && !e.altKey && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [handleOpenNewModal, handleRun, handleSaveCurrent]);

  return (
    <>
      <Navbar />

      <div className="manim-workspace" ref={containerRef}>
        <div className="code-section" style={{ width: `${codePercent}%` }}>
          <div className="top-row-buttons" ref={toolbarRef}>
            {/* Left controls */}
            <div className="toolbar-group">
              <div className="file-dropdown">
                <button
                  type="button"
                  className="toolbar-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFileMenuOpen((prev) => !prev);
                    setExamplesOpen(false);
                  }}
                >
                  <span>File</span>
                  <i className="fa-solid fa-caret-down nav-caret" />
                </button>

                {fileMenuOpen && (
                  <div className="file-dropdown-menu">
                    <button
                      type="button"
                      title='(Ctrl+S) Save your "precious" project'
                      onClick={handleSaveCurrent}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      title="Create new project (Ctrl+Alt+N)"
                      onClick={handleOpenNewModal}
                    >
                      New
                    </button>
                    <div className="open-wrapper">
                      <button
                        type="button"
                        title="Open saved project"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isAuthenticated) {
                            alert('You will have to log in to do that.');
                            return;
                          }
                          if (savedCodes.length === 0) {
                            alert(
                              'You have no saved projects. Create a new project first.'
                            );
                            return;
                          }
                          setOpenListVisible((prev) => !prev);
                        }}
                      >
                        <span>Open</span>
                        <span>&#9656;</span>
                      </button>

                      {openListVisible && (
                        <div className="dropdown-list open-submenu">
                          {savedCodes.map((item) => (
                            <div
                              key={item.id}
                              className="dropdown-item"
                              onClick={() => handleOpenProject(item.id)}
                            >
                              <span className="dropdown-item-name">{item.name}</span>
                              <div className="dropdown-item-actions">
                                <button
                                  type="button"
                                  className="edit-code-btn"
                                  title="Rename project"
                                  onClick={(e) => handleRenameProject(e, item)}
                                >
                                  <i className="fas fa-pen" />
                                </button>
                                <button
                                  type="button"
                                  className="delete-code-btn"
                                  title="Delete project"
                                  onClick={(e) => handleDeleteProject(e, item)}
                                >
                                  <i className="fas fa-trash" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="file-dropdown">
                <button
                  type="button"
                  className="toolbar-btn"
                  title="Try out some examples"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExamplesOpen((prev) => !prev);
                    setFileMenuOpen(false);
                  }}
                >
                  <span>Examples</span>
                  <i className="fa-solid fa-caret-down nav-caret" />
                </button>

                {examplesOpen && (
                  <div className="dropdown-list examples-list">
                    {Object.keys(examples).map((name) => (
                      <div
                        key={name}
                        className="dropdown-item"
                        onClick={() => {
                          setCode(examples[name]);
                          setExamplesOpen(false);
                        }}
                      >
                        {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <span className="toolbar-divider" aria-hidden="true" />

              <span className="project-status">
                <span className="current-project-name">
                  {currentCodeName || 'Unsaved Project'}
                </span>
                {!currentCodeName && (
                  <span className="unsaved-dot" title="Unsaved project" />
                )}
              </span>
            </div>

            {/* Right controls */}
            <div className="toolbar-group">
              <button
                type="button"
                className="share-btn-ghost"
                onClick={handleOpenShare}
              >
                <i className="fa-solid fa-share" />
                <span>Share</span>
              </button>
              <button
                type="button"
                className="run-btn"
                title="Run Manim code (Ctrl+Enter)"
                disabled={isRunning}
                onClick={handleRun}
              >
                <i className="fa-regular fa-circle-play" />
                <span>RUN</span>
              </button>
            </div>
          </div>

          <CodeEditor
            value={code}
            onChange={setCode}
            theme={editorTheme}
            editorRef={editorRef}
          />
        </div>

        <div
          className="dragbar"
          onMouseDown={() => {
            draggingRef.current = true;
          }}
        />

        <div className="media-section">
          <div className="media-viewport">
            {errorMessage && <div className="error-message">{errorMessage}</div>}

            {showPlaceholder && !isRunning && !resultMedia && !errorMessage && (
              <img
                src="/img/placeholder.png"
                alt="Manim preview placeholder"
                className="media-placeholder-img"
              />
            )}

            {isRunning && <div className="spinner" />}
            {statusMessage && <div className="status-box">{statusMessage}</div>}

            {resultMedia?.type === 'video' && (
              <video controls key={resultMedia.url}>
                <source src={resultMedia.url} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}

            {resultMedia?.type === 'image' && (
              <img src={resultMedia.url} alt="Rendered Manim output" />
            )}

            {resultMedia?.type === 'none' && !isRunning && !statusMessage && (
              <p className="status-box">No output available</p>
            )}
          </div>

          {(resultMedia?.type === 'video' || resultMedia?.type === 'image') && (
            <a href={resultMedia.downloadUrl} className="download-btn" download>
              <i className="fa-solid fa-download" />
              <span>Download</span>
            </a>
          )}
        </div>
      </div>

      <SaveNewModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleCreateProject}
      />

      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        shareUrl={shareUrl}
        isPublic={shareIsPublic}
        onTogglePublic={handleTogglePublic}
      />
    </>
  );
}
