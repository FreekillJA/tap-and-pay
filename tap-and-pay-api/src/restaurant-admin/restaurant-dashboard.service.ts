import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantTable } from './table.entity';

type CountRow = { cnt: string };

type TableRowDb = {
  id: string;
  number: string | null;
  restaurantId: string;
};

type ActiveOrderDb = {
  tableId: string;
  id: string;
  status: string;
  totalAmount: string;
  createdAt: string | null;
};

@Injectable()
export class RestaurantDashboardService {
  constructor(
    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  async get(restaurantId: string) {
    const tables = (await this.tablesRepo.manager.query(
      `select count(*)::text as cnt
         from itba.tables
        where restaurant_id = $1`,
      [restaurantId],
    )) as CountRow[];

    const waiterCallsNew = (await this.tablesRepo.manager.query(
      `select count(*)::text as cnt
         from itba.waiter_calls
        where restaurant_id = $1
          and status = 'NEW'`,
      [restaurantId],
    )) as CountRow[];

    const ordersByStatus = (await this.tablesRepo.manager.query(
      `select status, count(*)::text as cnt
         from itba.orders
        where restaurant_id = $1
        group by status
        order by status asc`,
      [restaurantId],
    )) as { status: string; cnt: string }[];

    const orders: Record<string, number> = {};
    for (const r of ordersByStatus) orders[String(r.status)] = Number(r.cnt);

    return {
      restaurantId: String(restaurantId),
      tablesCount: Number(tables?.[0]?.cnt ?? '0'),
      waiterCallsNewCount: Number(waiterCallsNew?.[0]?.cnt ?? '0'),
      orders,
    };
  }

  // ✅ ВОТ ЭТО ТЕБЕ НУЖНО ДЛЯ Restaurant Admin UI
  // ✅ ВОТ ЭТО ТЕБЕ НУЖНО ДЛЯ Restaurant Admin UI
async listTablesWithActiveOrders(restaurantId: string) {
  // 1) все столы ресторана
  const tables = (await this.tablesRepo.manager.query(
    `
    select
      t.id::text as "id",
      t.restaurant_id::text as "restaurantId",
      t.table_number::text as "label"
    from itba.tables t
    where t.restaurant_id = $1
    order by t.id asc
    `,
    [restaurantId],
  )) as Array<{ id: string; restaurantId: string; label: string | null }>;

  if (!tables?.length) return [];

  // 2) активный заказ на стол (последний по времени)
  const activeRows = (await this.tablesRepo.manager.query(
    `
    select distinct on (o.table_id)
      o.table_id::text as "tableId",
      o.id::text as "id",
      o.status::text as "status",
      o.total_amount::text as "totalAmount",
      o.created_at::text as "createdAt"
    from itba.orders o
    where o.restaurant_id = $1
      and o.status in ('NEW','OPEN','SUBMITTED','IN_PROGRESS','DONE')
    order by o.table_id, o.created_at desc
    `,
    [restaurantId],
  )) as Array<{
    tableId: string;
    id: string;
    status: string;
    totalAmount: string;
    createdAt: string | null;
  }>;

  const map = new Map<string, (typeof activeRows)[number]>();
  for (const r of activeRows ?? []) map.set(String(r.tableId), r);

  // 3) склейка под фронт
  return tables.map((t) => {
    const ao = map.get(String(t.id));
    return {
      id: String(t.id),
      restaurantId: String(t.restaurantId),
      label: t.label ? String(t.label) : null, // это table_number (A1, T101...)
      activeOrder: ao
        ? {
            id: String(ao.id),
            status: String(ao.status),
            totalAmount: String(ao.totalAmount ?? '0'),
            createdAt: ao.createdAt ? String(ao.createdAt) : null,
          }
        : null,
    };
  });
}

}
