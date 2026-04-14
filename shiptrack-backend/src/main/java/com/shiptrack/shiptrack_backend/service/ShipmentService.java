package com.shiptrack.shiptrack_backend.service;

import com.shiptrack.shiptrack_backend.dto.ShipmentUpdateRequest;
import com.shiptrack.shiptrack_backend.model.Shipment;
import com.shiptrack.shiptrack_backend.repository.ShipmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ShipmentService {

    private final ShipmentRepository repository;

    public ShipmentService(ShipmentRepository repository) {
        this.repository = repository;
    }

    public List<Shipment> getShipments(String createdBy) {
        if (createdBy == null || createdBy.isBlank()) {
            return repository.findAllByOrderByUpdatedAtDesc();
        }

        return repository.findByCreatedByIgnoreCaseOrderByUpdatedAtDesc(createdBy.trim());
    }

    public Shipment getShipmentByTrackingId(String trackingId) {
        return repository.findByTrackingIdIgnoreCase(trackingId.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found"));
    }

    public Shipment createShipment(Shipment shipment) {
        shipment.setId(null);
        shipment.setStatus("PENDING");
        shipment.setTrackingId(null);

        if (shipment.getCreatedAt() == null) {
            shipment.setCreatedAt(LocalDateTime.now());
        }

        shipment.setUpdatedAt(LocalDateTime.now());

        return repository.save(shipment);
    }

    public Shipment updateStatus(Long id, String status) {
        Shipment shipment = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found"));

        String normalizedStatus = normalizeStatus(status);

        if (shipment.getTrackingId() == null
                && (normalizedStatus.equals("APPROVED") || normalizedStatus.equals("RELEASED"))) {
            shipment.setTrackingId(generateTrackingId());
        }

        shipment.setStatus(normalizedStatus);
        shipment.setUpdatedAt(LocalDateTime.now());
        return repository.save(shipment);
    }

    public Shipment updateShipment(Long id, ShipmentUpdateRequest request) {
        Shipment shipment = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found"));

        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            String normalizedStatus = normalizeStatus(request.getStatus());

            if (shipment.getTrackingId() == null
                    && (normalizedStatus.equals("APPROVED")
                    || normalizedStatus.equals("IN_TRANSIT")
                    || normalizedStatus.equals("OUT_FOR_DELIVERY")
                    || normalizedStatus.equals("DELIVERED")
                    || normalizedStatus.equals("RELEASED"))) {
                shipment.setTrackingId(generateTrackingId());
            }

            shipment.setStatus(normalizedStatus);
        }

        if (request.getAssignedCourier() != null) {
            shipment.setAssignedCourier(request.getAssignedCourier().trim());
        }

        if (request.getContainerNumber() != null && !request.getContainerNumber().isBlank()) {
            shipment.setContainerNumber(request.getContainerNumber().trim());
        }

        if (request.getVesselName() != null && !request.getVesselName().isBlank()) {
            shipment.setVesselName(request.getVesselName().trim());
        }

        shipment.setEstimatedDeliveryAt(request.getEstimatedDeliveryAt());

        shipment.setUpdatedAt(LocalDateTime.now());
        return repository.save(shipment);
    }

    public void deleteShipment(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Shipment not found");
        }

        repository.deleteById(id);
    }

    private String normalizeStatus(String status) {
        String normalizedStatus = String.valueOf(status).trim().toUpperCase();

        if (!normalizedStatus.equals("PENDING")
                && !normalizedStatus.equals("APPROVED")
                && !normalizedStatus.equals("PICKED_UP")
                && !normalizedStatus.equals("IN_TRANSIT")
                && !normalizedStatus.equals("OUT_FOR_DELIVERY")
                && !normalizedStatus.equals("DELIVERED")
                && !normalizedStatus.equals("DELAYED")
                && !normalizedStatus.equals("FAILED")
                && !normalizedStatus.equals("CANCELLED")
                && !normalizedStatus.equals("RELEASED")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid shipment status");
        }

        return normalizedStatus;
    }

    private String generateTrackingId() {
        return "ST-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
