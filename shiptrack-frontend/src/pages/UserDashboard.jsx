import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getShipmentByTrackingId } from '../api/shiptrackApi'
import { clearSession, getSession } from '../utils/auth'

const TIMELINE_STEPS = ['PENDING', 'APPROVED', 'RELEASED']

function UserDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = getSession()
  const [notice, setNotice] = useState('')
  const [trackingQuery, setTrackingQuery] = useState('')
  const [selectedShipment, setSelectedShipment] = useState(null)
  const [trackingError, setTrackingError] = useState('')
  const [trackingBusy, setTrackingBusy] = useState(false)

  useEffect(() => {
    const createdTrackingId = location.state?.createdTrackingId
    const shipmentRequested = location.state?.shipmentRequested

    if (!shipmentRequested && !createdTrackingId) {
      return
    }

    setNotice(
      createdTrackingId
        ? `Shipment request created. Tracking ID: ${createdTrackingId}`
        : 'Shipment request submitted. Tracking ID will be assigned after admin approval.'
    )
  }, [location.state])

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const handleTrackShipment = async () => {
    const normalizedTrackingId = trackingQuery.trim().toUpperCase()

    if (!normalizedTrackingId) {
      setTrackingError('Enter a tracking ID to track a shipment.')
      return
    }

    setTrackingBusy(true)
    setTrackingError('')

    try {
      const response = await getShipmentByTrackingId(normalizedTrackingId)
      const shipment = response.data

      if (shipment.createdBy !== session.username) {
        setTrackingError('No shipment found for that tracking ID.')
        return
      }

      setSelectedShipment(shipment)
    } catch (requestError) {
      console.error(requestError)
      setTrackingError('No shipment found for that tracking ID.')
    } finally {
      setTrackingBusy(false)
    }
  }

  const selectedShipmentMeta = selectedShipment
    ? [
        {
          label: 'Tracking ID',
          value: selectedShipment.trackingId || 'Generated after approval',
        },
        {
          label: 'Current Status',
          value: selectedShipment.status || 'Unknown',
        },
        {
          label: 'Created',
          value: formatDateTime(selectedShipment.createdAt),
        },
        {
          label: 'Last Updated',
          value: formatDateTime(selectedShipment.updatedAt),
        },
        {
          label: 'Estimated Delivery',
          value: formatDateTime(selectedShipment.estimatedDeliveryAt),
        },
        {
          label: 'Package',
          value:
            selectedShipment.packageType && selectedShipment.packageWeight
              ? `${selectedShipment.packageType} • ${selectedShipment.packageWeight}`
              : selectedShipment.packageType ||
                selectedShipment.packageWeight ||
                selectedShipment.cargoType ||
                'Not provided',
        },
        {
          label: 'Addresses',
          value:
            selectedShipment.pickupAddress && selectedShipment.deliveryAddress
              ? `${selectedShipment.pickupAddress} → ${selectedShipment.deliveryAddress}`
              : `${selectedShipment.origin || 'Origin pending'} → ${selectedShipment.destination || 'Destination pending'}`,
        },
      ]
    : []

  return (
    <div className="dashboard-page dashboard-page--user">
      <div className="dashboard-shell dashboard-shell--fluid">
        <header className="dashboard-topbar">
          <div>
            <div className="brand-mark">ShipTrack</div>
            <p className="topbar-copy">{session.username}</p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="button button--primary"
              onClick={() => navigate('/user')}
            >
              Dashboard
            </button>
            <button
              type="button"
              className="button button--ghost"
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
            <button type="button" className="button button--ghost" onClick={handleLogout}>
              Log Out
            </button>
          </div>
        </header>

        {notice && <div className="feedback-banner feedback-banner--success">{notice}</div>}
        {trackingError && <div className="feedback-banner feedback-banner--error">{trackingError}</div>}

        <section className="admin-grid admin-grid--wide">
          <article className="toolbar-card admin-card">
            <div className="toolbar-heading">
              <div>
                <h2>Request shipment</h2>
                <p>Create a new delivery request with sender, receiver, package, and address details.</p>
              </div>
            </div>

            <div className="detail-stack">
              <div className="detail-item">
                <span>What you can do</span>
                <strong>Submit a new shipment request for admin review and tracking.</strong>
              </div>

              <div className="panel-actions">
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => navigate('/request')}
                >
                  Open Request Form
                </button>
              </div>
            </div>
          </article>

          <article className="toolbar-card admin-card">
            <div className="toolbar-heading">
              <div>
                <h2>Track shipment</h2>
                <p>Track an existing request from the dashboard using its shipment tracking ID.</p>
              </div>
            </div>

            <div className="detail-stack">
              <div className="detail-item">
                <span>Quick access</span>
                <strong>Use the tracker below for live status and open your full shipment history from the top navigation.</strong>
              </div>

              <div className="panel-actions">
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => navigate('/my-shipments')}
                >
                  Open My Shipments
                </button>
              </div>
            </div>
          </article>
        </section>

        <section className="toolbar-card tracker-card">
          <div className="toolbar-heading">
            <div>
              <h2>Track shipment</h2>
              <p>Enter your tracking ID to check the latest shipment status.</p>
            </div>
          </div>

          <div className="tracker-search">
            <input
              className="search-input"
              type="search"
              placeholder="Enter tracking ID"
              value={trackingQuery}
              onChange={(event) => setTrackingQuery(event.target.value.toUpperCase())}
            />

            <button
              type="button"
              className="button button--primary"
              disabled={trackingBusy}
              onClick={handleTrackShipment}
            >
              {trackingBusy ? 'Tracking...' : 'Track'}
            </button>
          </div>

          {selectedShipment ? (
            <div className="tracking-detail">
              <div className="tracking-detail__header">
                <div>
                  <span className="shipment-card__eyebrow">Current shipment</span>
                  <h3>{selectedShipment.trackingId || 'Generated after approval'}</h3>
                </div>

                <strong
                  className={`status-pill status-pill--${String(selectedShipment.status).toLowerCase()}`}
                >
                  {selectedShipment.status}
                </strong>
              </div>

              <div className="shipment-card__route">
                <span>
                  {selectedShipment.pickupAddress || selectedShipment.origin || 'Pickup pending'}
                </span>
                <span className="route-arrow">→</span>
                <span>
                  {selectedShipment.deliveryAddress ||
                    selectedShipment.destination ||
                    'Delivery pending'}
                </span>
              </div>

              <div className="shipment-timeline">
                {TIMELINE_STEPS.map((step) => (
                  <div
                    key={`${selectedShipment.id}-${step}`}
                    className={`timeline-step timeline-step--${getTimelineState(
                      selectedShipment.status,
                      step
                    )}`}
                  >
                    <div className="timeline-step__dot" />
                    <div className="timeline-step__label">{step}</div>
                  </div>
                ))}
              </div>

              <div className="tracking-detail__meta">
                {selectedShipmentMeta.map((item) => (
                  <div key={item.label} className="shipment-meta">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="tracker-placeholder">
              <h3>No shipment selected</h3>
              <p>Enter a valid tracking ID to view your shipment details.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function formatDateTime(value) {
  if (!value) {
    return 'Not available'
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getTimelineState(shipmentStatus, step) {
  const currentIndex = TIMELINE_STEPS.indexOf(shipmentStatus)
  const stepIndex = TIMELINE_STEPS.indexOf(step)

  if (stepIndex < currentIndex) {
    return 'complete'
  }

  if (stepIndex === currentIndex) {
    return 'active'
  }

  return 'upcoming'
}

export default UserDashboard
