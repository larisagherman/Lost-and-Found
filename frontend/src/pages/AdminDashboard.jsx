
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getAdminClaims,
  decideClaim,
  completeHandover,
  cancelApproval,
} from '../services/adminService'

import './AdminDashboard.css'

const STATUS_OPTIONS = [
  'ALL',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
  'CANCELLED',
]

function formatDate(value) {
  if (!value) return 'Not available'

  return new Date(value).toLocaleString()
}

function AdminDashboard() {
  const [claims, setClaims] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [busyClaimId, setBusyClaimId] = useState(null)
  const [reasons, setReasons] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadClaims = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getAdminClaims()
      setClaims(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load claims.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadClaims()
  }, [loadClaims])

  const counts = useMemo(() => ({
    total: claims.length,
    pending: claims.filter(
      claim => claim.status === 'PENDING'
    ).length,
    approved: claims.filter(
      claim => claim.status === 'APPROVED'
    ).length,
  }), [claims])

  const visibleClaims = useMemo(() => {
    if (filter === 'ALL') return claims

    return claims.filter(claim => claim.status === filter)
  }, [claims, filter])

  async function handleDecision(claimId, status) {
    setBusyClaimId(claimId)
    setError('')
    setNotice('')

    try {
      await decideClaim(
        claimId,
        status,
        reasons[claimId] || ''
      )

      setNotice(
        status === 'APPROVED'
          ? 'Claim approved successfully.'
          : 'Claim rejected successfully.'
      )

      await loadClaims()
    } catch (err) {
      setError(err.message || 'Could not update claim.')
    } finally {
      setBusyClaimId(null)
    }
  }

  async function handleComplete(claimId) {
    setBusyClaimId(claimId)
    setError('')
    setNotice('')

    try {
      await completeHandover(claimId)
      setNotice('Handover completed successfully.')
      await loadClaims()
    } catch (err) {
      setError(err.message || 'Could not complete handover.')
    } finally {
      setBusyClaimId(null)
    }
  }

  async function handleCancel(claimId) {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this approval?'
    )

    if (!confirmed) return

    setBusyClaimId(claimId)
    setError('')
    setNotice('')

    try {
      await cancelApproval(claimId)
      setNotice('Approval cancelled successfully.')
      await loadClaims()
    } catch (err) {
      setError(err.message || 'Could not cancel approval.')
    } finally {
      setBusyClaimId(null)
    }
  }

  return (
    <main className="admin-page">
      <section className="admin-container">

        <header className="admin-header">
          <h1>Admin Dashboard</h1>
          <p>Review and manage ownership claims.</p>
        </header>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total claims</span>
            <strong>{counts.total}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Pending</span>
            <strong>{counts.pending}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Approved</span>
            <strong>{counts.approved}</strong>
          </div>
        </section>

        <div className="admin-filter">
          <label htmlFor="claim-status">Claims</label>

          <select
            id="claim-status"
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status === 'ALL'
                  ? 'All statuses'
                  : status}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="admin-message admin-error" role="alert">
            {error}
          </p>
        )}

        {notice && (
          <p className="admin-message admin-success" role="status">
            {notice}
          </p>
        )}

        {loading ? (
          <p className="admin-loading">Loading claims...</p>
        ) : visibleClaims.length === 0 ? (
          <p className="admin-empty">No claims found.</p>
        ) : (
          <section className="admin-claims">

            {visibleClaims.map(claim => {
              const isBusy = busyClaimId === claim.id

              return (
                <article className="admin-claim-card" key={claim.id}>

                  <div className="admin-claim-heading">
                    <h2>{claim.itemName}</h2>

                    <span
                      className={`claim-status status-${claim.status.toLowerCase()}`}
                    >
                      {claim.status}
                    </span>
                  </div>

                  <div className="admin-claim-info">

                    <div>
                      <span>Claimant</span>
                      <strong>{claim.claimantName}</strong>
                      <small>{claim.claimantEmail}</small>
                    </div>

                    <div>
                      <span>Finder</span>
                      <strong>{claim.finderName}</strong>
                      <small>{claim.finderEmail}</small>
                    </div>

                    <div>
                      <span>Location</span>
                      <strong>{claim.itemLocation || 'Not provided'}</strong>
                    </div>

                    <div>
                      <span>Claim submitted</span>
                      <strong>{formatDate(claim.createdAt)}</strong>
                    </div>

                  </div>

                  <div className="admin-proof-section">
                    <h3>Item details</h3>
                    <p>{claim.publicItemDetails || 'Not provided'}</p>

                    <h3>Proof of ownership</h3>
                    <p>{claim.proofDetails || 'Not provided'}</p>

                    <h3>🔒 Private verification details</h3>
                    <p>
                      {claim.privateVerificationDetails || 'Not provided'}
                    </p>
                  </div>

                  {claim.adminReason && (
                    <div className="admin-reason-display">
                      <strong>Previous decision reason</strong>
                      <p>{claim.adminReason}</p>
                    </div>
                  )}

                  {claim.status === 'PENDING' && (
                    <div className="admin-actions">
                      <label htmlFor={`reason-${claim.id}`}>
                        Decision reason (optional)
                      </label>

                      <textarea
                        id={`reason-${claim.id}`}
                        maxLength={1000}
                        value={reasons[claim.id] || ''}
                        onChange={event =>
                          setReasons(previous => ({
                            ...previous,
                            [claim.id]: event.target.value,
                          }))
                        }
                        placeholder="Enter a reason..."
                        disabled={isBusy}
                      />

                      <div className="admin-action-buttons">
                        <button
                          className="approve-button"
                          disabled={isBusy}
                          onClick={() =>
                            handleDecision(claim.id, 'APPROVED')
                          }
                        >
                          {isBusy ? 'Processing...' : 'Approve Claim'}
                        </button>

                        <button
                          className="reject-button"
                          disabled={isBusy}
                          onClick={() =>
                            handleDecision(claim.id, 'REJECTED')
                          }
                        >
                          {isBusy ? 'Processing...' : 'Reject Claim'}
                        </button>
                      </div>
                    </div>
                  )}

                  {claim.status === 'APPROVED' && (
                    <div className="admin-action-buttons">
                      <button
                        className="approve-button"
                        disabled={isBusy}
                        onClick={() => handleComplete(claim.id)}
                      >
                        {isBusy ? 'Processing...' : 'Complete Handover'}
                      </button>

                      <button
                        className="reject-button"
                        disabled={isBusy}
                        onClick={() => handleCancel(claim.id)}
                      >
                        Cancel Approval
                      </button>
                    </div>
                  )}

                </article>
              )
            })}

          </section>
        )}

      </section>
    </main>
  )
}

export default AdminDashboard
