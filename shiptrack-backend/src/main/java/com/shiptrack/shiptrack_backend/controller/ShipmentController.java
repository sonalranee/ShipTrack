package com.shiptrack.shiptrack_backend.controller;

import com.shiptrack.shiptrack_backend.dto.ShipmentStatusUpdateRequest;
import com.shiptrack.shiptrack_backend.dto.ShipmentUpdateRequest;
import com.shiptrack.shiptrack_backend.model.Shipment;
import com.shiptrack.shiptrack_backend.service.ShipmentService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shipments")
@CrossOrigin(origins = "http://localhost:5173")
public class ShipmentController {

    private final ShipmentService shipmentService;

    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @GetMapping
    public List<Shipment> getAll(@RequestParam(required = false) String createdBy) {
        return shipmentService.getShipments(createdBy);
    }

    @GetMapping("/track/{trackingId}")
    public Shipment getByTrackingId(@PathVariable String trackingId) {
        return shipmentService.getShipmentByTrackingId(trackingId);
    }

    @PostMapping
    public Shipment create(@RequestBody Shipment shipment) {
        return shipmentService.createShipment(shipment);
    }

    @PutMapping("/{id}/status")
    public Shipment updateStatus(@PathVariable Long id, @RequestBody ShipmentStatusUpdateRequest request) {
        return shipmentService.updateStatus(id, request.getStatus());
    }

    @PutMapping("/{id}")
    public Shipment updateShipment(@PathVariable Long id, @RequestBody ShipmentUpdateRequest request) {
        return shipmentService.updateShipment(id, request);
    }

    @DeleteMapping("/{id}")
    public void deleteShipment(@PathVariable Long id) {
        shipmentService.deleteShipment(id);
    }
}
