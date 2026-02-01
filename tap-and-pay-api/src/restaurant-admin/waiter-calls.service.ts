import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { WaiterCall } from './waiter-call.entity';
import { RestaurantTable } from './table.entity';
import { CreateWaiterCallDto } from './dto/create-waiter-call.dto';

type WaiterCallListRow = {
  id: string;
  tableId: string;
  status: string;
  createdAt: string;
  reason: string | null;
  handledAt: string | null;
  handledByStaffId: string | null;
};

function normalizeStatus(s?: string) {
  const v = String(s ?? '').toUpperCase().trim();
  return v;
}

@Injectable()
export class WaiterCallsService {
  constructor(
    @InjectRepository(WaiterCall)
    private readonly callsRepo: Repository<WaiterCall>,

    @InjectRepository(RestaurantTable)
    private readonly tablesRepo: Repository<RestaurantTable>,
  ) {}

  // ✅ public-controller: create call by table
  async create(dto: CreateWaiterCallDto) {
    const table = await this.tablesRepo.findOne({
      where: { id: String(dto.tableId) as any },
    });
    if (!table) throw new NotFoundException('Table not found');

    // если у тебя нет поля status в tables — просто убери этот блок
    if ((table as any).status && String((table as any).status).toUpperCase() !== 'ACTIVE') {
      throw new BadRequestException('Table is not active');
    }

    const call = this.callsRepo.create({
      restaurantId: String((table as any).restaurantId),
      tableId: String(dto.tableId),
      reason: dto.reason ?? null,
      status: 'NEW',
      handledAt: null,
      handledByStaffId: null,
    } as any);

    return this.callsRepo.save(call);
  }

  /**
   * ✅ Один эндпоинт для листинга как в kitchen:
   * GET /restaurant/waiter-calls/active?status=NEW
   * GET /restaurant/waiter-calls/active?status=IN_PROGRESS
   *
   * По умолчанию: NEW
   */
  async listByStatus(restaurantId: string, status?: string) {
    const st = normalizeStatus(status) || 'NEW';

    const allowed = ['NEW', 'IN_PROGRESS', 'DONE', 'CANCELED'];
    if (!allowed.includes(st)) {
      throw new BadRequestException(`Invalid status: ${st}`);
    }

    return this.callsRepo.manager.query(
      `
      select
        wc.id::text                   as "id",
        wc.table_id::text             as "tableId",
        wc.status::text               as "status",
        wc.reason::text               as "reason",
        wc.created_at::text           as "createdAt",
        wc.handled_at::text           as "handledAt",
        wc.handled_by_staff_id::text  as "handledByStaffId"
      from itba.waiter_calls wc
      where wc.restaurant_id = $1
        and wc.status = $2
      order by wc.created_at asc
      `,
      [String(restaurantId), st],
    ) as Promise<WaiterCallListRow[]>;
  }

  // ✅ смена статуса: NEW -> IN_PROGRESS
  async markInProgress(callId: number, staffId: string) {
    const call = await this.callsRepo.findOne({ where: { id: String(callId) as any } as any });
    if (!call) throw new NotFoundException('Waiter call not found');

    if (call.status === 'DONE' || call.status === 'CANCELED') {
      throw new BadRequestException('Call is already closed');
    }

    call.status = 'IN_PROGRESS';
    call.handledByStaffId = staffId ? String(staffId) : null;

    return this.callsRepo.save(call);
  }

  // ✅ закрытие: DONE / CANCELED
  async close(callId: number, status: 'DONE' | 'CANCELED') {
    const call = await this.callsRepo.findOne({ where: { id: String(callId) as any } as any });
    if (!call) throw new NotFoundException('Waiter call not found');

    if (call.status === 'DONE' || call.status === 'CANCELED') {
      return call;
    }

    call.status = status;
    call.handledAt = new Date();

    return this.callsRepo.save(call);
  }
}
