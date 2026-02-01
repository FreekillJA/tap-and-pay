import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

@Injectable()
export class WaiterCallsPublicService {
  constructor(@InjectEntityManager() private readonly manager: EntityManager) {}

  // создать вызов официанта (если уже есть NEW/IN_PROGRESS — вернем существующий)
  async create(tableId: number, reason?: string | null) {
    const tid = Number(tableId);
    if (!Number.isFinite(tid) || tid <= 0) throw new BadRequestException('tableId must be a positive integer');

    // table must exist + active
    const tableRows = await this.manager.query(
      `select id, restaurant_id, status
         from itba.tables
        where id = $1`,
      [tid],
    );

    const table = tableRows?.[0];
    if (!table) throw new NotFoundException('Table not found');

    if (String(table.status).toUpperCase() !== 'ACTIVE') {
      throw new BadRequestException('Table is not active');
    }

    // если уже есть активный вызов по этой масе — вернем его
    const existing = await this.manager.query(
      `
      select
        wc.id::text         as "id",
        wc.table_id::text   as "tableId",
        wc.status::text     as "status",
        wc.created_at::text as "createdAt"
      from itba.waiter_calls wc
      where wc.table_id = $1
        and wc.status in ('NEW', 'IN_PROGRESS')
      order by wc.created_at desc
      limit 1
      `,
      [tid],
    );

    if (existing?.[0]) return existing[0];

    const rows = await this.manager.query(
      `
      insert into itba.waiter_calls (restaurant_id, table_id, reason, status)
      values ($1, $2, $3, 'NEW')
      returning
        id::text         as "id",
        table_id::text   as "tableId",
        status::text     as "status",
        created_at::text as "createdAt"
      `,
      [String(table.restaurant_id), tid, reason ?? null],
    );

    return rows[0];
  }

  // получить активный вызов по tableId (NEW/IN_PROGRESS)
  async getActive(tableId: number) {
    const tid = Number(tableId);
    if (!Number.isFinite(tid) || tid <= 0) throw new BadRequestException('tableId must be a positive integer');

    const rows = await this.manager.query(
      `
      select
        wc.id::text         as "id",
        wc.table_id::text   as "tableId",
        wc.status::text     as "status",
        wc.created_at::text as "createdAt"
      from itba.waiter_calls wc
      where wc.table_id = $1
        and wc.status in ('NEW', 'IN_PROGRESS')
      order by wc.created_at desc
      limit 1
      `,
      [tid],
    );

    return rows?.[0] ?? null;
  }
}
