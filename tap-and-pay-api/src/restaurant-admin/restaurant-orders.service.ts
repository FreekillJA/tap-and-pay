import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

type OrderItemWithMenuRow = {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: string;
  title: string | null;
  description: string | null;
};


@Injectable()
export class RestaurantOrdersService {
  constructor(
    @InjectRepository(Order) private readonly ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private readonly itemsRepo: Repository<OrderItem>,
  ) {}

  list(restaurantId: string, status?: string) {
    const where: any = { restaurantId };
    if (status) where.status = status;

    return this.ordersRepo.find({
      where,
      order: { createdAt: 'DESC' as any },
      take: 200,
    });
  }

  /**
   * Возвращаем order + items, но items уже с title/description из menu_items.
   * Это нужно для kitchen/restaurant UI, чтобы не было "Item #123".
   */
  async get(restaurantId: string, orderId: string) {
  const order = await this.ordersRepo.findOne({
    where: { id: String(orderId) as any, restaurantId } as any,
  });

  if (!order) throw new NotFoundException('Order not found');

  // items + title/description
  const rows = await this.itemsRepo.manager.query(
    `
    select
      oi.id::text           as "id",
      oi.order_id::text     as "orderId",
      oi.menu_item_id::text as "menuItemId",
      oi.quantity::int      as "quantity",
      oi.unit_price::text   as "unitPrice",
      mi.title::text        as "title",
      mi.description::text  as "description"
    from itba.order_items oi
    join itba.menu_items mi on mi.id = oi.menu_item_id
    where oi.order_id = $1
    order by oi.id asc
    `,
    [order.id],
  );

  return { order, items: rows };
}

  async updateStatus(restaurantId: string, orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any, restaurantId } as any,
    });

    if (!order) throw new NotFoundException('Order not found');

    const from = order.status;
    const to = dto.status;

    const allowed: Record<string, string[]> = {
      NEW: ['OPEN', 'CANCELED'],
      OPEN: ['SUBMITTED', 'CANCELED'],
      SUBMITTED: ['IN_PROGRESS', 'CANCELED'],
      IN_PROGRESS: ['DONE', 'CANCELED'],
      DONE: ['CLOSED'],
      CANCELED: [],
      CLOSED: [],
    };

    if (!allowed[from]?.includes(to)) {
      throw new BadRequestException(`Invalid status transition: ${from} -> ${to}`);
    }

    order.status = to;

    if (to === 'CLOSED') {
      order.closedAt = new Date();
    }

    return this.ordersRepo.save(order);
  }
}
