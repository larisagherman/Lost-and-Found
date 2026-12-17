
import './UserProfile.css'

function UserProfile({ user }) {
  if (!user) {
    return (
      <main className="profile-page">
        <p>No user information available.</p>
      </main>
    )
  }

  return (
    <main className="profile-page">
      <section className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            {user.displayName?.charAt(0)?.toUpperCase() || 'U'}
          </div>

          <div>
            <h1>My Profile</h1>
            <p>Manage your account information</p>
          </div>
        </div>

        <div className="profile-details">
          <div className="profile-field">
            <span>Full Name</span>
            <strong>{user.displayName || 'Not provided'}</strong>
          </div>

          <div className="profile-field">
            <span>University Email</span>
            <strong>{user.email || 'Not provided'}</strong>
          </div>

          <div className="profile-field">
            <span>Account Role</span>
            <strong>{user.role || 'Not provided'}</strong>
          </div>

          <div className="profile-field">
            <span>Institution ID</span>
            <strong>{user.institutionId ?? 'Not provided'}</strong>
          </div>

          <div className="profile-field">
            <span>User ID</span>
            <strong>{user.id ?? 'Not provided'}</strong>
          </div>
        </div>
      </section>
    </main>
  )
}

export default UserProfile
