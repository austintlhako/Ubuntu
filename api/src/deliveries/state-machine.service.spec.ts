import { BadRequestException } from '@nestjs/common';
import { DeliveryStatus } from '@prisma/client';
import { StateMachineService } from './state-machine.service.js';

describe('StateMachineService', () => {
  let service: StateMachineService;

  beforeEach(() => {
    service = new StateMachineService();
  });

  describe('valid transitions', () => {
    it.each([
      [DeliveryStatus.PENDING, DeliveryStatus.ASSIGNED],
      [DeliveryStatus.PENDING, DeliveryStatus.CANCELLED],
      [DeliveryStatus.ASSIGNED, DeliveryStatus.PICKED_UP],
      [DeliveryStatus.ASSIGNED, DeliveryStatus.PENDING],
      [DeliveryStatus.ASSIGNED, DeliveryStatus.CANCELLED],
      [DeliveryStatus.PICKED_UP, DeliveryStatus.OUT_FOR_DELIVERY],
      [DeliveryStatus.OUT_FOR_DELIVERY, DeliveryStatus.DELIVERED],
    ])('allows %s -> %s', (current, next) => {
      expect(service.validateTransition(current, next)).toBe(true);
    });
  });

  describe('illegal jumps', () => {
    it.each([
      [DeliveryStatus.PENDING, DeliveryStatus.DELIVERED],
      [DeliveryStatus.PENDING, DeliveryStatus.OUT_FOR_DELIVERY],
      [DeliveryStatus.OUT_FOR_DELIVERY, DeliveryStatus.CANCELLED],
      [DeliveryStatus.PICKED_UP, DeliveryStatus.CANCELLED],
      [DeliveryStatus.DELIVERED, DeliveryStatus.PENDING],
      [DeliveryStatus.CANCELLED, DeliveryStatus.ASSIGNED],
    ])('throws BadRequestException on %s -> %s', (current, next) => {
      expect(() => service.validateTransition(current, next)).toThrow(
        BadRequestException,
      );
      expect(() => service.validateTransition(current, next)).toThrow(
        `Invalid status transition from ${current} to ${next}`,
      );
    });
  });

  describe('getAllowedTransitions', () => {
    it('returns expected transitions and empty arrays for terminal states', () => {
      expect(service.getAllowedTransitions(DeliveryStatus.PENDING)).toEqual([
        DeliveryStatus.ASSIGNED,
        DeliveryStatus.CANCELLED,
      ]);
      expect(service.getAllowedTransitions(DeliveryStatus.ASSIGNED)).toEqual([
        DeliveryStatus.PICKED_UP,
        DeliveryStatus.PENDING,
        DeliveryStatus.CANCELLED,
      ]);
      expect(service.getAllowedTransitions(DeliveryStatus.PICKED_UP)).toEqual([
        DeliveryStatus.OUT_FOR_DELIVERY,
      ]);
      expect(
        service.getAllowedTransitions(DeliveryStatus.OUT_FOR_DELIVERY),
      ).toEqual([DeliveryStatus.DELIVERED]);
      expect(service.getAllowedTransitions(DeliveryStatus.DELIVERED)).toEqual(
        [],
      );
      expect(service.getAllowedTransitions(DeliveryStatus.CANCELLED)).toEqual(
        [],
      );
    });
  });
});
