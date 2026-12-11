import { BadRequestException, Injectable } from '@nestjs/common';
import { DeliveryStatus } from '@prisma/client';

const TRANSITION_MATRIX: Readonly<
  Record<DeliveryStatus, readonly DeliveryStatus[]>
> = {
  [DeliveryStatus.PENDING]: [
    DeliveryStatus.ASSIGNED,
    DeliveryStatus.CANCELLED,
  ],
  [DeliveryStatus.ASSIGNED]: [
    DeliveryStatus.PICKED_UP,
    DeliveryStatus.PENDING,
    DeliveryStatus.CANCELLED,
  ],
  [DeliveryStatus.PICKED_UP]: [DeliveryStatus.OUT_FOR_DELIVERY],
  [DeliveryStatus.OUT_FOR_DELIVERY]: [DeliveryStatus.DELIVERED],
  [DeliveryStatus.DELIVERED]: [],
  [DeliveryStatus.CANCELLED]: [],
};

@Injectable()
export class StateMachineService {
  /**
   * Validates whether a delivery can transition from `current` to `next`.
   * Throws an HTTP 400 BadRequestException if the transition is not permitted.
   */
  validateTransition(
    current: DeliveryStatus,
    next: DeliveryStatus,
  ): boolean {
    const allowed = this.getAllowedTransitions(current);
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Invalid status transition from ${current} to ${next}`,
      );
    }
    return true;
  }

  /**
   * Returns all valid target statuses reachable from `current`.
   */
  getAllowedTransitions(current: DeliveryStatus): DeliveryStatus[] {
    return [...(TRANSITION_MATRIX[current] ?? [])];
  }
}
