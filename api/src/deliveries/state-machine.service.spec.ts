import { BadRequestException } from '@nestjs/common';
import { DeliveryStatus } from '@prisma/client';
import { StateMachineService } from './state-machine.service.js';

describe('StateMachineService', () => {
  let service: StateMachineService;

  beforeEach(() => {
    service = new StateMachineService();
  });

  it('allows valid forward and reassignment transitions', () => {
    expect(
      service.validateTransition(
        DeliveryStatus.PENDING,
        DeliveryStatus.ASSIGNED,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.PENDING,
        DeliveryStatus.CANCELLED,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.ASSIGNED,
        DeliveryStatus.PICKED_UP,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.ASSIGNED,
        DeliveryStatus.PENDING,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.ASSIGNED,
        DeliveryStatus.CANCELLED,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.PICKED_UP,
        DeliveryStatus.OUT_FOR_DELIVERY,
      ),
    ).toBe(true);
    expect(
      service.validateTransition(
        DeliveryStatus.OUT_FOR_DELIVERY,
        DeliveryStatus.DELIVERED,
      ),
    ).toBe(true);
  });

  it('throws BadRequestException on invalid state jumps', () => {
    expect(() =>
      service.validateTransition(
        DeliveryStatus.PENDING,
        DeliveryStatus.DELIVERED,
      ),
    ).toThrow(BadRequestException);

    expect(() =>
      service.validateTransition(
        DeliveryStatus.PENDING,
        DeliveryStatus.DELIVERED,
      ),
    ).toThrow('Invalid status transition from PENDING to DELIVERED');

    expect(() =>
      service.validateTransition(
        DeliveryStatus.OUT_FOR_DELIVERY,
        DeliveryStatus.CANCELLED,
      ),
    ).toThrow('Invalid status transition from OUT_FOR_DELIVERY to CANCELLED');

    expect(() =>
      service.validateTransition(
        DeliveryStatus.PICKED_UP,
        DeliveryStatus.CANCELLED,
      ),
    ).toThrow('Invalid status transition from PICKED_UP to CANCELLED');
  });

  it('blocks all transitions out of terminal states', () => {
    expect(service.getAllowedTransitions(DeliveryStatus.DELIVERED)).toEqual([]);
    expect(service.getAllowedTransitions(DeliveryStatus.CANCELLED)).toEqual([]);

    expect(() =>
      service.validateTransition(
        DeliveryStatus.DELIVERED,
        DeliveryStatus.PENDING,
      ),
    ).toThrow('Invalid status transition from DELIVERED to PENDING');

    expect(() =>
      service.validateTransition(
        DeliveryStatus.CANCELLED,
        DeliveryStatus.ASSIGNED,
      ),
    ).toThrow('Invalid status transition from CANCELLED to ASSIGNED');
  });

  it('returns expected allowed transitions per status', () => {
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
  });
});
