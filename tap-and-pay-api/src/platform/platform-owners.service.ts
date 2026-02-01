import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantOwner } from './restaurant-owner.entity';
import { CreateOwnerDto } from './dto/create-owner.dto';

@Injectable()
export class PlatformOwnersService {
  constructor(
    @InjectRepository(RestaurantOwner)
    private readonly repo: Repository<RestaurantOwner>,
  ) {}

  create(dto: CreateOwnerDto) {
    const owner = this.repo.create({
      fullName: dto.fullName ?? null,
      companyName: dto.companyName ?? null,
      taxId: dto.taxId,
      phone: dto.phone ?? null,
      email: dto.email ?? null,
    });
    return this.repo.save(owner);
  }

  list() {
    return this.repo.find({ order: { id: 'DESC' as any } });
  }
}
