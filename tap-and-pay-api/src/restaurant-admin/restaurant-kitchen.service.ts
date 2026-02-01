import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';

@Injectable()
export class RestaurantKitchenService {
  constructor(
    @InjectRepository(Order) private readonly ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private readonly itemsRepo: Repository<OrderItem>,
  ) {}

  // Список заказов для кухни: по умолчанию SUBMITTED + IN_PROGRESS
  list(restaurantId: string, status?: string) {
    const where: any = { restaurantId: String(restaurantId) };

    if (status) {
      where.status = status;
    } else {
      // MVP: показываем активную кухню
      where.status = ['SUBMITTED', 'IN_PROGRESS'];
    }

    return this.ordersRepo.find({
      where,
      order: { createdAt: 'DESC' as any },
      take: 200,
    });
  }

  async get(restaurantId: string, orderId: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any, restaurantId: String(restaurantId) } as any,
    });
    if (!order) throw new NotFoundException('Order not found');

    const items = await this.itemsRepo.find({
      where: { orderId: order.id },
      order: { id: 'ASC' as any },
    });

    return { order, items };
  }

  async updateStatus(
    restaurantId: string,
    orderId: string,
    status: 'IN_PROGRESS' | 'DONE',
  ) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any, restaurantId: String(restaurantId) } as any,
    });
    if (!order) throw new NotFoundException('Order not found');

    const from = order.status;
    const to = status;

    // Кухня имеет право работать только с SUBMITTED/IN_PROGRESS
    const allowed: Record<string, string[]> = {
      SUBMITTED: ['IN_PROGRESS', 'DONE'],
      IN_PROGRESS: ['DONE'],
    };

    if (!allowed[from]?.includes(to)) {
      throw new BadRequestException(`Kitchen cannot change status: ${from} -> ${to}`);
    }

    order.status = to as any;
    return this.ordersRepo.save(order);
  }
}
