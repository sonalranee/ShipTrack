import { useState } from 'react'
import { createShipment } from '../api/shiptrackApi'
import { useNavigate } from 'react-router-dom'
import { clearSession, getDashboardPath, getSession } from '../utils/auth'

function UploadShipment() {
  const navigate = useNavigate()
  const session = getSession()
  const isAdmin = session.role === 'ADMIN'
  const [form, setForm] = useState(
    isAdmin
      ? {
          containerNumber: '',
          vesselName: '',
          cargoType: '',
          origin: '',
          destination: '',
        }
      : {
          senderDetails: '',
          receiverDetails: '',
          packageType: '',
          packageWeight: '',
          pickupAddress: '',
          deliveryAddress: '',
          paymentOption: 'COD',
        }
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await createShipment({
        ...form,
        createdBy: session.username,
      })
      navigate(getDashboardPath(session.role), {
        replace: true,
        state: {
          createdTrackingId: response.data?.trackingId ?? '',
          shipmentRequested: !isAdmin,
        },
      })
    } catch (requestError) {
      console.error(requestError)
      setError('Failed to create shipment. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const fields = isAdmin
    ? [
        { name: 'containerNumber', label: 'Container Number', placeholder: 'e.g. CONT-001' },
        { name: 'vesselName', label: 'Vessel Name', placeholder: 'e.g. Ever Given' },
        { name: 'cargoType', label: 'Cargo Type', placeholder: 'e.g. Electronics' },
        { name: 'origin', label: 'Origin Port', placeholder: 'e.g. Dubai' },
        { name: 'destination', label: 'Destination Port', placeholder: 'e.g. Abu Dhabi' },
      ]
    : [
        { name: 'senderDetails', label: 'Sender Details', placeholder: 'Sender name and contact' },
        { name: 'receiverDetails', label: 'Receiver Details', placeholder: 'Receiver name and contact' },
        { name: 'packageType', label: 'Package Type', placeholder: 'e.g. Documents, Electronics' },
        { name: 'packageWeight', label: 'Package Weight', placeholder: 'e.g. 12 kg' },
        { name: 'pickupAddress', label: 'Pickup Address', placeholder: 'Enter pickup address' },
        { name: 'deliveryAddress', label: 'Delivery Address', placeholder: 'Enter delivery address' },
      ]

  return (
    <div className={`dashboard-page dashboard-page--${isAdmin ? 'admin' : 'user'}`}>
      <div className="dashboard-shell">
        <header className="dashboard-topbar">
          <div>
            <div className="brand-mark">ShipTrack</div>
            <p className="topbar-copy">
              {isAdmin ? 'Admin shipment creation' : 'User shipment request'}
            </p>
          </div>

          <div className="topbar-actions">
            {isAdmin ? (
              <button
                type="button"
                className="button button--ghost"
                onClick={() => navigate(getDashboardPath(session.role))}
              >
                Back to Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => navigate('/user')}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => navigate('/request')}
                >
                  Request Shipment
                </button>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => navigate('/my-shipments')}
                >
                  My Shipments
                </button>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => {
                    clearSession()
                    navigate('/login', { replace: true })
                  }}
                >
                  Log Out
                </button>
              </>
            )}
          </div>
        </header>

        <section className="toolbar-card form-card">
          <div className="toolbar-heading">
            <div>
              <h2>{isAdmin ? 'Shipment details' : 'Shipment request details'}</h2>
              <p>
                {isAdmin
                  ? 'Enter the core shipment information before publishing it to the board.'
                  : 'Enter sender, receiver, package, address, and payment details for approval.'}
              </p>
            </div>
          </div>

          {error && <div className="feedback-banner feedback-banner--error">{error}</div>}

          <form className="shipment-form" onSubmit={handleSubmit}>
            <div className="shipment-form__grid">
              {fields.map((field) => (
                <label key={field.name} className="form-field">
                  <span className="field-label">{field.label}</span>
                  {field.name.includes('Address') ? (
                    <textarea
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      required
                      className="control-input control-textarea"
                      rows="4"
                    />
                  ) : (
                    <input
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      required
                      className="control-input"
                    />
                  )}
                </label>
              ))}

              {!isAdmin && (
                <label className="form-field">
                  <span className="field-label">Payment Option</span>
                  <select
                    name="paymentOption"
                    value={form.paymentOption}
                    onChange={handleChange}
                    className="control-input"
                  >
                    <option value="COD">Cash on Delivery</option>
                    <option value="PREPAID">Prepaid</option>
                    <option value="ACCOUNT">Business Account</option>
                  </select>
                </label>
              )}
            </div>

            <div className="panel-actions">
              <button
                type="button"
                className="button button--ghost"
                onClick={() => navigate(getDashboardPath(session.role))}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="button button--primary"
              >
                {loading
                  ? 'Submitting...'
                  : isAdmin
                    ? 'Create Shipment'
                    : 'Request Shipment'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}

export default UploadShipment
