package com.shiptrack.shiptrack_backend.dto;

import java.time.LocalDateTime;

public class ShipmentUpdateRequest {

    private String status;
    private String assignedCourier;
    private String containerNumber;
    private String vesselName;
    private LocalDateTime estimatedDeliveryAt;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAssignedCourier() {
        return assignedCourier;
    }

    public void setAssignedCourier(String assignedCourier) {
        this.assignedCourier = assignedCourier;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getVesselName() {
        return vesselName;
    }

    public void setVesselName(String vesselName) {
        this.vesselName = vesselName;
    }

    public LocalDateTime getEstimatedDeliveryAt() {
        return estimatedDeliveryAt;
    }

    public void setEstimatedDeliveryAt(LocalDateTime estimatedDeliveryAt) {
        this.estimatedDeliveryAt = estimatedDeliveryAt;
    }
}
