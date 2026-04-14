import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  deleteShipment,
  getAllShipments,
  getShipmentByTrackingId,
  updateStatus,
} from '../api/shiptrackApi'
import { clearSession, getSession } from '../utils/auth'

const STATUS_OPTIONS = ['ALL', 'PENDING', 'APPROVED', 'RELEASED']
const TIMELINE_STEPS = ['PENDING', 'APPROVED', 'RELEASED']

const STATUS_LABELS = {
  PENDING: 'Waiting for admin approval',
  APPROVED: 'Approved and ready for movement',
  RELEASED: 'Shipment released and completed',
}

function ShipmentDashboard({ role }) {
  const navigate = useNavigate()
  const location = useLocation()
  const session = getSession()
  const activeRole = role === 'ADMIN' ? 'ADMIN' : 'USER'
  const isAdmin = activeRole === 'ADMIN'
  const isUserShipmentsPage = !isAdmin && location.pathname === '/my-shipments'

  const [shipments, setShipments] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [trackingQuery, setTrackingQuery] = useState('')
  const [selectedShipment, setSelectedShipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [trackingBusy, setTrackingBusy] = useState(false)

  const syncSelectedShipment = (nextShipments, trackingId) => {
    if (!trackingId) {
      return null
    }

    return (
      nextShipments.find((shipment) => shipment.trackingId === trackingId) ?? null
    )
  }

  const loadShipments = useCallback(async ({ keepSelection = true } = {}) => {
    setLoading(true)
    setError('')

    try {
      const response = await getAllShipments(
        isAdmin ? {} : { createdBy: session.username }
      )
      const nextShipments = Array.isArray(response.data) ? response.data : []
      setShipments(nextShipments)

      if (keepSelection) {
        setSelectedShipment((current) =>
          syncSelectedShipment(nextShipments, current?.trackingId)
        )
      }
    } catch (requestError) {
      console.error(requestError)
      setError('Unable to load shipments right now.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, session.username])

  useEffect(() => {
    void loadShipments()

    const intervalId = window.setInterval(() => {
      void loadShipments()
    }, 30000)

    return () => window.clearInterval(intervalId)
  }, [loadShipments])

  useEffect(() => {
    const createdTrackingId = location.state?.createdTrackingId
    const shipmentRequested = location.state?.shipmentRequested

    if (!shipmentRequested && !createdTrackingId) {
      return
    }

    const message = shipmentRequested
      ? createdTrackingId
        ? `Shipment request created. Tracking ID: ${createdTrackingId}`
        : 'Shipment request submitted. Tracking ID will be assigned after admin approval.'
      : `Shipment created successfully. Tracking ID: ${createdTrackingId}`

    setSuccess(message)
    setTrackingQuery(createdTrackingId)
  }, [location.state])

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const handleStatusChange = async (shipmentId, nextStatus) => {
    setBusyId(shipmentId)
    setError('')

    try {
      const response = await updateStatus(shipmentId, nextStatus)
      const updatedShipment = response.data

      setShipments((currentShipments) =>
        currentShipments.map((shipment) =>
          shipment.id === shipmentId ? updatedShipment : shipment
        )
      )

      setSelectedShipment((current) =>
        current?.id === shipmentId ? updatedShipment : current
      )
    } catch (requestError) {
      console.error(requestError)
      setError('Shipment status could not be updated.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (shipmentId, containerNumber) => {
    const confirmed = window.confirm(`Delete shipment ${containerNumber}?`)

    if (!confirmed) {
      return
    }

    setBusyId(shipmentId)
    setError('')

    try {
      await deleteShipment(shipmentId)
      setShipments((currentShipments) =>
        currentShipments.filter((shipment) => shipment.id !== shipmentId)
      )
      setSelectedShipment((current) =>
        current?.id === shipmentId ? null : current
      )
    } catch (requestError) {
      console.error(requestError)
      setError('Shipment could not be deleted.')
    } finally {
      setBusyId(null)
    }
  }

  const handleTrackShipment = async (trackingId) => {
    const normalizedTrackingId = trackingId.trim().toUpperCase()

    if (!normalizedTrackingId) {
      setError('Enter a tracking ID to track a shipment.')
      return
    }

    setTrackingBusy(true)
    setError('')

    try {
      const response = await getShipmentByTrackingId(normalizedTrackingId)
      const shipment = response.data

      if (!isAdmin && shipment.createdBy !== session.username) {
        setError('No shipment found for that tracking ID.')
        return
      }

      setSelectedShipment(shipment)
      setTrackingQuery(normalizedTrackingId)
    } catch (requestError) {
      console.error(requestError)
      setError('No shipment found for that tracking ID.')
    } finally {
      setTrackingBusy(false)
    }
  }

  const handleTrackFromList = (shipment) => {
    setSelectedShipment(shipment)
    setTrackingQuery(shipment.trackingId ?? '')
    setSuccess('')
  }

  const getTrackingDisplay = (shipment) =>
    shipment?.trackingId || 'Generated after approval'

  const normalizedSearch = search.trim().toLowerCase()
  const filteredShipments = shipments.filter((shipment) => {
    const searchFields = [
      shipment.trackingId,
      shipment.containerNumber,
      shipment.vesselName,
      shipment.senderDetails,
      shipment.receiverDetails,
      shipment.packageType,
      shipment.packageWeight,
      shipment.origin,
      shipment.destination,
      shipment.pickupAddress,
      shipment.deliveryAddress,
      shipment.cargoType,
      shipment.status,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      normalizedSearch.length === 0 || searchFields.includes(normalizedSearch)
    const matchesFilter = filter === 'ALL' || shipment.status === filter

    return matchesSearch && matchesFilter
  })

  const stats = [
    {
      label: isAdmin ? 'All Shipments' : 'My Shipments',
      value: shipments.length,
    },
    {
      label: 'Pending',
      value: shipments.filter((shipment) => shipment.status === 'PENDING').length,
    },
    {
      label: 'Approved',
      value: shipments.filter((shipment) => shipment.status === 'APPROVED').length,
    },
    {
      label: 'Released',
      value: shipments.filter((shipment) => shipment.status === 'RELEASED').length,
    },
  ]

  const dashboardCopy = isAdmin
    ? {
        buttonLabel: 'Add Shipment',
        buttonTarget: '/upload',
        boardTitle: 'All shipments',
        boardSubtitle: 'Full shipment ledger across the system',
      }
    : {
        buttonLabel: 'Request Shipment',
        buttonTarget: '/request',
        boardTitle: 'My shipments',
        boardSubtitle: `Only shipment records created by ${session.username}`,
      }

  const formatDateTime = (value) => {
    if (!value) {
      return 'Not available'
    }

    return new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  }

  const getTimelineState = (shipmentStatus, step) => {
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

  const selectedShipmentMeta = selectedShipment
    ? [
        {
          label: 'Tracking ID',
          value: getTrackingDisplay(selectedShipment),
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

  const formatCompactDate = (value) => {
    if (!value) {
      return 'N/A'
    }

    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(value))
  }

  return (
    <div className={`dashboard-page dashboard-page--${activeRole.toLowerCase()}`}>
      <div className="dashboard-shell">
        <header className="dashboard-topbar">
          <div>
            <div className="brand-mark">ShipTrack</div>
            <p className="topbar-copy">{session.username}</p>
          </div>

          <div className="topbar-actions">
            {!isAdmin && (
              <button
                type="button"
                className={`button ${isUserShipmentsPage ? 'button--ghost' : 'button--primary'}`}
                onClick={() => navigate('/user')}
              >
                Dashboard
              </button>
            )}

            <button
              type="button"
              className={`button ${
                !isAdmin && isUserShipmentsPage ? 'button--ghost' : 'button--primary'
              }`}
              onClick={() => navigate(dashboardCopy.buttonTarget)}
            >
              {dashboardCopy.buttonLabel}
            </button>

            {!isAdmin && (
              <button
                type="button"
                className={`button ${isUserShipmentsPage ? 'button--primary' : 'button--ghost'}`}
                onClick={() => navigate('/my-shipments')}
              >
                My Shipments
              </button>
            )}

            <button
              type="button"
              className="button button--ghost"
              onClick={handleLogout}
            >
              Log Out
            </button>
          </div>
        </header>

        <section className="stats-grid">
          {stats.map((stat) => (
            <article key={stat.label} className="stat-card">
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </article>
          ))}
        </section>

        {success && <div className="feedback-banner feedback-banner--success">{success}</div>}
        {error && <div className="feedback-banner feedback-banner--error">{error}</div>}

        {(isAdmin || !isUserShipmentsPage) && (
          <section className="toolbar-card tracker-card">
            <div className="toolbar-heading">
              <div>
                <h2>Track shipment</h2>
                <p>Enter a tracking ID or open any shipment from the list below.</p>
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
                onClick={() => handleTrackShipment(trackingQuery)}
              >
                {trackingBusy ? 'Tracking...' : 'Track'}
              </button>
            </div>

            {selectedShipment ? (
              <div className="tracking-detail">
                <div className="tracking-detail__header">
                  <div>
                    <span className="shipment-card__eyebrow">Current shipment</span>
                    <h3>{getTrackingDisplay(selectedShipment)}</h3>
                  </div>

                  <strong
                    className={`status-pill status-pill--${String(selectedShipment.status).toLowerCase()}`}
                  >
                    {selectedShipment.status}
                  </strong>
                </div>

                <div className="shipment-card__route">
                  <span>
                    {selectedShipment.pickupAddress ||
                      selectedShipment.origin ||
                      'Pickup pending'}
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
                <p>Use a tracking ID or click `Track` from the shipment list.</p>
              </div>
            )}
          </section>
        )}

        <section className="toolbar-card">
          <div className="toolbar-heading">
            <div>
              <h2>{dashboardCopy.boardTitle}</h2>
              <p>
                {dashboardCopy.boardSubtitle}. Search by tracking ID, requester, package,
                container, or vessel, then filter by status.
              </p>
            </div>
          </div>

          <div className="toolbar-controls">
            <input
              className="search-input"
              type="search"
              placeholder="Search by tracking ID, sender, receiver, package, container, or route"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <div className="filter-row">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-chip ${filter === status ? 'filter-chip--active' : ''}`}
                  onClick={() => setFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="shipment-list">
          {loading ? (
            <div className="empty-state">Loading shipments...</div>
          ) : filteredShipments.length === 0 ? (
            <div className="empty-state">
              <h3>
                {isAdmin ? 'No shipments found' : 'You haven’t created any shipments yet'}
              </h3>
              <p>
                {isAdmin
                  ? 'Adjust the search or filter settings to widen the results.'
                  : 'Create your first shipment request to start tracking deliveries from this dashboard.'}
              </p>
              {!isAdmin && (
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => navigate('/request')}
                >
                  Create First Shipment
                </button>
              )}
            </div>
          ) : (
            filteredShipments.map((shipment) => (
              <article key={shipment.id} className="shipment-card">
                <div className="shipment-card__main">
                  <div className="shipment-row">
                    <strong className="shipment-row__primary">
                      {getTrackingDisplay(shipment)}
                    </strong>
                    <strong
                      className={`status-pill status-pill--${String(shipment.status).toLowerCase()}`}
                    >
                      {shipment.status}
                    </strong>
                    <span className="shipment-row__secondary">
                      {isAdmin
                        ? `User: ${shipment.createdBy || 'Unknown'}`
                        : `${shipment.packageType || 'Package'}${shipment.packageWeight ? ` • ${shipment.packageWeight}` : ''}`}
                    </span>
                    <span className="shipment-row__secondary">
                      Created {formatCompactDate(shipment.createdAt)}
                    </span>
                    <span className="shipment-row__secondary">
                      Updated {formatCompactDate(shipment.updatedAt || shipment.createdAt)}
                    </span>
                    <span className="shipment-row__secondary">
                      {shipment.pickupAddress || shipment.origin || 'Pickup pending'} →{' '}
                      {shipment.deliveryAddress ||
                        shipment.destination ||
                        'Delivery pending'}
                    </span>
                  </div>
                </div>

                <aside className="shipment-card__panel">
                  <div className="shipment-card__panel-title">
                    {isAdmin ? 'Admin controls' : 'Shipment actions'}
                  </div>

                  <p>
                    {isAdmin
                      ? 'Update status, track shipment progress, or delete the record if it is invalid.'
                      : STATUS_LABELS[shipment.status] || 'Track shipment progress from here.'}
                  </p>

                  {isAdmin ? (
                    <>
                      <label className="field-label" htmlFor={`status-${shipment.id}`}>
                        Shipment status
                      </label>

                      <select
                        id={`status-${shipment.id}`}
                        className="control-select"
                        value={shipment.status}
                        disabled={busyId === shipment.id}
                        onChange={(event) =>
                          handleStatusChange(shipment.id, event.target.value)
                        }
                      >
                        {STATUS_OPTIONS.filter((status) => status !== 'ALL').map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      <div className="panel-actions">
                        <button
                          type="button"
                        className="button button--ghost"
                        onClick={() => handleTrackFromList(shipment)}
                      >
                          {shipment.trackingId ? 'Track' : 'View Details'}
                        </button>

                        <button
                          type="button"
                          className="button button--danger"
                          disabled={busyId === shipment.id}
                          onClick={() =>
                            handleDelete(shipment.id, shipment.containerNumber || shipment.id)
                          }
                        >
                          {busyId === shipment.id ? 'Working...' : 'Delete'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="readonly-note">
                        {shipment.trackingId
                          ? `Tracking ID ${shipment.trackingId}`
                          : 'Tracking ID will be assigned after approval'}
                      </div>

                      <div className="panel-actions">
                        <button
                          type="button"
                          className="button button--ghost"
                          onClick={() => handleTrackFromList(shipment)}
                        >
                          {shipment.trackingId ? 'Track' : 'View Details'}
                        </button>
                      </div>
                    </>
                  )}
                </aside>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  )
}

export default ShipmentDashboard
