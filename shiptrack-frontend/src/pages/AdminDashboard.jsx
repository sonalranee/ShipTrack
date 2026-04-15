import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createShipment,
  deleteShipment,
  getAllShipments,
  getShipmentByTrackingId,
  getUsers,
  updateShipment,
  updateStatus,
  updateUserStatus,
} from '../api/shiptrackApi'
import { clearSession, getSession } from '../utils/auth'

const STATUS_OPTIONS = [
  'PENDING',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'APPROVED',
  'RELEASED',
  'DELAYED',
  'FAILED',
]

const SHIPMENT_FORM_DEFAULTS = {
  createdBy: '',
  senderDetails: '',
  receiverDetails: '',
  packageType: '',
  packageWeight: '',
  cargoType: '',
  pickupAddress: '',
  deliveryAddress: '',
  estimatedDeliveryAt: '',
  paymentOption: 'COD',
  containerNumber: '',
  vesselName: '',
  assignedCourier: '',
}

const SHIPMENT_DETAIL_FIELDS = [
  { key: 'trackingId', label: 'Tracking ID' },
  { key: 'senderDetails', label: 'Sender' },
  { key: 'receiverDetails', label: 'Receiver' },
  { key: 'packageType', label: 'Package Type' },
  { key: 'packageWeight', label: 'Package Weight' },
  { key: 'cargoType', label: 'Cargo Type' },
  { key: 'paymentOption', label: 'Payment' },
]

const USER_ROLE_LABELS = {
  ADMIN: 'Admin',
  USER: 'User',
}

function AdminDashboard() {
  const navigate = useNavigate()
  const session = getSession()

  const [activeTab, setActiveTab] = useState('shipments')
  const [shipments, setShipments] = useState([])
  const [users, setUsers] = useState([])
  const [shipmentsLoading, setShipmentsLoading] = useState(true)
  const [usersLoading, setUsersLoading] = useState(true)
  const [shipmentSearch, setShipmentSearch] = useState('')
  const [trackingQuery, setTrackingQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [userSearch, setUserSearch] = useState('')
  const [shipmentError, setShipmentError] = useState('')
  const [shipmentNotice, setShipmentNotice] = useState('')
  const [createError, setCreateError] = useState('')
  const [createNotice, setCreateNotice] = useState('')
  const [userError, setUserError] = useState('')
  const [userNotice, setUserNotice] = useState('')
  const [createForm, setCreateForm] = useState(SHIPMENT_FORM_DEFAULTS)
  const [createLoading, setCreateLoading] = useState(false)
  const [selectedShipmentId, setSelectedShipmentId] = useState(null)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isShipmentDetailsOpen, setIsShipmentDetailsOpen] = useState(false)
  const [isUserProfileOpen, setIsUserProfileOpen] = useState(false)
  const [shipmentDraft, setShipmentDraft] = useState({
    status: 'PENDING',
    assignedCourier: '',
    containerNumber: '',
    vesselName: '',
    estimatedDeliveryAt: '',
  })
  const [actionShipmentId, setActionShipmentId] = useState(null)
  const [actionUserId, setActionUserId] = useState(null)
  const [trackingLoading, setTrackingLoading] = useState(false)

  useEffect(() => {
    void loadShipments()
    void loadUsers()
  }, [])

  const selectedShipment =
    shipments.find((shipment) => shipment.id === selectedShipmentId) ?? null
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null

  useEffect(() => {
    if (!selectedShipment) {
      setShipmentDraft({
        status: 'PENDING',
        assignedCourier: '',
        containerNumber: '',
        vesselName: '',
        estimatedDeliveryAt: '',
      })
      return
    }

    setShipmentDraft({
      status: selectedShipment.status || 'PENDING',
      assignedCourier: selectedShipment.assignedCourier || '',
      containerNumber: selectedShipment.containerNumber || '',
      vesselName: selectedShipment.vesselName || '',
      estimatedDeliveryAt: toDateTimeLocalValue(selectedShipment.estimatedDeliveryAt),
    })
  }, [selectedShipment])

  useEffect(() => {
    if (!isShipmentDetailsOpen && !isUserProfileOpen) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsShipmentDetailsOpen(false)
        setIsUserProfileOpen(false)
      }
    }

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isShipmentDetailsOpen, isUserProfileOpen])

  useEffect(() => {
    if (isShipmentDetailsOpen && !selectedShipment && !shipmentsLoading) {
      setIsShipmentDetailsOpen(false)
    }
  }, [isShipmentDetailsOpen, selectedShipment, shipmentsLoading])

  useEffect(() => {
    if (isUserProfileOpen && !selectedUser && !usersLoading) {
      setIsUserProfileOpen(false)
    }
  }, [isUserProfileOpen, selectedUser, usersLoading])

  async function loadShipments() {
    setShipmentsLoading(true)
    setShipmentError('')

    try {
      const response = await getAllShipments()
      const nextShipments = Array.isArray(response.data) ? response.data : []
      setShipments(nextShipments)

      if (nextShipments.length === 0) {
        setSelectedShipmentId(null)
        return
      }

      setSelectedShipmentId((currentId) =>
        nextShipments.some((shipment) => shipment.id === currentId)
          ? currentId
          : null
      )
    } catch (requestError) {
      console.error(requestError)
      setShipmentError('Unable to load shipments.')
    } finally {
      setShipmentsLoading(false)
    }
  }

  async function loadUsers() {
    setUsersLoading(true)
    setUserError('')

    try {
      const response = await getUsers()
      const nextUsers = Array.isArray(response.data) ? response.data : []
      setUsers(nextUsers)

      if (nextUsers.length === 0) {
        setSelectedUserId(null)
        return
      }

      setSelectedUserId((currentId) =>
        nextUsers.some((user) => user.id === currentId) ? currentId : nextUsers[0].id
      )
    } catch (requestError) {
      console.error(requestError)
      setUserError('Unable to load users.')
    } finally {
      setUsersLoading(false)
    }
  }

  const filteredShipments = shipments.filter((shipment) => {
    const text = [
      shipment.trackingId,
      shipment.senderDetails,
      shipment.receiverDetails,
      shipment.status,
      shipment.origin,
      shipment.destination,
      shipment.pickupAddress,
      shipment.deliveryAddress,
      shipment.assignedCourier,
      shipment.createdBy,
      shipment.containerNumber,
      shipment.vesselName,
      shipment.packageType,
      shipment.packageWeight,
      shipment.cargoType,
      shipment.paymentOption,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      shipmentSearch.trim().length === 0 ||
      text.includes(shipmentSearch.trim().toLowerCase())
    const matchesStatus =
      statusFilter === 'ALL' || shipment.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const filteredUsers = users.filter((user) => {
    const text = [
      user.username,
      normalizeRole(user.role),
      user.blocked ? 'blocked' : 'active',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return (
      userSearch.trim().length === 0 || text.includes(userSearch.trim().toLowerCase())
    )
  })

  const selectedUserShipments = selectedUser
    ? shipments.filter(
        (shipment) =>
          normalizeText(shipment.createdBy) === normalizeText(selectedUser.username)
      )
    : []

  const shipmentStats = [
    { label: 'Total shipments', value: shipments.length },
    {
      label: 'In active delivery',
      value: shipments.filter((shipment) =>
        ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(shipment.status)
      ).length,
    },
    {
      label: 'Delivered',
      value: shipments.filter((shipment) => shipment.status === 'DELIVERED').length,
    },
    {
      label: 'Cancelled / failed',
      value: shipments.filter((shipment) =>
        ['CANCELLED', 'FAILED'].includes(shipment.status)
      ).length,
    },
  ]

  const userStats = [
    { label: 'Total users', value: users.length },
    {
      label: 'Admin accounts',
      value: users.filter((user) => normalizeRole(user.role) === 'ADMIN').length,
    },
    {
      label: 'Customer accounts',
      value: users.filter((user) => normalizeRole(user.role) === 'USER').length,
    },
    {
      label: 'Blocked accounts',
      value: users.filter((user) => user.blocked).length,
    },
  ]

  const userOptions = users.filter((user) => normalizeRole(user.role) === 'USER')

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const handleCreateChange = ({ target }) => {
    setCreateForm((current) => ({ ...current, [target.name]: target.value }))
  }

  const handleShipmentDraftChange = ({ target }) => {
    setShipmentDraft((current) => ({ ...current, [target.name]: target.value }))
  }

  const openShipmentDetails = (shipmentId) => {
    setSelectedShipmentId(shipmentId)
    setIsShipmentDetailsOpen(true)
  }

  const closeShipmentDetails = () => {
    setIsShipmentDetailsOpen(false)
  }

  const openUserProfile = (userId) => {
    setSelectedUserId(userId)
    setIsUserProfileOpen(true)
  }

  const closeUserProfile = () => {
    setIsUserProfileOpen(false)
  }

  const handleCreateShipment = async (event) => {
    event.preventDefault()
    setCreateLoading(true)
    setCreateError('')
    setCreateNotice('')

    try {
      const response = await createShipment({
        ...createForm,
        createdBy: createForm.createdBy.trim() || session.username,
        assignedCourier: createForm.assignedCourier.trim(),
        origin: createForm.pickupAddress.trim(),
        destination: createForm.deliveryAddress.trim(),
        estimatedDeliveryAt: createForm.estimatedDeliveryAt || null,
      })

      const createdShipment = response.data
      setShipments((current) => [createdShipment, ...current])
      setSelectedShipmentId(createdShipment.id)
      setIsShipmentDetailsOpen(true)
      setCreateForm(SHIPMENT_FORM_DEFAULTS)
      setCreateNotice(
        createdShipment.trackingId
          ? `Shipment ${createdShipment.trackingId} created.`
          : 'Shipment created. Tracking ID will be assigned after status progression.'
      )
    } catch (requestError) {
      console.error(requestError)
      setCreateError('Shipment could not be created.')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleFindTrackingId = async () => {
    const normalizedTrackingId = trackingQuery.trim().toUpperCase()

    if (!normalizedTrackingId) {
      setShipmentError('Enter a tracking ID to search.')
      return
    }

    setTrackingLoading(true)
    setShipmentError('')
    setShipmentNotice('')

    try {
      const response = await getShipmentByTrackingId(normalizedTrackingId)
      const shipment = response.data

      setSelectedShipmentId(shipment.id)
      setIsShipmentDetailsOpen(true)
      setShipmentNotice(`Tracking ID ${normalizedTrackingId} found.`)
    } catch (requestError) {
      console.error(requestError)
      setShipmentError('No shipment found for that tracking ID.')
    } finally {
      setTrackingLoading(false)
    }
  }

  const handleQuickStatusChange = async (shipmentId, nextStatus) => {
    setActionShipmentId(shipmentId)
    setShipmentError('')
    setShipmentNotice('')

    try {
      const response = await updateStatus(shipmentId, nextStatus)
      const updatedShipment = response.data
      syncShipment(updatedShipment)
      setShipmentNotice(`Shipment status updated to ${formatStatus(nextStatus)}.`)
    } catch (requestError) {
      console.error(requestError)
      setShipmentError('Status could not be updated.')
    } finally {
      setActionShipmentId(null)
    }
  }

  const handleSaveShipmentDetails = async () => {
    if (!selectedShipment) {
      return
    }

    setActionShipmentId(selectedShipment.id)
    setShipmentError('')
    setShipmentNotice('')

    try {
      const response = await updateShipment(selectedShipment.id, {
        ...shipmentDraft,
        estimatedDeliveryAt: shipmentDraft.estimatedDeliveryAt || null,
      })
      const updatedShipment = response.data
      syncShipment(updatedShipment)
      setShipmentNotice('Shipment details saved.')
    } catch (requestError) {
      console.error(requestError)
      setShipmentError('Shipment details could not be saved.')
    } finally {
      setActionShipmentId(null)
    }
  }

  const handleDeleteShipment = async (shipment) => {
    const confirmed = window.confirm(
      `Delete shipment ${shipment.trackingId || shipment.containerNumber || shipment.id}?`
    )

    if (!confirmed) {
      return
    }

    setActionShipmentId(shipment.id)
    setShipmentError('')
    setShipmentNotice('')

    try {
      await deleteShipment(shipment.id)
      setShipments((current) => current.filter((item) => item.id !== shipment.id))
      setSelectedShipmentId((current) => (current === shipment.id ? null : current))
      if (selectedShipmentId === shipment.id) {
        setIsShipmentDetailsOpen(false)
      }
      setShipmentNotice('Shipment deleted.')
    } catch (requestError) {
      console.error(requestError)
      setShipmentError('Shipment could not be deleted.')
    } finally {
      setActionShipmentId(null)
    }
  }

  const handleToggleUserBlock = async (user) => {
    setActionUserId(user.id)
    setUserError('')
    setUserNotice('')

    try {
      const response = await updateUserStatus(user.id, !user.blocked)
      const updatedUser = response.data

      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === updatedUser.id ? updatedUser : currentUser
        )
      )
      setSelectedUserId(updatedUser.id)
      setUserNotice(
        `${updatedUser.username} is now ${updatedUser.blocked ? 'blocked' : 'active'}.`
      )
    } catch (requestError) {
      console.error(requestError)
      setUserError('User status could not be updated.')
    } finally {
      setActionUserId(null)
    }
  }

  function syncShipment(updatedShipment) {
    setShipments((currentShipments) =>
      currentShipments.map((shipment) =>
        shipment.id === updatedShipment.id ? updatedShipment : shipment
      )
    )
    setSelectedShipmentId(updatedShipment.id)
  }

  return (
    <div className="dashboard-page dashboard-page--admin">
      <div className="dashboard-shell dashboard-shell--fluid">
        <header className="dashboard-topbar">
          <div>
            <div className="brand-mark">ShipTrack</div>
            <p className="topbar-copy">{session.username}</p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className={`button ${activeTab === 'shipments' ? 'button--primary' : 'button--ghost'}`}
              onClick={() => setActiveTab('shipments')}
            >
              Shipments
            </button>
            <button
              type="button"
              className={`button ${activeTab === 'create' ? 'button--primary' : 'button--ghost'}`}
              onClick={() => setActiveTab('create')}
            >
              Create Shipment
            </button>
            <button
              type="button"
              className={`button ${activeTab === 'users' ? 'button--primary' : 'button--ghost'}`}
              onClick={() => setActiveTab('users')}
            >
              Users
            </button>
            <button type="button" className="button button--ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="stats-grid">
          {(activeTab === 'users' ? userStats : shipmentStats).map((item) => (
            <article key={item.label} className="stat-card">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </div>

        {activeTab === 'shipments' ? (
          <section className="admin-section">
            <div className="admin-grid admin-grid--full">
              <article className="toolbar-card admin-card admin-table-card">
                <div className="toolbar-heading">
                  <div>
                    <h2>All shipments</h2>
                    <p>{filteredShipments.length} records match the current filters.</p>
                  </div>
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => void loadShipments()}
                  >
                    Refresh
                  </button>
                </div>

                <div className="admin-table-toolbar">
                  <label className="form-field admin-search-field">
                    <span className="field-label">Search all shipments</span>
                    <input
                      className="control-input"
                      value={shipmentSearch}
                      onChange={(event) => setShipmentSearch(event.target.value)}
                      placeholder="Tracking ID, sender, receiver, route, courier, container"
                    />
                  </label>

                  <label className="form-field admin-search-field">
                    <span className="field-label">Status</span>
                    <select
                      className="control-input"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value)}
                    >
                      <option value="ALL">All statuses</option>
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field admin-search-field">
                    <span className="field-label">Open exact tracking ID</span>
                    <div className="inline-action">
                      <input
                        className="control-input"
                        value={trackingQuery}
                        onChange={(event) => setTrackingQuery(event.target.value)}
                        placeholder="e.g. ST-91AB34EF"
                      />
                      <button
                        type="button"
                        className="button button--primary"
                        onClick={handleFindTrackingId}
                        disabled={trackingLoading}
                      >
                        {trackingLoading ? 'Finding...' : 'Find'}
                      </button>
                    </div>
                  </label>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>User</th>
                        <th>Route</th>
                        <th>Status</th>
                        <th>Courier</th>
                        <th>Updated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shipmentsLoading ? (
                        <tr>
                          <td colSpan="7" className="table-empty">
                            Loading shipments...
                          </td>
                        </tr>
                      ) : filteredShipments.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="table-empty">
                            No shipments match the current search.
                          </td>
                        </tr>
                      ) : (
                        filteredShipments.map((shipment) => (
                          <tr
                            key={shipment.id}
                            className={
                              shipment.id === selectedShipmentId ? 'admin-table__row--active' : ''
                            }
                          >
                            <td>
                              <button
                                type="button"
                                className="table-link"
                                onClick={() => openShipmentDetails(shipment.id)}
                              >
                                {shipment.trackingId || 'Pending assignment'}
                              </button>
                            </td>
                            <td>{shipment.createdBy || 'Admin entry'}</td>
                            <td>{formatRoute(shipment)}</td>
                            <td>
                              <select
                                className="table-select"
                                value={shipment.status || 'PENDING'}
                                onChange={(event) =>
                                  void handleQuickStatusChange(shipment.id, event.target.value)
                                }
                                disabled={actionShipmentId === shipment.id}
                              >
                                {STATUS_OPTIONS.map((status) => (
                                  <option key={status} value={status}>
                                    {formatStatus(status)}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>{shipment.assignedCourier || 'Unassigned'}</td>
                            <td>{formatDateTime(shipment.updatedAt)}</td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="button button--ghost button--sm"
                                  onClick={() => openShipmentDetails(shipment.id)}
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="button button--danger button--sm"
                                  onClick={() => void handleDeleteShipment(shipment)}
                                  disabled={actionShipmentId === shipment.id}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          </section>
        ) : activeTab === 'create' ? (
          <section className="admin-section">
            {createError && (
              <div className="feedback-banner feedback-banner--error">{createError}</div>
            )}
            {createNotice && (
              <div className="feedback-banner feedback-banner--success">{createNotice}</div>
            )}

            <article className="toolbar-card admin-card">
              <div className="toolbar-heading">
                <div>
                  <h2>Create shipment</h2>
                  <p>Manual admin entry for sender, receiver, route, and delivery operations.</p>
                </div>
              </div>

              <form className="admin-form" onSubmit={handleCreateShipment}>
                <div className="admin-form-grid">
                  <label className="form-field">
                    <span className="field-label">Linked user</span>
                    <input
                      list="shiptrack-usernames"
                      name="createdBy"
                      className="control-input"
                      value={createForm.createdBy}
                      onChange={handleCreateChange}
                      placeholder="Username linked to this shipment"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Assigned courier</span>
                    <input
                      name="assignedCourier"
                      className="control-input"
                      value={createForm.assignedCourier}
                      onChange={handleCreateChange}
                      placeholder="Courier or driver name"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Sender details</span>
                    <input
                      name="senderDetails"
                      className="control-input"
                      value={createForm.senderDetails}
                      onChange={handleCreateChange}
                      required
                      placeholder="Name, phone, and sender reference"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Receiver details</span>
                    <input
                      name="receiverDetails"
                      className="control-input"
                      value={createForm.receiverDetails}
                      onChange={handleCreateChange}
                      required
                      placeholder="Name, phone, and delivery contact"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Package type</span>
                    <input
                      name="packageType"
                      className="control-input"
                      value={createForm.packageType}
                      onChange={handleCreateChange}
                      required
                      placeholder="Parcel, pallet, crate, documents"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Package weight</span>
                    <input
                      name="packageWeight"
                      className="control-input"
                      value={createForm.packageWeight}
                      onChange={handleCreateChange}
                      placeholder="e.g. 14 kg"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Cargo type</span>
                    <input
                      name="cargoType"
                      className="control-input"
                      value={createForm.cargoType}
                      onChange={handleCreateChange}
                      placeholder="General goods, refrigerated, fragile"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Payment option</span>
                    <select
                      name="paymentOption"
                      className="control-input"
                      value={createForm.paymentOption}
                      onChange={handleCreateChange}
                    >
                      <option value="COD">Cash on Delivery</option>
                      <option value="PREPAID">Prepaid</option>
                      <option value="ACCOUNT">Business Account</option>
                    </select>
                  </label>

                  <label className="form-field">
                    <span className="field-label">Container number</span>
                    <input
                      name="containerNumber"
                      className="control-input"
                      value={createForm.containerNumber}
                      onChange={handleCreateChange}
                      placeholder="Container or manifest number"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Vessel name</span>
                    <input
                      name="vesselName"
                      className="control-input"
                      value={createForm.vesselName}
                      onChange={handleCreateChange}
                      placeholder="Optional vessel or vehicle reference"
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">Estimated delivery</span>
                    <input
                      type="datetime-local"
                      name="estimatedDeliveryAt"
                      className="control-input"
                      value={createForm.estimatedDeliveryAt}
                      onChange={handleCreateChange}
                    />
                  </label>

                  <label className="form-field form-field--full">
                    <span className="field-label">Pickup address</span>
                    <textarea
                      name="pickupAddress"
                      className="control-input control-textarea"
                      value={createForm.pickupAddress}
                      onChange={handleCreateChange}
                      required
                      rows="3"
                      placeholder="Street, building, and pickup instructions"
                    />
                  </label>

                  <label className="form-field form-field--full">
                    <span className="field-label">Delivery address</span>
                    <textarea
                      name="deliveryAddress"
                      className="control-input control-textarea"
                      value={createForm.deliveryAddress}
                      onChange={handleCreateChange}
                      required
                      rows="3"
                      placeholder="Street, building, and delivery instructions"
                    />
                  </label>
                </div>

                <div className="panel-actions">
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => setCreateForm(SHIPMENT_FORM_DEFAULTS)}
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="button button--primary"
                    disabled={createLoading}
                  >
                    {createLoading ? 'Creating...' : 'Create Shipment'}
                  </button>
                </div>
              </form>

              <datalist id="shiptrack-usernames">
                {userOptions.map((user) => (
                  <option key={user.id} value={user.username} />
                ))}
              </datalist>
            </article>
          </section>
        ) : (
          <section className="admin-section">
            <div className="admin-grid admin-grid--full">
              <article className="toolbar-card admin-card admin-table-card">
                <div className="toolbar-heading">
                  <div>
                    <h2>All users</h2>
                    <p>Search accounts, inspect status, and open the shipments linked to a user.</p>
                  </div>
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => void loadUsers()}
                  >
                    Refresh
                  </button>
                </div>

                {userError && (
                  <div className="feedback-banner feedback-banner--error">{userError}</div>
                )}
                {userNotice && (
                  <div className="feedback-banner feedback-banner--success">{userNotice}</div>
                )}

                <label className="form-field admin-search-field">
                  <span className="field-label">Search users</span>
                  <input
                    className="control-input"
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search username, role, or account state"
                  />
                </label>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Shipments</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading ? (
                        <tr>
                          <td colSpan="5" className="table-empty">
                            Loading users...
                          </td>
                        </tr>
                      ) : filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="table-empty">
                            No users match the current search.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => {
                          const linkedShipmentCount = shipments.filter(
                            (shipment) =>
                              normalizeText(shipment.createdBy) === normalizeText(user.username)
                          ).length

                          return (
                            <tr
                              key={user.id}
                              className={
                                user.id === selectedUserId ? 'admin-table__row--active' : ''
                              }
                            >
                              <td>
                                <button
                                  type="button"
                                  className="table-link"
                                  onClick={() => openUserProfile(user.id)}
                                >
                                  {user.username}
                                </button>
                              </td>
                              <td>{USER_ROLE_LABELS[normalizeRole(user.role)] || user.role}</td>
                              <td>{user.blocked ? 'Blocked' : 'Active'}</td>
                              <td>{linkedShipmentCount}</td>
                              <td>
                                <div className="table-actions">
                                  <button
                                    type="button"
                                    className="button button--ghost button--sm"
                                    onClick={() => openUserProfile(user.id)}
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    className="button button--primary button--sm"
                                    onClick={() => void handleToggleUserBlock(user)}
                                    disabled={actionUserId === user.id}
                                  >
                                    {user.blocked ? 'Unblock' : 'Block'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          </section>
        )}
      </div>

      <ShipmentDetailsModal
        isOpen={isShipmentDetailsOpen}
        shipment={selectedShipment}
        shipmentDraft={shipmentDraft}
        onClose={closeShipmentDetails}
        onChange={handleShipmentDraftChange}
        onSave={() => void handleSaveShipmentDetails()}
        isSaving={actionShipmentId === selectedShipment?.id}
      />
      <UserProfileModal
        isOpen={isUserProfileOpen}
        user={selectedUser}
        linkedShipments={selectedUserShipments}
        onClose={closeUserProfile}
        onToggleBlock={() => selectedUser && void handleToggleUserBlock(selectedUser)}
        onOpenShipment={(shipmentId) => {
          closeUserProfile()
          setActiveTab('shipments')
          openShipmentDetails(shipmentId)
        }}
        isSaving={actionUserId === selectedUser?.id}
      />
    </div>
  )
}

function ShipmentDetailsModal({
  isOpen,
  shipment,
  shipmentDraft,
  onClose,
  onChange,
  onSave,
  isSaving,
}) {
  if (!isOpen || !shipment) {
    return null
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <article
        className="toolbar-card admin-card modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div className="toolbar-heading">
            <div>
              <h2>Shipment details</h2>
              <p>Inspect metadata, edit operations fields, and review shipment timestamps.</p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close shipment details"
          >
            ×
          </button>
        </div>

        <div className="detail-stack">
          <div className="detail-header">
            <div>
              <div className="detail-eyebrow">Selected shipment</div>
              <h3>{shipment.trackingId || 'Tracking pending'}</h3>
            </div>
            <span className={`status-pill status-pill--${shipment.status?.toLowerCase() || 'pending'}`}>
              {formatStatus(shipment.status || 'PENDING')}
            </span>
          </div>

          <div className="detail-grid">
            {SHIPMENT_DETAIL_FIELDS.map((field) => (
              <div key={field.key} className="detail-item">
                <span>{field.label}</span>
                <strong>{shipment[field.key] || 'Not provided'}</strong>
              </div>
            ))}
            <div className="detail-item">
              <span>Pickup address</span>
              <strong>{shipment.pickupAddress || shipment.origin || 'Not provided'}</strong>
            </div>
            <div className="detail-item">
              <span>Drop address</span>
              <strong>{shipment.deliveryAddress || shipment.destination || 'Not provided'}</strong>
            </div>
            <div className="detail-item">
              <span>Current location</span>
              <strong>{getCurrentLocation(shipment)}</strong>
            </div>
            <div className="detail-item">
              <span>Estimated delivery</span>
              <strong>{formatDateTime(shipment.estimatedDeliveryAt)}</strong>
            </div>
          </div>

          <div className="admin-form-grid">
            <label className="form-field">
              <span className="field-label">Status</span>
              <select
                name="status"
                className="control-input"
                value={shipmentDraft.status}
                onChange={onChange}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span className="field-label">Assigned courier</span>
              <input
                name="assignedCourier"
                className="control-input"
                value={shipmentDraft.assignedCourier}
                onChange={onChange}
                placeholder="Courier or driver"
              />
            </label>

            <label className="form-field">
              <span className="field-label">Container number</span>
              <input
                name="containerNumber"
                className="control-input"
                value={shipmentDraft.containerNumber}
                onChange={onChange}
                placeholder="Container reference"
              />
            </label>

            <label className="form-field">
              <span className="field-label">Vessel name</span>
              <input
                name="vesselName"
                className="control-input"
                value={shipmentDraft.vesselName}
                onChange={onChange}
                placeholder="Vessel or vehicle"
              />
            </label>

            <label className="form-field">
              <span className="field-label">Estimated delivery</span>
              <input
                type="datetime-local"
                name="estimatedDeliveryAt"
                className="control-input"
                value={shipmentDraft.estimatedDeliveryAt}
                onChange={onChange}
              />
            </label>
          </div>

          <div className="detail-timeline">
            <div className="detail-timeline__item">
              <span>Created</span>
              <strong>{formatDateTime(shipment.createdAt)}</strong>
            </div>
            <div className="detail-timeline__item">
              <span>Last updated</span>
              <strong>{formatDateTime(shipment.updatedAt)}</strong>
            </div>
          </div>

          <div className="panel-actions">
            <button type="button" className="button button--ghost" onClick={onClose}>
              Close
            </button>
            <button type="button" className="button button--primary" onClick={onSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}

function UserProfileModal({
  isOpen,
  user,
  linkedShipments,
  onClose,
  onToggleBlock,
  onOpenShipment,
  isSaving,
}) {
  if (!isOpen || !user) {
    return null
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <article
        className="toolbar-card admin-card modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div className="toolbar-heading">
            <div>
              <h2>User profile</h2>
              <p>Profile details and shipments linked to the selected user.</p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close user profile"
          >
            ×
          </button>
        </div>

        <div className="detail-stack">
          <div className="detail-header">
            <div>
              <div className="detail-eyebrow">Selected user</div>
              <h3>{user.username}</h3>
            </div>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span>Role</span>
              <strong>{USER_ROLE_LABELS[normalizeRole(user.role)] || user.role}</strong>
            </div>
            <div className="detail-item">
              <span>Linked shipments</span>
              <strong>{linkedShipments.length}</strong>
            </div>
          </div>

          <div className="panel-actions">
            <button type="button" className="button button--ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={onToggleBlock}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : user.blocked ? 'Unblock User' : 'Block User'}
            </button>
          </div>

          <div className="linked-shipments">
            <div className="detail-eyebrow">Linked shipments</div>
            {linkedShipments.length === 0 ? (
              <div className="empty-panel">No shipments currently linked to this user.</div>
            ) : (
              linkedShipments.map((shipment) => (
                <button
                  type="button"
                  key={shipment.id}
                  className="linked-shipment-card"
                  onClick={() => onOpenShipment(shipment.id)}
                >
                  <div>
                    <strong>{shipment.trackingId || 'Tracking pending'}</strong>
                    <span>{formatRoute(shipment)}</span>
                  </div>
                  <span>{formatStatus(shipment.status || 'PENDING')}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </article>
    </div>
  )
}

function formatStatus(status) {
  return String(status || 'PENDING')
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function formatRoute(shipment) {
  const origin = shipment.pickupAddress || shipment.origin || 'Unknown pickup'
  const destination =
    shipment.deliveryAddress || shipment.destination || 'Unknown drop'
  return `${origin} -> ${destination}`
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

function toDateTimeLocalValue(value) {
  if (!value) {
    return ''
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function normalizeRole(role) {
  const normalized = String(role || '').toUpperCase()

  if (normalized.includes('ADMIN')) {
    return 'ADMIN'
  }

  if (normalized.includes('USER')) {
    return 'USER'
  }

  return normalized
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

function getCurrentLocation(shipment) {
  const status = String(shipment.status || '').toUpperCase()

  if (status === 'DELIVERED') {
    return shipment.deliveryAddress || shipment.destination || 'Delivered'
  }

  if (status === 'OUT_FOR_DELIVERY') {
    return shipment.deliveryAddress || shipment.destination || 'Out for delivery'
  }

  if (status === 'PICKED_UP') {
    return shipment.pickupAddress || shipment.origin || 'Picked up'
  }

  if (status === 'IN_TRANSIT' || status === 'RELEASED') {
    return shipment.destination
      ? `Moving toward ${shipment.destination}`
      : 'In transit'
  }

  if (status === 'CANCELLED') {
    return 'Shipment cancelled'
  }

  if (status === 'FAILED') {
    return 'Delivery failed'
  }

  if (status === 'DELAYED') {
    return 'Delivery delayed'
  }

  return shipment.origin || shipment.pickupAddress || 'Awaiting dispatch'
}

export default AdminDashboard
