import { getCsrfToken } from './authService'

const API_BASE_URL = 'http://localhost:8081'

async function handleResponse(response) {
  const text = await response.text()

  let data = null

  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.detail ||
      data?.error ||
      `Request failed (${response.status})`
    )
  }

  return data
}

// Get all claims or filter them by status
export async function getAdminClaims(status = 'ALL') {
  const query =
    status && status !== 'ALL'
      ? `?status=${encodeURIComponent(status)}`
      : ''

  const response = await fetch(
    `${API_BASE_URL}/admin/claims${query}`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return handleResponse(response)
}

// Approve or reject a claim
export async function decideClaim(claimId, status, reason = '') {
  const csrfToken = await getCsrfToken()

  const response = await fetch(
    `${API_BASE_URL}/admin/claims/${claimId}/decision`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken,
      },
      body: JSON.stringify({
        status,
        reason: reason.trim() || null,
      }),
    }
  )

  return handleResponse(response)
}

// Complete the handover
export async function completeHandover(claimId) {
  const csrfToken = await getCsrfToken()

  const response = await fetch(
    `${API_BASE_URL}/admin/claims/${claimId}/complete`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
      },
    }
  )

  return handleResponse(response)
}

// Cancel an approval
export async function cancelApproval(claimId) {
  const csrfToken = await getCsrfToken()

  const response = await fetch(
    `${API_BASE_URL}/admin/claims/${claimId}/cancel-approval`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
      },
    }
  )

  return handleResponse(response)
}
