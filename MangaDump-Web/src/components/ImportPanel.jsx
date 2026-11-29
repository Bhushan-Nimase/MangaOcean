import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { SearchIcon } from './Icons.jsx'

const SOURCES = [
  ['anilist', 'AniList'],
  ['mangadex', 'MangaDex'],
]

const KIND = { KR: 'Manhwa', CN: 'Manhua', JP: 'Manga' }

export default function ImportPanel({ onPick, onImportSuccess }) {
  const [activeTab, setActiveTab] = useState('single') // 'single' | 'bulk'

  // Single Search State
  const [source, setSource] = useState('anilist')
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Bulk Import State
  const [bulkMode, setBulkMode] = useState('manhwa') // 'manhwa' | 'incremental' | 'resume' | 'custom' | 'ids'
  const [bulkLang, setBulkLang] = useState('ko')
  const [bulkTitle, setBulkTitle] = useState('')
  const [bulkTag, setBulkTag] = useState('')
  const [bulkStatusFilter, setBulkStatusFilter] = useState('')
  const [bulkMax, setBulkMax] = useState('')
  const [bulkDownloadCovers, setBulkDownloadCovers] = useState(true)
  const [bulkCuratedIds, setBulkCuratedIds] = useState('')

  const [bulkStatus, setBulkStatus] = useState(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkNotice, setBulkNotice] = useState('')
  const [healthInfo, setHealthInfo] = useState(null)
  const [healthTesting, setHealthTesting] = useState(false)

  const pollRef = useRef(null)
  const logBoxRef = useRef(null)

  // Single search handler
  const search = async (e) => {
    e.preventDefault()
    if (q.trim().length < 2) return
    setBusy(true)
    setError('')
    try {
      setResults(await api.import.search(source, q.trim()))
    } catch (err) {
      setResults(null)
      setError(err.message || 'Search failed. Upstream service may be unavailable.')
    } finally {
      setBusy(false)
    }
  }

  // Bulk status polling
  const refreshBulkStatus = async () => {
    try {
      const res = await api.import.bulkStatus()
      setBulkStatus(res)
      if (res?.recentLogs && logBoxRef.current) {
        logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight
      }
      return res
    } catch (err) {
      // Background poll error
      return null
    }
  }

  useEffect(() => {
    if (activeTab === 'bulk') {
      refreshBulkStatus()
      pollRef.current = setInterval(refreshBulkStatus, 2000)
    } else {
      if (pollRef.current) clearInterval(pollRef.current)
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [activeTab])

  // Bulk actions
  const handleStartBulk = async () => {
    setBulkBusy(true)
    setBulkNotice('')
    try {
      const payload = {
        mode: bulkMode,
        originalLanguage: bulkMode === 'manhwa' ? 'ko' : bulkLang || null,
        title: bulkTitle.trim() || null,
        tag: bulkTag.trim() || null,
        status: bulkStatusFilter || null,
        downloadCovers: bulkDownloadCovers,
        maxRecords: bulkMax ? parseInt(bulkMax, 10) : null,
        curatedIds: bulkMode === 'ids' ? bulkCuratedIds.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean) : null,
      }

      const res = await api.import.bulkStart(payload)
      setBulkNotice(res.message || 'Bulk import worker started.')
      await refreshBulkStatus()
      if (onImportSuccess) onImportSuccess()
    } catch (err) {
      setBulkNotice(`Failed to start: ${err.message}`)
    } finally {
      setBulkBusy(false)
    }
  }

  const handleStopBulk = async () => {
    setBulkBusy(true)
    try {
      const res = await api.import.bulkStop()
      setBulkNotice(res.message || 'Stop signal sent.')
      await refreshBulkStatus()
    } catch (err) {
      setBulkNotice(`Failed to stop: ${err.message}`)
    } finally {
      setBulkBusy(false)
    }
  }

  const handleResetBulk = async () => {
    if (!window.confirm('Reset the bulk import offset to 0?')) return
    setBulkBusy(true)
    try {
      const res = await api.import.bulkReset()
      setBulkNotice(res.message || 'Worker offset reset.')
      await refreshBulkStatus()
    } catch (err) {
      setBulkNotice(`Failed to reset: ${err.message}`)
    } finally {
      setBulkBusy(false)
    }
  }

  const testConnection = async () => {
    setHealthTesting(true)
    try {
      const res = await api.import.health()
      setHealthInfo(res)
    } catch (err) {
      setHealthInfo({ isHealthy: false, message: err.message, latencyMs: 0 })
    } finally {
      setHealthTesting(false)
    }
  }

  const isRunning = bulkStatus?.isRunning

  return (
    <section className="card space-y-4 p-5">
      {/* Tab Switcher */}
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div>
          <h2 className="text-lg font-bold">Metadata Import System</h2>
          <p className="text-xs text-mute">
            Autofill individual manga from AniList/MangaDex or launch a safe, rate-limited bulk manhwa import.
          </p>
        </div>
        <div className="flex rounded-md border border-line p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`rounded px-3 py-1 font-semibold transition ${activeTab === 'single' ? 'bg-accent text-accent-ink' : 'text-mute hover:text-ink'}`}
          >
            Autofill Single
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`rounded px-3 py-1 font-semibold transition ${activeTab === 'bulk' ? 'bg-accent text-accent-ink' : 'text-mute hover:text-ink'}`}
          >
            MangaDex Bulk Import
          </button>
        </div>
      </div>

      {/* TAB 1: Single Manga Autofill */}
      {activeTab === 'single' && (
        <div className="space-y-3">
          <form onSubmit={search} className="flex flex-wrap gap-2">
            <div className="inline-flex overflow-hidden rounded-md border border-line" role="group" aria-label="Source">
              {SOURCES.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSource(key)
                    setResults(null)
                  }}
                  className={`px-3 py-2 text-sm transition ${source === key ? 'bg-accent font-semibold text-accent-ink' : 'bg-card text-mute hover:text-ink'}`}
                  aria-pressed={source === key}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="relative min-w-0 flex-1">
              <SearchIcon width={15} height={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input
                className="input !pl-9"
                placeholder="e.g. Solo Leveling"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                maxLength={100}
              />
            </label>
            <button className="btn" disabled={busy || q.trim().length < 2}>
              {busy ? 'Searching…' : 'Search'}
            </button>
          </form>

          {error && <p className="notice-err">{error}</p>}
          {results && results.length === 0 && <p className="text-sm text-mute">No results. Try another spelling.</p>}

          {results && results.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
              {results.map((c) => (
                <li key={`${c.source}-${c.externalId}`} className="flex items-start gap-3 p-3">
                  <div className="h-20 w-14 shrink-0 overflow-hidden rounded border border-line bg-sunk">
                    {c.source === 'anilist' && c.coverUrl && (
                      <img src={c.coverUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{c.title}</p>
                    <p className="text-xs text-mute">
                      {[KIND[c.origin], c.year, c.status, c.author].filter(Boolean).join(' · ')}
                    </p>
                    {c.description && <p className="mt-1 line-clamp-2 text-xs text-mute">{c.description}</p>}
                  </div>
                  <button type="button" className="btn-quiet shrink-0 !px-3 !py-1.5 text-xs" onClick={() => onPick(c)}>
                    Use this
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* TAB 2: MangaDex Bulk Import System */}
      {activeTab === 'bulk' && (
        <div className="space-y-4">
          {/* Header Controls & Health check */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} />
              <span className="font-mono text-xs uppercase font-bold text-text-primary">
                STATUS: {bulkStatus?.status || 'IDLE'}
              </span>
              {bulkStatus?.currentOffset !== undefined && (
                <span className="text-xs font-mono text-text-muted">
                  · Offset: {bulkStatus.currentOffset}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={testConnection}
                disabled={healthTesting}
                className="btn-quiet !px-2.5 !py-1 text-xs"
              >
                {healthTesting ? 'Testing…' : 'Ping MangaDex'}
              </button>
            </div>
          </div>

          {healthInfo && (
            <div className={`text-xs p-2.5 rounded border ${healthInfo.isHealthy ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'notice-err'}`}>
              <strong>{healthInfo.isHealthy ? '✓ Connected:' : '⚠️ Failed:'}</strong> {healthInfo.message} ({healthInfo.latencyMs}ms)
            </div>
          )}

          {/* Configuration Form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="label">Import Scope / Mode</label>
              <select
                className="input"
                value={bulkMode}
                onChange={(e) => setBulkMode(e.target.value)}
                disabled={isRunning}
              >
                <option value="manhwa">Korean Manhwa (originalLanguage=ko)</option>
                <option value="incremental">Incremental Sync (updatedAtSince)</option>
                <option value="resume">Resume Previous Offset</option>
                <option value="custom">Custom Filters (Language/Tag)</option>
                <option value="ids">Curated List of MangaDex IDs</option>
              </select>
            </div>

            {bulkMode === 'custom' && (
              <div>
                <label className="label">Original Language</label>
                <select
                  className="input"
                  value={bulkLang}
                  onChange={(e) => setBulkLang(e.target.value)}
                  disabled={isRunning}
                >
                  <option value="ko">Korean (ko - Manhwa)</option>
                  <option value="ja">Japanese (ja - Manga)</option>
                  <option value="zh">Chinese (zh - Manhua)</option>
                  <option value="">All Languages</option>
                </select>
              </div>
            )}

            {bulkMode === 'custom' && (
              <div>
                <label className="label">Title Contains (Optional)</label>
                <input
                  className="input"
                  placeholder="e.g. Villainess, Leveling"
                  value={bulkTitle}
                  onChange={(e) => setBulkTitle(e.target.value)}
                  disabled={isRunning}
                />
              </div>
            )}

            <div>
              <label className="label">Status Filter</label>
              <select
                className="input"
                value={bulkStatusFilter}
                onChange={(e) => setBulkStatusFilter(e.target.value)}
                disabled={isRunning}
              >
                <option value="">Any Status</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="hiatus">Hiatus</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="label">Record Limit (Leave empty for all)</label>
              <input
                type="number"
                min="1"
                step="100"
                className="input"
                placeholder="e.g. 500"
                value={bulkMax}
                onChange={(e) => setBulkMax(e.target.value)}
                disabled={isRunning}
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="downloadCoversCheck"
                checked={bulkDownloadCovers}
                onChange={(e) => setBulkDownloadCovers(e.target.checked)}
                disabled={isRunning}
                className="h-4 w-4 cursor-pointer"
              />
              <label htmlFor="downloadCoversCheck" className="text-xs text-text-primary cursor-pointer select-none">
                Download covers to storage (no hotlinks)
              </label>
            </div>
          </div>

          {bulkMode === 'ids' && (
            <div>
              <label className="label">Paste MangaDex UUIDs (comma or newline separated)</label>
              <textarea
                className="input font-mono text-xs"
                rows={3}
                placeholder="32d76d19-8a05-4db0-9fc2-e0b0648fe9d0&#10;dc07afaa-643a-4bf4-a9d0-b21ecc101736"
                value={bulkCuratedIds}
                onChange={(e) => setBulkCuratedIds(e.target.value)}
                disabled={isRunning}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStartBulk}
                disabled={bulkBusy}
                className="btn !bg-emerald-600 hover:!bg-emerald-700 !text-white"
              >
                {bulkMode === 'manhwa' ? '🚀 Import Manhwa (ko)' : '▶ Start Bulk Import'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopBulk}
                disabled={bulkBusy}
                className="btn !bg-amber-600 hover:!bg-amber-700 !text-white"
              >
                ⏸ Pause / Stop Worker
              </button>
            )}

            <button
              type="button"
              onClick={handleResetBulk}
              disabled={bulkBusy || isRunning}
              className="btn-quiet"
            >
              Reset Offset to 0
            </button>

            {bulkStatus?.lastSyncUtc && (
              <span className="text-xs font-mono text-text-muted ml-auto">
                Last sync: {new Date(bulkStatus.lastSyncUtc).toLocaleString()}
              </span>
            )}
          </div>

          {bulkNotice && <p className="text-xs text-text-primary bg-surface p-2 rounded border border-line">{bulkNotice}</p>}

          {/* Real-time Progress Metrics */}
          {bulkStatus && (
            <div className="rounded-lg border border-line bg-surface p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-text-muted">
                <span>Fetched: <strong className="text-text-primary">{bulkStatus.totalFetched}</strong></span>
                <span>Saved (New): <strong className="text-emerald-400">{bulkStatus.totalSaved}</strong></span>
                <span>Updated: <strong className="text-amber-400">{bulkStatus.totalUpdated}</strong></span>
                <span>Skipped: <strong className="text-text-muted">{bulkStatus.totalSkipped}</strong></span>
                <span>Est. Total: <strong className="text-text-primary">{bulkStatus.estimatedTotal || 'Scanning…'}</strong></span>
              </div>

              {/* Progress Bar */}
              {bulkStatus.estimatedTotal > 0 && (
                <div className="h-2 w-full overflow-hidden rounded bg-bg">
                  <div
                    className="h-full bg-accent transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (bulkStatus.currentOffset / bulkStatus.estimatedTotal) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Real-time Console Log Output */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="label !mb-0">Live Worker Log (Rate-Limited Sequential Stream)</span>
              <span className="text-[10px] font-mono text-text-muted">~4 req/s · Backoff on 429 · Abort on 403</span>
            </div>
            <div
              ref={logBoxRef}
              className="h-44 w-full overflow-y-auto rounded border border-line bg-bg p-2.5 font-mono text-[11px] leading-relaxed text-text-muted select-text space-y-1"
            >
              {bulkStatus?.recentLogs && bulkStatus.recentLogs.length > 0 ? (
                bulkStatus.recentLogs.map((log, i) => (
                  <div key={i} className="whitespace-pre-wrap break-all">
                    {log}
                  </div>
                ))
              ) : (
                <div className="text-text-muted/50 italic">Worker is idle. Start an import to stream live logs.</div>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] text-mute">
        MangaDex API compliance: Strict sequential requests with 250ms spacing (~4 req/s), exponential backoff on 429, zero transparent proxies, and local cover storage.
      </p>
    </section>
  )
}
