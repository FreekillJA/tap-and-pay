import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { RestaurantTable } from './table.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { AddOrderItemDto } from './dto/add-order-item.dto';

type MenuItemRow = {
  id: string;
  price: string;
  is_available: boolean;
  restaurant_id: string;
};

/**
 * Клиент может редактировать заказ пока кухня НЕ взяла его в работу.
 * То есть: NEW / OPEN / SUBMITTED — редактируемы.
 */
function isEditable(status: string) {
  return status === 'NEW' || status === 'OPEN' || status === 'SUBMITTED';
}

/**
 * Если кухня уже взяла (IN_PROGRESS) — клиент больше не трогает.
 * DONE/CANCELED/CLOSED — тоже нельзя.
 */
function isLocked(status: string) {
  return (
    status === 'IN_PROGRESS' ||
    status === 'DONE' ||
    status === 'CANCELED' ||
    status === 'CLOSED'
  );
}

@Injectable()
export class PublicOrdersService {
  constructor(
    @InjectRepository(Order) private readonly ordersRepo: Repository<Order>,
    @InjectRepository(OrderItem) private readonly itemsRepo: Repository<OrderItem>,
    @InjectRepository(RestaurantTable) private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  /**
   * 1) Создать заказ по tableId
   * ПРАВИЛО: на стол возвращаем "активный" заказ, если он есть.
   * Приоритет: OPEN -> NEW -> SUBMITTED (SUBMITTED = отправлен, но кухня может ещё не взяла)
   */
  async create(dto: CreateOrderDto) {
    const table = await this.tablesRepo.findOne({
      where: { id: String(dto.tableId) as any },
    });
    if (!table) throw new NotFoundException('Table not found');

    const existingOpen = await this.ordersRepo.findOne({
      where: { tableId: table.id, status: 'OPEN' } as any,
      order: { createdAt: 'DESC' as any },
    });
    if (existingOpen) return { orderId: existingOpen.id, status: existingOpen.status };

    const existingNew = await this.ordersRepo.findOne({
      where: { tableId: table.id, status: 'NEW' } as any,
      order: { createdAt: 'DESC' as any },
    });
    if (existingNew) return { orderId: existingNew.id, status: existingNew.status };

    const existingSubmitted = await this.ordersRepo.findOne({
      where: { tableId: table.id, status: 'SUBMITTED' } as any,
      order: { createdAt: 'DESC' as any },
    });
    if (existingSubmitted) return { orderId: existingSubmitted.id, status: existingSubmitted.status };

    // иначе создаём новый
    const order = this.ordersRepo.create({
      restaurantId: table.restaurantId,
      tableId: table.id,
      status: 'NEW',
      totalAmount: '0',
      sessionId: null,
      closedAt: null,
    });

    const saved = await this.ordersRepo.save(order);
    return { orderId: saved.id, status: saved.status };
  }

  /**
   * internal helper:
   * создать новый пустой заказ по tableId, НЕ проверяя существующие (используем, когда заказ locked)
   */
  private async createFreshOrderForTable(tableId: string) {
    const table = await this.tablesRepo.findOne({
      where: { id: String(tableId) as any },
    });
    if (!table) throw new NotFoundException('Table not found');

    const order = this.ordersRepo.create({
      restaurantId: table.restaurantId,
      tableId: table.id,
      status: 'NEW',
      totalAmount: '0',
      sessionId: null,
      closedAt: null,
    });

    return this.ordersRepo.save(order);
  }

  /**
   * 2) Добавить блюдо
   *
   * Ключевая логика “как в жизни”:
   * - Если заказ редактируемый (NEW/OPEN/SUBMITTED) => добавляем в этот же order
   * - Если заказ locked (IN_PROGRESS/DONE/CANCELED/CLOSED) => создаём новый заказ на тот же стол и добавляем в него
   */
  async addItem(orderId: string, dto: AddOrderItemDto) {
    let order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any },
    });
    if (!order) throw new NotFoundException('Order not found');

    // если заказ уже locked — создаём/берём новый активный заказ на этот же tableId
    if (isLocked(order.status)) {
      const existingOpen = await this.ordersRepo.findOne({
        where: { tableId: order.tableId, status: 'OPEN' } as any,
        order: { createdAt: 'DESC' as any },
      });

      const existingNew = await this.ordersRepo.findOne({
        where: { tableId: order.tableId, status: 'NEW' } as any,
        order: { createdAt: 'DESC' as any },
      });

      const existingSubmitted = await this.ordersRepo.findOne({
        where: { tableId: order.tableId, status: 'SUBMITTED' } as any,
        order: { createdAt: 'DESC' as any },
      });

      // важно: если вдруг есть активный редактируемый — используем его
      order =
        existingOpen ??
        existingNew ??
        existingSubmitted ??
        (await this.createFreshOrderForTable(order.tableId));
    }

    // menu item проверка
    const menuItem = await this.itemsRepo.manager.query(
      `select id::text as id,
              price::text as price,
              is_available,
              restaurant_id::text as restaurant_id
         from itba.menu_items
        where id = $1`,
      [dto.menuItemId],
    );

    const row = menuItem?.[0] as MenuItemRow | undefined;
    if (!row) throw new NotFoundException('Menu item not found');
    if (row.is_available === false) throw new BadRequestException('Menu item is not available');

    // защита: блюдо должно принадлежать этому ресторану
    if (row.restaurant_id !== String(order.restaurantId)) {
      throw new BadRequestException('Menu item does not belong to this restaurant');
    }

    const unitPrice = row.price ?? '0';

    const item = this.itemsRepo.create({
      orderId: order.id,
      menuItemId: String(dto.menuItemId),
      quantity: dto.quantity,
      unitPrice,
      customization: null,
    });

    await this.itemsRepo.save(item);

    // пересчёт total
    const sum = await this.itemsRepo.manager.query(
      `select coalesce(sum(quantity * unit_price), 0)::text as total
         from itba.order_items
        where order_id = $1`,
      [order.id],
    );

    order.totalAmount = sum?.[0]?.total ?? '0';

    // NEW -> OPEN после первого блюда
    if (order.status === 'NEW') order.status = 'OPEN';

    await this.ordersRepo.save(order);

    // ВАЖНО: возвращаем orderId — фронт должен уметь обновить local orderId,
    // если здесь вдруг был создан новый заказ.
    return { orderId: order.id, status: order.status, totalAmount: order.totalAmount };
  }

  /**
   * 3) Получить заказ + items (с title/description из menu_items)
   */
  async get(orderId: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any },
    });
    if (!order) throw new NotFoundException('Order not found');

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

  /**
   * 4) Отправить заказ на кухню
   * Идемпотентно: повторный submit на SUBMITTED — ок.
   */
  async submit(orderId: string) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (order.status === 'CANCELED' || order.status === 'CLOSED') {
      throw new BadRequestException('Order cannot be submitted');
    }

    if (order.status === 'SUBMITTED') {
      return { orderId: order.id, status: order.status };
    }

    const cnt = await this.itemsRepo.count({
      where: { orderId: order.id },
    });

    if (cnt === 0) throw new BadRequestException('Cannot submit empty order');

    order.status = 'SUBMITTED';
    await this.ordersRepo.save(order);

    return { orderId: order.id, status: order.status };
  }

  /**
   * 5) Минус 1 (можно для NEW/OPEN/SUBMITTED пока кухня не взяла)
   */
  async removeOne(orderId: string, menuItemId: number) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(orderId) as any },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (!isEditable(order.status)) {
      throw new BadRequestException('Order is not editable');
    }

    const rows = await this.itemsRepo.manager.query(
      `select id::text as id, quantity::int as quantity
         from itba.order_items
        where order_id = $1 and menu_item_id = $2
        order by id desc
        limit 1`,
      [order.id, menuItemId],
    );

    if (!rows?.[0]) throw new BadRequestException('Item not found in order');

    const row = rows[0] as { id: string; quantity: number };

    if (row.quantity > 1) {
      await this.itemsRepo.manager.query(
        `update itba.order_items
            set quantity = quantity - 1
          where id = $1`,
        [row.id],
      );
    } else {
      await this.itemsRepo.manager.query(`delete from itba.order_items where id = $1`, [row.id]);
    }

    const sum = await this.itemsRepo.manager.query(
      `select coalesce(sum(quantity * unit_price), 0)::text as total
         from itba.order_items
        where order_id = $1`,
      [order.id],
    );

    order.totalAmount = sum?.[0]?.total ?? '0';

    const cnt = await this.itemsRepo.count({
      where: { orderId: order.id },
    });

    // если стало пусто — откатываем в NEW (логично, чтобы не висел пустой SUBMITTED)
    if (cnt === 0) {
      order.status = 'NEW';
      order.totalAmount = '0';
    }

    await this.ordersRepo.save(order);

    return { orderId: order.id, status: order.status, totalAmount: order.totalAmount };
  }
}
