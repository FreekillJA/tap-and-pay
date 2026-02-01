import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RestaurantTable } from './table.entity';
import { CreateTableDto } from './dto/create-table.dto';

@Injectable()
export class RestaurantTablesService {
  constructor(
    @InjectRepository(RestaurantTable)
    private readonly repo: Repository<RestaurantTable>,
  ) {}

  create(restaurantId: string, dto: CreateTableDto) {
    const table = this.repo.create({
      restaurantId: String(restaurantId),
      tableNumber: dto.tableNumber,
      status: 'ACTIVE',
    } as any);

    return this.repo.save(table);
  }

  // ✅ контроллер ожидает list()
  list(restaurantId: string) {
    return this.repo.find({
      where: { restaurantId: String(restaurantId) } as any,
      order: { id: 'ASC' as any },
    });
  }

  // (опционально оставим старое имя, если где-то использовал)
  findAll(restaurantId: string) {
    return this.list(restaurantId);
  }
}
